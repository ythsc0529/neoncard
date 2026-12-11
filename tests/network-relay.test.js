const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { EventEmitter } = require('node:events');
const source = fs.readFileSync('js/core/networkManager.js', 'utf8');
const relay = { urls: ['turn:free.expressturn.com:3478?transport=udp', 'turn:free.expressturn.com:3478?transport=tcp'], username: 'fixture-user', credential: 'fixture-password' };
const flush = () => new Promise(setImmediate);

function fixture({ responseStatus = 200, publishError = false, authPending = false } = {}) {
    const peers = [], timers = new Map(), requests = [], writes = [], tokenCalls = [];
    let nextTimer = 0, connected = 0;
    let user = { uid: 'fixture-uid', getIdToken: async forceRefresh => {
        tokenCalls.push(forceRefresh);
        return forceRefresh ? 'fresh-fixture-token' : 'fixture-token';
    } };
    const restoredUser = user;
    let authCallback, authError, unsubscribed = 0;
    if (authPending) user = null;
    const room = { once: async () => ({ exists: () => true, val: () => ({ peerId: 'fixture-host' }) }),
        transaction: async update => update(writes.at(-1) || null),
        onDisconnect: () => ({ remove: async () => {} }), remove: async () => {},
        set: async value => { if (publishError) throw new Error('denied'); writes.push(value); } };
    class Peer extends EventEmitter {
        constructor(id, options) { super(); Object.assign(this, { id, options }); peers.push(this); }
        connect(id) { this.target = id; return this.channel = channel(); }
        destroy() { this.destroyed = true; }
    }
    const context = vm.createContext({ window: {}, console: { log() {}, error() {} }, AbortController,
        setTimeout(fn, ms) { const id = ++nextTimer; timers.set(id, { fn, ms }); return id; },
        clearTimeout(id) { timers.delete(id); },
        sessionStorage: { getItem: () => 'ABCD', setItem() {} },
        fetch: async (url, options) => {
            const status = Array.isArray(responseStatus) ? responseStatus[Math.min(requests.length, responseStatus.length - 1)] : responseStatus;
            requests.push({ url, options });
            return { ok: status === 200, status, json: async () => ({ iceServers: [relay] }) };
        },
        Peer, AuthManager: { getCurrentUser: () => user, getRtdb: () => ({ ref: () => room }),
            onAuthChanged(callback, onError) { authCallback = callback; authError = onError; return () => { unsubscribed++; }; } } });
    context.window.AuthManager = context.AuthManager;
    vm.runInContext(source, context);
    const manager = context.window.NetManager;
    manager.setupConnection = () => { manager.connected = true; connected++; };
    return { manager, peers, timers, requests, writes, tokenCalls, room, setUser: value => user = value,
        restoreAuth(value = restoredUser) { user = value; authCallback?.(value); },
        failAuth() { authError?.(new Error('fixture restore error')); },
        get unsubscribed() { return unsubscribed; },
        get connected() { return connected; },
        expire(ms) { const item = [...timers.entries()].find(([, value]) => value.ms === ms); assert.ok(item, `timer ${ms}`); timers.delete(item[0]); item[1].fn(); } };
}

function channel() {
    const c = new EventEmitter();
    c.close = () => { c.closed = true; c.emit('close'); };
    return c;
}

test('房主和加入方皆取得免費 TURN，憑證請求使用 Firebase token 且不送 cookie', async () => {
    for (const role of ['host', 'join']) {
        const f = fixture();
        const pending = role === 'host' ? f.manager.initHost() : f.manager.joinRoom('abcd');
        await flush();
        assert.equal(f.requests.length, 1);
        assert.equal(f.requests[0].options.credentials, 'omit');
        assert.equal(f.requests[0].options.headers.Authorization, 'Bearer fixture-token');
        assert.equal(f.peers[0].options.config.iceServers[1].urls[0], relay.urls[0]);
        f.peers[0].emit('open', 'fixture-host');
        if (role === 'join') f.peers[0].channel.emit('open');
        await pending;
        f.manager.disconnect();
    }
});

