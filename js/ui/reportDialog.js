(function (root) {
    'use strict';
    let dialog, busy = false, context, onClose, returnFocus;
    const drafts = new Map();
    function open(snapshot, closeCallback) {
        if (dialog?.open) return;
        context = snapshot;
        onClose = closeCallback;
        returnFocus = document.activeElement;
        if (!dialog) build();
        const draft = drafts.get(context?.matchId) || { reason: '', description: '' };
        dialog.querySelector('select').value = draft.reason;
        dialog.querySelector('textarea').value = draft.description;
        dialog.querySelector('[data-opponent]').textContent = context?.opponentName || '對手';
        dialog.querySelector('[role=status]').textContent = '';
        dialog.querySelector('[type=submit]').disabled = false;
        dialog.querySelector('[type=submit]').textContent = '送出檢舉';
        dialog.showModal();
        dialog.querySelector('select').focus();
    }
    function close() {
        if (busy) return;
        drafts.set(context?.matchId, { reason: dialog.querySelector('select').value, description: dialog.querySelector('textarea').value });
        dialog.close();
        onClose?.();
        returnFocus?.focus();
    }
    function build() {
        dialog = document.createElement('dialog');
        dialog.className = 'report-dialog';
        dialog.setAttribute('aria-labelledby', 'report-title');
        // All variable text is assigned with textContent, never HTML.
        dialog.innerHTML = `<form><div class="report-kicker">NEONCARD · 公平對戰</div><h2 id="report-title">檢舉對手</h2>
            <p>檢舉對象：<strong data-opponent></strong></p>
            <label>檢舉原因<select aria-label="檢舉原因" required></select></label>
            <label>補充說明 <span>（選填，最多 500 字）</span><textarea aria-label="補充說明" maxlength="500" rows="5" placeholder="請描述本場遇到的情況"></textarea></label>
            <p class="report-help">我們會人工審查。請勿填寫密碼或其他個人機密。</p>
            <p role="status" aria-live="polite"></p><div class="report-actions"><button type="button">關閉</button><button type="submit">送出檢舉</button></div></form>`;
        const placeholder = document.createElement('option');
        placeholder.value = ''; placeholder.textContent = '請選擇檢舉原因'; placeholder.disabled = true;
        dialog.querySelector('select').append(placeholder);
        for (const [value, label] of Object.entries(root.PlayerReporting.reasons)) {
            const option = document.createElement('option'); option.value = value; option.textContent = label;
            dialog.querySelector('select').append(option);
        }
        dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
        dialog.querySelector('[type=button]').onclick = close;
        dialog.querySelector('form').onsubmit = async event => {
            event.preventDefault(); if (busy) return;
            if (!dialog.querySelector('form').reportValidity()) return;
            busy = true;
            const submit = dialog.querySelector('[type=submit]');
            const closeButton = dialog.querySelector('[type=button]');
            const status = dialog.querySelector('[role=status]');
            submit.disabled = closeButton.disabled = true;
            status.textContent = '送出中，正在等待伺服器確認…';
            try {
                let timeout;
                const receipt = await Promise.race([
                    root.PlayerReporting.submit(context, dialog.querySelector('select').value, dialog.querySelector('textarea').value),
                    new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('尚未確認收件，請檢查連線後重試。')), 20000); })
                ]).finally(() => clearTimeout(timeout));
                status.textContent = '已收到檢舉。感謝你協助維護公平對戰。收件編號：' + receipt.caseId;
                submit.textContent = '已收到檢舉';
            } catch (error) {
                status.textContent = /permission-denied/.test(error.code || '')
                    ? '尚未收件。可能已達提交限制或資料未通過驗證，請稍後重試。'
                    : /unavailable|deadline/.test(error.code || '') ? '連線未完成，尚未確認收件。請恢復連線後重試。' : error.message || '送出失敗，請重試。';
                submit.disabled = false; submit.textContent = '重試送出';
            } finally { busy = false; closeButton.disabled = false; }
        };
        document.body.append(dialog);
    }
    root.ReportDialog = { open, isOpen: () => Boolean(dialog?.open) };
})(window);
