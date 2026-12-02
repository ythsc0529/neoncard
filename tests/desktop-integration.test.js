const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const vm=require('node:vm');

test('desktop updater returns to launcher without querying or opening Google Play', async () => {
    const source = await fs.readFile(path.resolve(__dirname, '../js/core/updater.js'), 'utf8');
    let shown = 0;
    const context = { window: { DesktopBridge: { isDesktop: true, showLauncher: async () => shown++ }, addEventListener() {} }, document: { readyState: 'loading' }, fetch() { assert.fail('desktop must not fetch Android update metadata'); } };
    vm.runInNewContext(source, context);
    await context.window.Updater.checkVersion(); await context.window.Updater.checkVersion(true); await context.window.Updater.openStore();
    assert.equal(shown, 2);
});

test('desktop auth validates a Google credential and does not open a web popup', async () => {
    const source = await fs.readFile(path.resolve(__dirname, '../js/core/auth.js'), 'utf8');
    let value, popup = 0;
    const auth = { signInWithCredential: async credential => value = credential, signInWithPopup: () => popup++ };
    const firebase = { apps: [{}], auth: () => auth }; firebase.auth.GoogleAuthProvider = { credential: token => ({ token }) };
    const context = { window: { DesktopBridge: { isDesktop: true, signInWithGoogle: async () => ({ idToken: 'desktop-fixture' }) } }, firebase, navigator: { userAgent: '' } };
    vm.runInNewContext(source, context); await context.window.AuthManager.signInWithGoogle();
    assert.equal(value.token, 'desktop-fixture'); assert.equal(popup, 0);
});

async function desktopSettingsFixture(bridge, saveSettings = () => {}) {
    const elements = Object.fromEntries(['desktopExitSettings', 'desktopExitButton', 'desktopExitStatus'].map(id => [id, { hidden: true, disabled: false, addEventListener(type, listener) { this[type] = listener; } }]));
    const source = await fs.readFile(path.resolve(__dirname, '../js/ui/desktopSettings.js'), 'utf8');
    vm.runInNewContext(source, { window: { DesktopBridge: bridge, saveSettings }, document: { getElementById: id => elements[id] } });
    return elements;
}

test('desktop exit stays hidden on web, Android, and launchers without quit support', async () => {
    for (const bridge of [undefined, { isDesktop: false, quitGame() { assert.fail(); } }, { isDesktop: true }]) {
        const elements = await desktopSettingsFixture(bridge);
        assert.equal(elements.desktopExitSettings.hidden, true);
        assert.equal(elements.desktopExitButton.click, undefined);
    }
});

test('desktop exit saves settings before closing the game and ignores repeated clicks', async () => {
    const calls = [];
    let finish;
    const elements = await desktopSettingsFixture({ isDesktop: true, quitGame: () => { calls.push('quit'); return new Promise(resolve => { finish = resolve; }); } }, () => calls.push('save'));
    assert.equal(elements.desktopExitSettings.hidden, false);
    const pending = elements.desktopExitButton.click();
    await elements.desktopExitButton.click();
    assert.deepEqual(calls, ['save', 'quit']);
    assert.equal(elements.desktopExitButton.disabled, true);
    finish(); await pending;
});

test('desktop exit failures remain retryable without exposing internal errors', async () => {
    let attempts = 0;
    const elements = await desktopSettingsFixture({ isDesktop: true, quitGame: async () => { attempts++; if (attempts === 1) throw new Error('internal IPC details'); } });
    await elements.desktopExitButton.click();
    assert.equal(elements.desktopExitButton.disabled, false);
    assert.equal(elements.desktopExitStatus.hidden, false);
    assert.equal(elements.desktopExitStatus.textContent, '無法退出遊戲，請再試一次。');
    await elements.desktopExitButton.click();
    assert.equal(attempts, 2);
    assert.equal(elements.desktopExitStatus.hidden, true);
});
