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