test('換頁後 Firebase 尚在還原登入時，創房與加入會等待帳號就緒', async () => {
    for (const role of ['host', 'join']) {
        const f = fixture({ authPending: true });
        const pending = role === 'host' ? f.manager.initHost() : f.manager.joinRoom('ABCD');
        // Register rejection immediately so a regression reports an assertion.
        const result = pending.then(value => ({ value }), error => ({ error }));
        await flush();
        assert.equal(f.requests.length, 0);
        assert.equal(f.peers.length, 0);
        f.restoreAuth();
        await flush();
        assert.equal(f.requests.length, 1);
        assert.equal(f.peers.length, 1);
        assert.equal(f.unsubscribed, 1);
        f.peers[0].emit('open', 'fixture-host');
        if (role === 'join') f.peers[0].channel.emit('open');
        assert.equal((await result).error, undefined);
        f.manager.disconnect();
    }
});

test('Firebase 確認未登入才要求登入，還原逾時或失敗提供重試', async () => {
    const signedOut = fixture({ authPending: true });
    const missing = assert.rejects(signedOut.manager.getPeerOptions(), error => error.type === 'auth-required');
    await flush();
    signedOut.restoreAuth(null);
    await missing;
    assert.equal(signedOut.requests.length, 0);
    assert.equal(signedOut.unsubscribed, 1);
    for (const mode of ['timeout', 'error']) {
        const f = fixture({ authPending: true });
        const failed = assert.rejects(f.manager.getPeerOptions(), error => error.type === 'auth-unavailable');
        await flush();
        if (mode === 'timeout') f.expire(15000); else f.failAuth();
        await failed;
        assert.equal(f.unsubscribed, 1);
        assert.equal(f.requests.length, 0);
        assert.equal(f.manager.isRetryableError({ type: 'auth-unavailable' }), true);
    }
});

test('中繼暫時不可用時仍保留直接連線，逾時明確顯示中繼不可用', async () => {
    const f = fixture({ responseStatus: 503 });
    const pending = f.manager.joinRoom('ABCD');
    const rejection = assert.rejects(pending, error => error.type === 'relay-unavailable' && /中繼/.test(f.manager.getErrorMessage(error)));
    await flush();
    assert.equal(f.peers[0].options.config.iceServers.length, 1);
    f.expire(20000);
    await rejection;
    assert.equal(f.peers[0].destroyed, true);
});

test('登入失效不發起 PeerJS 連線，也不向玩家顯示原始物件', async () => {
    const f = fixture({ responseStatus: 401 });
    await assert.rejects(f.manager.joinRoom('ABCD'), error => error.type === 'auth-required');
    assert.equal(f.peers.length, 0);
    assert.deepEqual(f.tokenCalls, [false, true]);
    assert.equal(f.requests.length, 2);
    assert.doesNotMatch(f.manager.getErrorMessage({}), /object Object/);
});

test('創房與加入遇到舊憑證 401 時刷新一次，成功後才啟動 PeerJS', async () => {
    for (const role of ['host', 'join']) {
        const f = fixture({ responseStatus: [401, 200] });
        const pending = role === 'host' ? f.manager.initHost() : f.manager.joinRoom('ABCD');
        await flush();
        assert.deepEqual(f.tokenCalls, [false, true]);
        assert.deepEqual(f.requests.map(r => r.options.headers.Authorization), ['Bearer fixture-token', 'Bearer fresh-fixture-token']);
        assert.equal(f.peers.length, 1);
        assert.equal(f.peers[0].options.config.iceServers[1].credential, relay.credential);
        f.peers[0].emit('open', 'fixture-host');
        if (role === 'join') f.peers[0].channel.emit('open');
        await pending;
        f.manager.disconnect();
    }
});

test('Firebase 明確撤銷登入時不降級直連，暫時網路錯誤仍可直連', async () => {
    for (const code of ['auth/user-token-expired', 'auth/invalid-user-token', 'auth/user-disabled', 'auth/user-not-found']) {
        const f = fixture();
        f.setUser({ uid: 'fixture-uid', getIdToken: async () => { throw Object.assign(new Error('fixture'), { code }); } });
        await assert.rejects(f.manager.initHost(), error => error.type === 'auth-required');
        assert.equal(f.requests.length, 0);
        assert.equal(f.peers.length, 0);
    }
    const f = fixture();
    f.setUser({ uid: 'fixture-uid', getIdToken: async () => { throw Object.assign(new Error('offline'), { code: 'auth/network-request-failed' }); } });
    assert.equal((await f.manager.getPeerOptions()).config.iceServers.length, 1);
});

