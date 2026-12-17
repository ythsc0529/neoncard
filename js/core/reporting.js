/* Reports use online transactions: no offline write queue and no optimistic receipt. */
(function (root) {
    'use strict';
    const reasons = Object.freeze({ cheating: '疑似作弊', afk: '惡意拖延／掛機', name: '不當暱稱', other: '其他' });
    const matchPattern = /^m_[a-f0-9]{32}$/;
    let active = null;
    const pending = new Map();
    let appCheckStarted = false;
    function initializeAppCheck() {
        if (typeof root.AuthManager.initializeAppCheck === 'function') {
            root.AuthManager.initializeAppCheck();
            return;
        }
        const key = root.NEONCARD_REPORT_CONFIG?.appCheckSiteKey;
        if (!key || appCheckStarted) return;
        if (typeof root.firebase.appCheck !== 'function') throw new Error('安全驗證尚未載入，請重新開啟遊戲後重試。');
        const provider = root.NEONCARD_REPORT_CONFIG.appCheckProvider === 'recaptcha-enterprise'
            ? new root.firebase.appCheck.ReCaptchaEnterpriseProvider(key) : key;
        root.firebase.appCheck().activate(provider, true);
        appCheckStarted = true;
    }
    function newMatchId() {
        const bytes = new Uint8Array(16);
        root.crypto.getRandomValues(bytes);
        return 'm_' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    }
    function begin({ matchId = newMatchId(), mode, opponentId = '', opponentName = '', reporterName = '' }) {
        // Each page load / new connection / rematch replaces the entire snapshot.
        active = Object.freeze({ matchId, mode, opponentId, opponentName, reporterName, startedAtMs: Date.now() });
        return active;
    }
    function identify(opponentId, opponentName) {
        if (active) active = Object.freeze({ ...active, opponentId: opponentId || 'unknown', opponentName: opponentName || '對手' });
    }
    function snapshot() { return active && Object.freeze({ ...active, endedAtMs: Date.now() }); }
    function clear() { active = null; }
    function caseId(uid, matchId) {
        if (!matchPattern.test(matchId) || !uid || uid.includes('/')) throw new Error('對局資料尚未準備完成。');
        return uid + '_' + matchId;
    }
    async function submit(context, reason, description = '') {
        const user = root.AuthManager.getCurrentUser();
        if (!user) throw new Error('請先登入，再送出檢舉。');
        if (!context || !reasons[reason] || description.length > 500) throw new Error('請選擇原因，補充說明限 500 字。');
        const id = caseId(user.uid, context.matchId);
        if (pending.has(id)) return pending.get(id);
        const work = send(user, id, context, reason, description);
        pending.set(id, work);
        try { return await work; } finally { pending.delete(id); }
    }
    async function send(user, id, context, reason, description) {
        if (root.navigator?.onLine === false) throw new Error('目前離線，尚未送出。請恢復連線後重試。');
        const db = root.AuthManager.getDb();
        initializeAppCheck();
        const receiptRef = db.collection('reportReceipts').doc(id);
        // Explicit server read also resolves an acknowledgement lost on an earlier attempt.
        const receipt = await receiptRef.get({ source: 'server' });
        if (receipt.exists) return { caseId: id };
        const opponentId = String(context.opponentId || 'unknown').slice(0, 160);
        let opponentType = 'unknown';
        let classificationBasis = 'no_registry_or_account';
        const botName = opponentId.startsWith('NPC_') ? opponentId.slice(4) : '';
        if (Object.hasOwn(root.NPC_PROFILES || {}, botName)) {
            opponentType = 'npc'; classificationBasis = 'protected_npc_registry_v1';
        } else if (opponentId !== 'unknown' && !opponentId.includes('/')) {
            const account = await db.collection('users').doc(opponentId).get({ source: 'server' });
            if (account.exists) { opponentType = 'human'; classificationBasis = 'existing_account'; }
        }
        const stamp = () => root.firebase.firestore.FieldValue.serverTimestamp();
        const report = {
            caseId: id, matchId: context.matchId, reporterUid: user.uid,
            reporterName: String(context.reporterName || user.displayName || '玩家').slice(0, 80),
            opponentId, opponentName: String(context.opponentName || '對手').slice(0, 80),
            mode: context.mode, reason, description: description.trim(),
            startedAtMs: context.startedAtMs, endedAtMs: context.endedAtMs,
            receivedAt: stamp(), gameVersion: String(root.APP_VERSION || root.NEONCARD_REPORT_VERSION || 'unknown').slice(0, 40),
            platform: String(root.Capacitor?.getPlatform?.() || (root.DesktopBridge?.isDesktop ? 'windows' : 'web')).slice(0, 40),
            opponentType, classificationBasis, participation: 'client_claim_only',
            source: 'client_snapshot', status: 'pending', revision: 0
        };
        await db.runTransaction(async tx => {
            const existing = await tx.get(receiptRef);
            if (existing.exists) return;
            const limiter = db.collection('reportLimits').doc(user.uid);
            const previous = await tx.get(limiter);
            const data = previous.data();
            const reset = !data || Date.now() - data.windowStart.toMillis() >= 86400000;
            tx.set(db.collection('reports').doc(id), report);
            tx.set(receiptRef, { caseId: id, reporterUid: user.uid, receivedAt: stamp() });
            tx.set(limiter, { lastAt: stamp(), lastCaseId: id,
                windowStart: reset ? stamp() : data.windowStart, count: reset ? 1 : data.count + 1 });
        });
        // runTransaction resolves only after the backend commits; no cached success.
        return { caseId: id };
    }
    root.PlayerReporting = { reasons, newMatchId, begin, identify, snapshot, clear, caseId, submit };
})(typeof window === 'undefined' ? globalThis : window);
