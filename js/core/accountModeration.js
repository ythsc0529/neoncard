/* Minimal player notice, independent of private cases and administrator notes. */
(function (root) {
    'use strict';
    let dialog, sequence = 0, checkedUid = null, appealVersion = null;
    const pending = new Map();
    const appealPending = new Map();
    async function submitAppeal(notice, reason) {
        const user = root.AuthManager.getCurrentUser();
        if (!user) throw new Error('請先登入再提出申訴。');
        if (typeof reason !== 'string' || !reason.trim() || reason.length > 1000) throw new Error('請填寫申訴原因，最多 1000 字。');
        if (!notice || !Number.isInteger(notice.version) || notice.version < 1 || !['temporary','permanent'].includes(notice.kind)) throw new Error('停權資料已變更，請重新檢查帳號狀態。');
        const id = user.uid + '_' + notice.version;
        if (appealPending.has(id)) return appealPending.get(id);
        const work = (async () => {
            if (root.navigator?.onLine === false) throw new Error('目前離線，尚未送出申訴。請恢復連線後重試。');
            const db = root.AuthManager.getDb();
            const ref = db.collection('appealReceipts').doc(id);
            const receipt = await ref.get({ source: 'server' });
            if (receipt.exists) return { appealId: id };
            root.AuthManager.initializeAppCheck?.();
            const stamp = () => root.firebase.firestore.FieldValue.serverTimestamp();
            await db.runTransaction(async tx => {
                if ((await tx.get(ref)).exists) return;
                tx.set(db.collection('appeals').doc(id), { appealId: id, uid: user.uid, restrictionVersion: notice.version,
                    restriction: {kind: notice.kind, reason: notice.reason, issuedAt: notice.issuedAt, durationSeconds: notice.durationSeconds, version: notice.version},
                    reason: reason.trim(), submittedAt: stamp(), status: 'pending', revision: 0 });
                tx.set(ref, { appealId: id, uid: user.uid, restrictionVersion: notice.version, submittedAt: stamp() });
            });
            return { appealId: id };
        })();
        appealPending.set(id, work);
        try { return await work; } finally { if (appealPending.get(id) === work) appealPending.delete(id); }
    }
    function endTime(notice) { return notice?.kind === 'temporary' ? notice.issuedAt.toMillis() + notice.durationSeconds * 1000 : null; }
    function reset() { sequence++; checkedUid = null; appealVersion = null; pending.clear(); dialog?.close(); }
    function render(notice, blocked, failed = false) {
        const acknowledgement = 'neoncard:moderation-notice:' + root.AuthManager.getCurrentUser()?.uid + ':' + notice?.version;
        try { if (!blocked && !failed && root.sessionStorage?.getItem(acknowledgement) === '1') return; } catch {}
        if (!dialog) {
            dialog = document.createElement('dialog'); dialog.setAttribute('aria-labelledby', 'account-notice-title');
            dialog.style.cssText = 'box-sizing:border-box;margin:auto;width:min(520px,calc(100% - 32px));max-height:calc(100dvh - 32px);overflow:auto;border:4px solid #171717;padding:26px;background:#fffdf7;color:#171717;font:16px system-ui;box-shadow:7px 7px 0 #a62d33';
            dialog.innerHTML = '<h2 id="account-notice-title"></h2><p data-summary></p><p data-reason style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.8"></p><p data-expiry></p><div style="display:flex;gap:12px;flex-wrap:wrap"><button data-retry>重新檢查</button><button data-appeal>提出申訴</button><button data-logout>登出</button><button data-continue>繼續遊戲</button></div><form data-appeal-form hidden style="margin-top:24px"><label for="account-appeal-reason">申訴原因（必填，最多 1000 字）</label><textarea id="account-appeal-reason" aria-label="申訴原因" required maxlength="1000" rows="5" placeholder="請說明你認為處分需要重新審查的原因" style="box-sizing:border-box;width:100%;margin:10px 0;padding:12px;font:inherit;border:2px solid #171717"></textarea><p style="font-size:14px;line-height:1.6">每次停權處分可提出一次申訴，送出後由管理員人工審查。申訴不會自動解除停權。</p><button type="submit" data-send-appeal>送出申訴</button><p data-appeal-status role="status" aria-live="polite"></p></form>';
            for (const button of dialog.querySelectorAll('button')) button.style.cssText = 'padding:12px 18px;border:2px solid #171717;background:#f5cb50;color:#171717;font:inherit;cursor:pointer';
            dialog.querySelector('[data-retry]').onclick = () => location.reload();
            dialog.querySelector('[data-logout]').onclick = async () => { await root.AuthManager.signOut(); location.href = 'index.html'; };
            document.body.append(dialog);
        }
        dialog.querySelector('[data-continue]').onclick = () => { try { root.sessionStorage?.setItem(acknowledgement, '1'); } catch {} dialog.close(); };
        dialog.oncancel = event => { if (blocked || failed) event.preventDefault(); };
        dialog.querySelector('h2').textContent = failed ? '無法確認帳號狀態' : blocked ? (notice.kind === 'permanent' ? '帳號已永久停權' : '帳號暫時停權') : notice.kind === 'cleared' ? '停權已解除' : '暫時停權已到期';
        dialog.querySelector('[data-summary]').textContent = failed ? '請確認網路連線後重新檢查。帳號狀態確認前暫時無法進入遊戲。' : blocked ? '此帳號目前無法使用遊戲服務。' : '你的帳號目前可以繼續使用遊戲服務。';
        dialog.querySelector('[data-reason]').textContent = notice ? '原因：' + notice.reason : '';
        const expiry = endTime(notice);
        dialog.querySelector('[data-expiry]').textContent = notice?.kind === 'permanent' ? '期限：永久' : expiry ? '期限：' + new Date(expiry).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' }) + '（台灣時間）' : '';
        dialog.querySelector('[data-continue]').hidden = blocked || failed;
        const form = dialog.querySelector('[data-appeal-form]');
        const field = dialog.querySelector('textarea');
        const send = dialog.querySelector('[data-send-appeal]');
        const status = dialog.querySelector('[data-appeal-status]');
        const ticket = sequence;
        const stillCurrent = () => ticket === sequence && root.AuthManager.getCurrentUser()?.uid === checkedUid && appealVersion === notice?.version;
        if (appealVersion !== notice?.version) { form.hidden = true; field.value = ''; field.readOnly = false; status.textContent = ''; send.disabled = false; send.textContent = '送出申訴'; appealVersion = notice?.version; }
        dialog.querySelector('[data-appeal]').hidden = !blocked || failed;
        dialog.querySelector('[data-appeal]').onclick = () => { form.hidden = !form.hidden; if (!form.hidden) field.focus(); };
        form.onsubmit = async event => {
            event.preventDefault(); if (send.disabled || !form.reportValidity()) return;
            if (!field.value.trim()) { status.textContent = '請填寫申訴原因，不能只填空白。'; field.focus(); return; }
            send.disabled = true; field.disabled = true; status.textContent = '送出中，正在等待伺服器確認…';
            let timeout;
            try {
                const result = await Promise.race([submitAppeal(notice, field.value), new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('尚未確認收件，請檢查連線後重試。')),20000); })]);
                if (!stillCurrent()) return;
                status.textContent = '已收到申訴，將由管理員人工審查。收件編號：' + result.appealId; send.textContent = '已收到申訴'; field.readOnly = true;
            } catch (error) {
                if (!stillCurrent()) return;
                status.textContent = error.code === 'permission-denied' ? '尚未收件。停權資料可能已變更，請重新檢查後重試。' : error.message || '申訴送出失敗，請重試。';
                send.disabled = false; send.textContent = '重試送出';
            } finally { clearTimeout(timeout); if (stillCurrent()) field.disabled = false; }
        };
        if (!dialog.open) dialog.showModal();
    }
    async function inspect(user) {
        const ticket = sequence;
        try {
            const db = root.AuthManager.getDb();
            const result = await db.collection('accountNotices').doc(user.uid).get({ source: 'server' });
            if (ticket !== sequence || root.AuthManager.getCurrentUser()?.uid !== user.uid) return false;
            if (!result.exists) return true;
            const notice = result.data();
            let blocked = notice.kind === 'permanent';
            if (notice.kind === 'temporary') {
                // The server evaluates expiry using request.time; device clock cannot unlock access.
                try { await db.collection('accountAccess').doc(user.uid).get({ source: 'server' }); }
                catch (error) { if (error.code !== 'permission-denied') throw error; blocked = true; }
            }
            if (ticket !== sequence || root.AuthManager.getCurrentUser()?.uid !== user.uid) return false;
            render(notice, blocked); return !blocked;
        } catch (error) {
            if (ticket === sequence && root.AuthManager.getCurrentUser()?.uid === user.uid) render(null, true, true);
            return false;
        }
    }
    async function check(user) {
        if (!user) { reset(); return true; }
        if (checkedUid !== user.uid) { reset(); checkedUid = user.uid; }
        if (pending.has(user.uid)) return pending.get(user.uid);
        const work = inspect(user); pending.set(user.uid, work);
        try { return await work; } finally { if (pending.get(user.uid) === work) pending.delete(user.uid); }
    }
    root.AccountModeration = { check, reset, endTime, submitAppeal };
})(window);
