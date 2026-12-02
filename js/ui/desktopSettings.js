(() => {
    'use strict';
    const bridge = window.DesktopBridge;
    const section = document.getElementById('desktopExitSettings');
    const button = document.getElementById('desktopExitButton');
    const status = document.getElementById('desktopExitStatus');
    if (!section || !button || !status || !bridge?.isDesktop || typeof bridge.quitGame !== 'function') return;
    section.hidden = false;
    let exiting = false;
    button.addEventListener('click', async () => {
        if (exiting) return;
        exiting = true;
        button.disabled = true;
        status.hidden = true;
        try {
            if (typeof window.saveSettings === 'function') window.saveSettings();
            await bridge.quitGame();
        } catch {
            status.textContent = '無法退出遊戲，請再試一次。';
            status.hidden = false;
            button.disabled = false;
            exiting = false;
        }
    });
})();
