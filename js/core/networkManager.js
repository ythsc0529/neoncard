class NetworkManager {
    constructor() {
        this.peer = null;
        this.conn = null;
        this.isHost = false;
        this.roomId = null;
        this.connected = false;
        this.connectionAttempt = 0;
        this.cancelPending = null;
        this.iceCache = null;
        this.relayAvailable = false;

        // Callbacks
        this.onConnected = null;
        this.onDisconnected = null;
        this.onDataReceived = null;
        this.onError = null;
        this.onPeerStateChange = null; // 'thinking', 'selecting', etc.
        this.onNameReceived = null;
        this.onPlayerInfoReceived = null; // { name, rankDisplay, rankImg, starsHtml, activeTitle }
        this.opponentUid = null;
        this.delivery = null;
        this.isRecovering = false;
        this.onDeliveryStateChange = null;
    }

    generateShortId() {
        // 4 letter alphanumeric code
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < 4; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    static error(type, message) {
        return Object.assign(new Error(message), { type });
    }

    getErrorMessage(error) {
        const messages = {
            timeout: '連線逾時，請確認雙方網路後重新加入。',
            'relay-unavailable': '連線逾時，中繼服務暫時無法使用，請稍後再試。',
            'auth-required': '登入已過期，請返回大廳重新登入。',
            'auth-unavailable': '登入狀態暫時無法載入，請稍後重試。',
            'peer-unavailable': '找不到房主，請確認房主仍在大廳及房間代碼正確。',
            'room-register-failed': '房間登記失敗，請稍後重新建立。',
            'permission-denied': '無法存取房間，請重新登入後再試。',
            cancelled: '連線已取消。'
        };
        return messages[error?.type] || '網路連線失敗，請稍後再試。';
    }

    isRetryableError(error) {
        return ['timeout', 'peer-unavailable', 'network', 'server-error', 'socket-error',
            'socket-closed', 'webrtc', 'relay-unavailable', 'auth-unavailable'].includes(error?.type);
    }

    async getAuthenticatedUser() {
        const auth = window.AuthManager;
        const current = auth?.getCurrentUser();
        if (current) return current;
        if (!auth?.onAuthChanged) return null;
        // A new WebView page restores Firebase persistence asynchronously. A null
        // currentUser before its first auth event does not mean the login expired.
        return new Promise((resolve, reject) => {
            let unsubscribe, settled = false;
            const finish = (user, error) => {
                if (settled) return;
                settled = true;
                clearTimeout(timeout);
                unsubscribe?.();
                if (error) reject(error); else resolve(user);
            };
            const unavailable = () => finish(null, NetworkManager.error('auth-unavailable', '登入狀態載入失敗'));
            const timeout = setTimeout(unavailable, 15000);
            try {
                unsubscribe = auth.onAuthChanged(user => finish(user), unavailable);
                if (settled) unsubscribe?.();
            } catch { unavailable(); }
        });
    }

    async getPeerOptions() {
        if (typeof window.AuthManager?.requirePlayable === 'function') await window.AuthManager.requirePlayable();
        const fallback = { config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }], sdpSemantics: 'unified-plan' } };
        const user = await this.getAuthenticatedUser();
        if (!user?.getIdToken) throw NetworkManager.error('auth-required', '請先登入');
        if (this.iceCache?.uid === user.uid && this.iceCache.until > Date.now()) {
            this.relayAvailable = true;
            return this.iceCache.options;
        }
        this.iceCache = null;
        this.relayAvailable = false;
        const controller = new AbortController();
        let timeout;
        try {
            const request = (async () => {
                const checkSession = () => {
                    if (controller.signal.aborted) throw new Error('relay timeout');
                    if (window.AuthManager.getCurrentUser()?.uid !== user.uid) {
                        throw NetworkManager.error('auth-required', '帳號已變更');
                    }
                };
                const fetchCredentials = async forceRefresh => {
                    checkSession();
                    let token;
                    try { token = await user.getIdToken(forceRefresh); }
                    catch (error) {
                        if (['auth/user-token-expired', 'auth/invalid-user-token', 'auth/user-disabled',
                            'auth/user-not-found'].includes(error.code)) {
                            throw NetworkManager.error('auth-required', '請重新登入');
                        }
                        throw error;
                    }
                    checkSession();
                    return fetch('https://uptocard.netlify.app/.netlify/functions/turn-credentials', {
                        method: 'POST', cache: 'no-store', credentials: 'omit', signal: controller.signal,
                        headers: { Authorization: 'Bearer ' + token }
                    });
                };
                let response = await fetchCredentials(false);
                // A cached ID token can be rejected while Firebase still has a valid
                // refresh session. Refresh once within the original timeout budget.
                if (response.status === 401) response = await fetchCredentials(true);
                if (response.status === 401) throw NetworkManager.error('auth-required', '請重新登入');
                if (!response.ok) throw new Error('relay unavailable');
                const data = await response.json();
                if (controller.signal.aborted) throw new Error('relay timeout');
                const relay = data.iceServers?.find(server => typeof server.username === 'string' && server.username &&
                    typeof server.credential === 'string' && server.credential && Array.isArray(server.urls) &&
                    server.urls.length && server.urls.every(url => /^turn:free\.expressturn\.com:3478\?transport=(udp|tcp)$/.test(url)));
                if (!relay) throw new Error('invalid relay configuration');
                const options = { config: { iceServers: [...fallback.config.iceServers, relay], sdpSemantics: 'unified-plan' } };
                if (window.AuthManager.getCurrentUser()?.uid !== user.uid) throw NetworkManager.error('auth-required', '帳號已變更');
                this.iceCache = { uid: user.uid, until: Date.now() + 300000, options };
                return options;
            })();
            const options = await Promise.race([request, new Promise((_, reject) => {
                timeout = setTimeout(() => { controller.abort(); reject(new Error('relay timeout')); }, 8000);
            })]);
            this.relayAvailable = true;
            return options;
        } catch (error) {
            controller.abort();
            if (error.type === 'auth-required') throw error;
            // A relay outage must not disable users whose direct connection still works.
            // Do not log responses, tokens, usernames or passwords.
            return fallback;
        } finally { clearTimeout(timeout); }
    }

    async initHost() {
        this.disconnect();
        this.isHost = true;
        const attempt = this.connectionAttempt;
        this.roomId = sessionStorage.getItem('last_host_room_id') || this.generateShortId();
        sessionStorage.setItem('last_host_room_id', this.roomId);
        const peerId = 'nc-' + this.roomId + '-' + Date.now().toString(36).slice(-5);
        const options = await this.getPeerOptions();
        if (attempt !== this.connectionAttempt) throw NetworkManager.error('cancelled', '連線已取消');
        const rtdb = window.AuthManager?.getRtdb();
        if (!rtdb) throw NetworkManager.error('room-register-failed', '房間服務未就緒');
        const roomRef = this.roomRef = rtdb.ref('rooms/' + this.roomId);
        return new Promise((resolve, reject) => {
            const peer = this.peer = new Peer(peerId, options);
            let settled = false;
            const finish = error => {
                if (settled) return;
                settled = true;
                clearTimeout(timeout);
                this.cancelPending = null;
                if (error) {
                    if (this.peer === peer) { this.peer = null; peer.destroy(); }
                    this.removeRoomEntry(roomRef, peerId);
                    reject(error);
                } else resolve(this.roomId);
            };
            const timeout = setTimeout(() => finish(NetworkManager.error('timeout', '房間建立逾時')), 20000);
            this.cancelPending = () => finish(NetworkManager.error('cancelled', '連線已取消'));
            peer.on('open', async id => {
                if (settled || this.peer !== peer) return;
                try {
                    await roomRef.onDisconnect().remove();
                    if (settled || this.peer !== peer) return;
                    await roomRef.set({ peerId: id, ts: Date.now() });
                    if (settled || this.peer !== peer) { this.removeRoomEntry(roomRef, peerId); return; }
                    finish();
                } catch { finish(NetworkManager.error('room-register-failed', '房間登記失敗')); }
            });
            peer.on('connection', connection => {
                if (this.peer !== peer || this.connected || this.conn?.open) { connection.close(); return; }
                // A failed first handshake must not occupy the host slot forever.
                const previous = this.conn;
                this.conn = connection;
                if (previous) previous.close();
                const pendingTimeout = setTimeout(() => release(), 20000);
                const release = () => {
                    clearTimeout(pendingTimeout);
                    if (this.conn === connection && !this.connected) { this.conn = null; connection.close(); }
                };
                connection.on('error', release);
                connection.on('close', release);
                connection.on('open', () => {
                    clearTimeout(pendingTimeout);
                    if (this.peer !== peer || this.conn !== connection) { connection.close(); return; }
                    this.removeRoomEntry(roomRef, peerId);
                    this.setupConnection();
                });
            });
            peer.on('error', error => { if (this.peer === peer) { finish(error); this.onError?.(error); } });
        });
    }

    async joinRoom(roomId) {
        this.disconnect();
        this.isHost = false;
        const attempt = this.connectionAttempt;
        this.roomId = String(roomId || '').trim().toUpperCase();
        if (!/^[A-Z0-9]{4}$/.test(this.roomId)) throw NetworkManager.error('peer-unavailable', '房間代碼不正確');
        const options = await this.getPeerOptions();
        const active = () => attempt === this.connectionAttempt;
        if (!active()) throw NetworkManager.error('cancelled', '連線已取消');
        const rtdb = window.AuthManager?.getRtdb();
        if (!rtdb) throw NetworkManager.error('room-register-failed', '房間服務未就緒');
        let hostPeerId;
        for (let i = 0; i < 8; i++) {
            const snapshot = await rtdb.ref('rooms/' + this.roomId).once('value');
            if (!active()) throw NetworkManager.error('cancelled', '連線已取消');
            if (snapshot.exists() && typeof snapshot.val()?.peerId === 'string') { hostPeerId = snapshot.val().peerId; break; }
            if (i < 7) await new Promise(resolve => setTimeout(resolve, 1000));
        }
        if (!hostPeerId) throw NetworkManager.error('peer-unavailable', '找不到房主');
        return new Promise((resolve, reject) => {
            const peer = this.peer = new Peer(undefined, options);
            let settled = false;
            const finish = error => {
                if (settled) return;
                settled = true;
                clearTimeout(timeout);
                this.cancelPending = null;
                if (error) {
                    if (this.peer === peer) { this.peer = null; const connection = this.conn; this.conn = null; connection?.close(); peer.destroy(); }
                    reject(error);
                } else resolve(true);
            };
            const timeout = setTimeout(() => finish(NetworkManager.error(this.relayAvailable ? 'timeout' : 'relay-unavailable', '連線逾時')), 20000);
            this.cancelPending = () => finish(NetworkManager.error('cancelled', '連線已取消'));
            peer.on('open', () => {
                if (settled || this.peer !== peer) return;
                const connection = this.conn = peer.connect(hostPeerId, { reliable: true });
                connection.on('open', () => {
                    if (settled || this.peer !== peer || this.conn !== connection) { connection.close(); return; }
                    try { this.setupConnection(); finish(); } catch (error) { finish(error); }
                });
                connection.on('error', finish);
                connection.on('close', () => { if (!this.connected) finish(NetworkManager.error('network', '連線已中斷')); });
            });
            peer.on('error', error => { if (this.peer === peer) { finish(error); this.onError?.(error); } });
        });
    }

    setupConnection() {
        this.stopDelivery();
        this.opponentUid = null;
        this.connected = true;
        const establishedConnection = this.conn;
        const now = Date.now();
        const session = window.crypto?.randomUUID?.() || now.toString(36) + '-' + Math.random().toString(36).slice(2);
        this.delivery = { session, peerSession: null, next: 1, received: 0, outbox: new Map(), inbox: new Map(),
            quiet: 0, lastTick: now, lastHello: now, lastPing: now, timer: null };
        this.scheduleDeliveryTick(this.delivery, establishedConnection);

        this.conn.on('data', (data) => {
            if (this.conn !== establishedConnection || !data || typeof data !== 'object') return;
            if (this.receiveDelivery(data)) return;
            if (data.type === 'action' && this.onDataReceived) {
                this.onDataReceived(data.action);
            } else if (data.type === 'surrender' && this.onDataReceived) {
                this.onDataReceived({ type: 'surrender' });
            } else if (data.type === 'state' && this.onPeerStateChange) {
                this.onPeerStateChange(data.state);
            } else if (data.type === 'emoji' && window.Animations) {
                // Future emoji implementation
                if (window.Animations.showEmoji) {
                    window.Animations.showEmoji(data.emojiId, this.isHost ? 'player2' : 'player1');
                }
            } else if (data.type === 'name' && this.onNameReceived) {
                this.onNameReceived(data.name);
            } else if (data.type === 'player_info') {
                this.acceptDeliveryPeer(data.delivery);
                this.opponentUid = data.uid || null;
                window.PlayerReporting?.identify(this.opponentUid, data.name);
                if (this.onNameReceived) this.onNameReceived(data.name);
                if (this.onPlayerInfoReceived) this.onPlayerInfoReceived(data);
            } else if (data.type === 'seed' && !this.isHost) {
                if (window.PlayerReporting && /^m_[a-f0-9]{32}$/.test(data.reportMatchId || '')) {
                    const currentReport = window.PlayerReporting.snapshot();
                    if (currentReport) window.PlayerReporting.begin({ ...currentReport, matchId: data.reportMatchId });
                }
                // Host sends the game seed to client upon connection
                window.GameRNG = new SeededRNG(data.seed);
                window.GameRandom = () => window.GameRNG.next();
                console.log('Received RNG seed from host:', data.seed);
                if (this.onConnected) this.onConnected(); // Setup game after seed
            }
        });

        this.conn.on('error', () => {
            if (this.conn === establishedConnection) establishedConnection.close();
        });
        this.conn.on('close', () => {
            if (this.conn !== establishedConnection) return;
            this.connected = false;
            this.conn = null;
            this.stopDelivery();
            if (this.onDisconnected) this.onDisconnected();
        });

        // Exchange player info (name + ranked + title) immediately upon connection
        const myName = localStorage.getItem('onlineMyName') || (this.isHost ? '玩家1' : '玩家2');
        const myUid  = AuthManager.getCurrentUser()?.uid || null;
        const myRankedInfo = (() => {
            try { return JSON.parse(localStorage.getItem('myRankedInfo') || 'null'); } catch(e) { return null; }
        })();
        const myUnlockedChars = (() => {
            try { return JSON.parse(localStorage.getItem('myUnlockedChars') || 'null'); } catch(e) { return null; }
        })();

        this.conn.send({
            type: 'player_info',
            delivery: { version: 1, session },
            name: myName,
            uid: myUid,
            rankDisplay: myRankedInfo ? myRankedInfo.rankDisplay : '骸1',
            rankImg:     myRankedInfo ? myRankedInfo.rankImg     : 'race_pic/骸1.png',
            starsHtml:   myRankedInfo ? myRankedInfo.starsHtml   : '',
            activeTitle: myRankedInfo ? myRankedInfo.activeTitle : '初到新星',
            isRanked:    myRankedInfo ? myRankedInfo.isRanked    : false,
            unlockedCharacters: myUnlockedChars || ['戰士', '抽卡員', '足球', '機率型選手', '灰塵', '隨便你', '巴萬', '蝦子', '史詩', '聖女', '水龍頭', '教宗', '英國紳士', '小吉', '很亮的魚']
        });

        if (this.isHost) {
            // Host generates seed and sends it
            const seed = Date.now();
            window.GameRNG = new SeededRNG(seed);
            window.GameRandom = () => window.GameRNG.next();
            const currentReport = window.PlayerReporting?.snapshot();
            this.conn.send({ type: 'seed', seed: seed, reportMatchId: currentReport?.matchId || null });
            setTimeout(() => {
                if (this.conn === establishedConnection && this.connected && this.onConnected) this.onConnected();
            }, 500); // Give client time to process seed
        }
    }

    sendAction(action) {
        if (!this.connected || !this.conn?.open) return false;
        const state = this.delivery;
        let sequence;
        try {
            if (state && state.outbox.size >= 128) {
                if (state.peerSession) { this.failDelivery(); return false; }
                // An old peer never acknowledges envelopes. Keep compatibility bounded.
                state.outbox.delete(state.outbox.keys().next().value);
            }
            const packet = { type: 'action', action: JSON.parse(JSON.stringify(action)) };
            if (state) {
                sequence = state.next++;
                packet.delivery = { version: 1, session: state.session, sequence };
                state.outbox.set(sequence, { packet, age: 0, lastSent: Date.now() });
            }
            this.conn.send(packet);
            return true;
        } catch (error) {
            if (sequence) { state.outbox.delete(sequence); state.next--; }
            console.error('Failed to send battle action:', error);
            return false;
        }
    }

    acceptDeliveryPeer(info) {
        const state = this.delivery;
        if (!state || info?.version !== 1 || typeof info.session !== 'string' || info.session.length > 100 || !info.session) return false;
        if (state.peerSession && state.peerSession !== info.session) return false;
        state.peerSession = info.session;
        state.quiet = 0;
        return true;
    }

    rawDelivery(packet) {
        try { if (this.connected && this.conn?.open) { this.conn.send(packet); return true; } } catch {}
        return false;
    }

    receiveDelivery(data) {
        const state = this.delivery;
        if (!state) return false;
        if (data.type === 'delivery_hello' || data.type === 'delivery_hello_ack') {
            if (this.acceptDeliveryPeer(data)) {
                if (data.type === 'delivery_hello') this.rawDelivery({ type: 'delivery_hello_ack', version: 1, session: state.session });
                this.refreshDeliveryState();
            }
            return true;
        }
        if (data.type === 'delivery_ping' || data.type === 'delivery_pong') {
            if (data.session === state.peerSession) {
                state.quiet = 0;
                if (data.type === 'delivery_ping') this.rawDelivery({ type: 'delivery_pong', session: state.session });
                this.refreshDeliveryState();
            }
            return true;
        }
        if (data.type === 'delivery_ack') {
            if (data.session === state.session && Number.isSafeInteger(data.sequence) && data.sequence >= 0 && data.sequence < state.next &&
                this.acceptDeliveryPeer({version:1,session:data.from})) {
                for (const sequence of state.outbox.keys()) if (sequence <= data.sequence) state.outbox.delete(sequence);
                this.refreshDeliveryState();
            }
            return true;
        }
        if (data.type !== 'action' || !data.delivery) return false;
        const info = data.delivery;
        if (!data.action || typeof data.action !== 'object' || Array.isArray(data.action) || typeof data.action.type !== 'string') return true;
        if (!Number.isSafeInteger(info.sequence) || info.sequence < 1 || !this.acceptDeliveryPeer(info)) return true;
        if (info.sequence <= state.received) {
            this.ackDelivery(state);
            return true;
        }
        // Do not skip a missing action even when its later result arrives first.
        if (info.sequence > state.received + 128 || state.inbox.size >= 128) { this.ackDelivery(state); return true; }
        if (!state.inbox.has(info.sequence)) state.inbox.set(info.sequence, data.action);
        while (state.inbox.has(state.received + 1) && this.onDataReceived) {
            const sequence = state.received + 1;
            const action = state.inbox.get(sequence);
            // The game accepts the action into its own animation queue. Waiting for
            // animations here would deadlock choices/replacements sent during a skill.
            state.inbox.delete(sequence);
            state.received = sequence;
            this.onDataReceived(action);
        }
        this.ackDelivery(state);
        this.refreshDeliveryState();
        return true;
    }

    ackDelivery(state) {
        this.rawDelivery({ type: 'delivery_ack', session: state.peerSession, from: state.session, sequence: state.received });
    }

    refreshDeliveryState() {
        const state = this.delivery;
        const recovering = Boolean(state?.peerSession && (state.quiet >= 12000 || [...state.outbox.values()].some(record => record.age >= 3000)));
        if (this.isRecovering !== recovering) {
            this.isRecovering = recovering;
            this.onDeliveryStateChange?.(recovering ? 'recovering' : 'healthy');
        }
    }

    scheduleDeliveryTick(state, connection) {
        state.timer = setTimeout(() => {
            if (this.delivery !== state || this.conn !== connection || !this.connected) return;
            const now = Date.now(), elapsed = Math.max(0, now - state.lastTick);
            state.lastTick = now;
            // Backgrounded WebViews may suspend timers for minutes. Give a fresh
            // recovery window on resume, rather than immediately declaring a loss.
            if (elapsed > 15000) {
                state.quiet = 0;
                for (const record of state.outbox.values()) record.age = 0;
            } else if (state.peerSession) {
                state.quiet += elapsed;
                for (const record of state.outbox.values()) record.age += elapsed;
            }
            if (!state.peerSession && now - state.lastHello >= 3000) {
                state.lastHello = now;
                this.rawDelivery({type:'delivery_hello',version:1,session:state.session});
            }
            if (state.peerSession) {
                if (state.quiet >= 90000 || [...state.outbox.values()].some(record => record.age >= 90000)) { this.failDelivery(); return; }
                if (now - state.lastPing >= 3000) { state.lastPing = now; this.rawDelivery({type:'delivery_ping',session:state.session}); }
                for (const record of [...state.outbox.values()]) if (now - record.lastSent >= 2500) {
                    record.lastSent = now;
                    this.rawDelivery(record.packet);
                }
            }
            this.refreshDeliveryState();
            if (this.delivery === state) this.scheduleDeliveryTick(state, connection);
        }, 1000);
    }

    failDelivery() {
        const callback = this.onDisconnected;
        this.disconnect();
        callback?.(NetworkManager.error('delivery-timeout', '網路長時間未恢復，無法確認雙方對戰同步。請返回大廳重新連線。'));
    }

    stopDelivery() {
        if (this.delivery?.timer) clearTimeout(this.delivery.timer);
        this.delivery = null;
        if (this.isRecovering) { this.isRecovering = false; this.onDeliveryStateChange?.('closed'); }
    }

    sendSurrender() {
        return this.sendAction({ type: 'surrender' });
    }

    sendState(state) {
        if (!this.connected || !this.conn) return;
        this.conn.send({ type: 'state', state: state });
    }

    sendEmoji(emojiId) {
        if (!this.connected || !this.conn) return;
        this.conn.send({ type: 'emoji', emojiId: emojiId });
    }

    reopenRoom() {
        if (this.isHost && this.peer?.id && this.roomRef) {
            this.roomRef.set({ peerId: this.peer.id, ts: Date.now() }).catch(() => {});
        }
    }

    removeRoomEntry(roomRef, peerId) {
        if (!roomRef || !peerId) return;
        // A late cleanup must not delete a freshly reopened room using the same code.
        roomRef.transaction(current => current?.peerId === peerId ? null : undefined).catch(() => {});
    }

    disconnect() {
        this.stopDelivery();
        this.connectionAttempt++;
        const cancel = this.cancelPending;
        this.cancelPending = null;
        const peer = this.peer;
        const connection = this.conn;
        const roomRef = this.isHost ? this.roomRef : null;
        const peerId = peer?.id;
        this.peer = null;
        this.conn = null;
        this.roomRef = null;
        this.connected = false;
        cancel?.();
        connection?.close();
        peer?.destroy();
        this.removeRoomEntry(roomRef, peerId);
    }
}

window.NetManager = new NetworkManager();