test('等待憑證時換帳號，不發送原帳號請求或留下中繼快取', async () => {
    const f = fixture();
    let finishToken;
    f.setUser({ uid: 'fixture-uid', getIdToken: () => new Promise(resolve => { finishToken = resolve; }) });
    const pending = f.manager.getPeerOptions();
    await flush();
    f.setUser(null);
    finishToken('old-fixture-token');
    await assert.rejects(pending, error => error.type === 'auth-required');
    assert.equal(f.requests.length, 0);
    assert.equal(f.manager.iceCache, null);
});

test('中繼請求逾時後晚到的憑證不再送出請求', async () => {
    const f = fixture();
    let finishToken;
    f.setUser({ uid: 'fixture-uid', getIdToken: () => new Promise(resolve => { finishToken = resolve; }) });
    const pending = f.manager.getPeerOptions();
    await flush();
    f.expire(8000);
    assert.equal((await pending).config.iceServers.length, 1);
    finishToken('late-fixture-token');
    await flush();
    assert.equal(f.requests.length, 0);
    assert.equal(f.manager.iceCache, null);
});

test('連線逾時會清理舊 peer，晚到的 open 不能啟動遊戲', async () => {
    const f = fixture();
    const pending = f.manager.joinRoom('ABCD');
    const rejection = assert.rejects(pending, error => error.type === 'timeout');
    await flush();
    f.peers[0].emit('open');
    const c = f.peers[0].channel;
    f.expire(20000);
    await rejection;
    c.emit('open');
    assert.equal(f.connected, 0);
    assert.equal(c.closed, true);
    assert.equal(f.manager.isRetryableError({ type: 'timeout' }), true);
});

test('房主登記失敗會拒絕建立房間，不能誤顯示開房成功', async () => {
    const f = fixture({ publishError: true });
    const pending = f.manager.initHost();
    const rejection = assert.rejects(pending, error => error.type === 'room-register-failed');
    await flush();
    f.peers[0].emit('open', 'fixture-host');
    await rejection;
    assert.equal(f.peers[0].destroyed, true);
});

test('房主未完成的握手不阻擋下一次加入，舊連線事件不會蓋掉新連線', async () => {
    const f = fixture();
    const pending = f.manager.initHost();
    await flush();
    f.peers[0].emit('open', 'fixture-host');
    await pending;
    const old = channel(), next = channel();
    f.peers[0].emit('connection', old);
    f.peers[0].emit('connection', next);
    assert.equal(old.closed, true);
    old.emit('open');
    assert.equal(f.connected, 0);
    next.open = true;
    next.emit('open');
    assert.equal(f.connected, 1);
    assert.equal(f.manager.conn, next);
    f.manager.disconnect();
});

test('中途取消及換帳號不會沿用前一個帳號的中繼設定', async () => {
    const f = fixture();
    await f.manager.getPeerOptions();
    await f.manager.getPeerOptions();
    assert.equal(f.requests.length, 1);
    f.setUser({ uid: 'other-fixture', getIdToken: async () => 'other-token' });
    await f.manager.getPeerOptions();
    assert.equal(f.requests.length, 2);
    const pending = f.manager.joinRoom('ABCD');
    f.manager.disconnect();
    await assert.rejects(pending, error => error.type === 'cancelled');
    assert.equal(f.peers.length, 0);
});

test('舊房主的延遲清理不會刪除同代碼的新房間', () => {
    const f = fixture();
    let current = { peerId: 'new-host' };
    f.room.transaction = async update => { const next = update(current); if (next !== undefined) current = next; };
    f.manager.removeRoomEntry(f.room, 'old-host');
    assert.equal(current.peerId, 'new-host');
    f.manager.removeRoomEntry(f.room, 'new-host');
    assert.equal(current, null);
});
