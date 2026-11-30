const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const safari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Version/18.6 Mobile/15E148 Safari/604.1';
const quiet = { log() {}, warn() {}, error() {} };

function makeAuth({ ua = safari, platform = 'web', popup, nativeLogin } = {}) {
    const listeners = new Set();
    const calls = { popups: 0, redirects: 0, persistence: 0, redirectsRead: 0, settings: [], native: [], credentials: [] };
    const auth = {
        currentUser: null,
        setPersistence() { calls.persistence++; return new Promise(() => {}); },
        getRedirectResult() { calls.redirectsRead++; return Promise.resolve(null); },
        signInWithPopup(provider) { calls.popups++; return popup ? popup(provider) : Promise.resolve({ user: { uid: 'existing' } }); },
        signInWithRedirect() { calls.redirects++; return Promise.resolve(); },
        signInWithCredential(credential) { calls.credentials.push(credential); return Promise.resolve(); },
        onAuthStateChanged(callback) { listeners.add(callback); return () => listeners.delete(callback); }
    };
    const firebase = {
        apps: [{}], auth: () => auth,
        firestore: () => ({ settings: settings => calls.settings.push(settings) }),
        database: () => ({})
    };
    firebase.auth.GoogleAuthProvider = class {
        setCustomParameters(parameters) { this.parameters = parameters; }
        static credential(idToken) { return { idToken }; }
    };
    const context = vm.createContext({
        window: { Capacitor: { getPlatform: () => platform, Plugins: {
            FirebaseAuthentication: { signInWithGoogle: options => {
                calls.native.push(options);
                return nativeLogin ? nativeLogin(options) : Promise.resolve({ credential: { idToken: 'fixture-only' } });
            } }
        } } },
        navigator: { userAgent: ua, platform: /Macintosh/.test(ua) ? 'MacIntel' : '', maxTouchPoints: /Macintosh/.test(ua) ? 5 : 0 },
        firebase, console: quiet, alert() { assert.fail('AuthManager should leave error presentation to the page'); }
    });
    vm.runInContext(read('js/core/auth.js'), context);
    return { manager: context.window.AuthManager, calls, listeners, auth };
}

test('web popup opens during the click without waiting for a persistence operation', async () => {
    const fixture = makeAuth({ popup: provider => {
        assert.equal(provider.parameters.prompt, 'select_account');
        return Promise.resolve({ user: { uid: 'existing' } });
    } });
    const pending = fixture.manager.signInWithGoogle();
    assert.equal(fixture.calls.popups, 1, 'popup must start before yielding to a microtask');
    assert.equal(fixture.calls.persistence, 0);
    assert.equal((await pending).user.uid, 'existing');
});

test('blocked, cancelled and failed popups never redirect across the storage boundary', async () => {
    for (const code of ['auth/popup-blocked', 'auth/cancelled-popup-request', 'auth/popup-closed-by-user', 'auth/network-request-failed']) {
        const fixture = makeAuth({ popup: () => Promise.reject(Object.assign(new Error(code), { code })) });
        await assert.rejects(fixture.manager.signInWithGoogle(), error => error.code === code);
        assert.equal(fixture.calls.redirects, 0);
    }
});

test('each auth observer runs once, can unsubscribe, and restores the existing user', () => {
    const fixture = makeAuth();
    fixture.manager.init();
    fixture.manager.init();
    let runs = 0;
    const unsubscribe = fixture.manager.onAuthChanged(() => runs++);
    assert.equal(fixture.listeners.size, 1);
    fixture.auth.currentUser = { uid: 'existing' };
    for (const listener of fixture.listeners) listener(fixture.auth.currentUser);
    assert.equal(runs, 1);
    assert.equal(fixture.manager.getCurrentUser().uid, 'existing');
    assert.equal(fixture.calls.redirectsRead, 0);
    unsubscribe();
    assert.equal(fixture.listeners.size, 0);
    fixture.auth.currentUser = null;
    assert.equal(fixture.manager.getCurrentUser(), null, 'do not retain a stale user after unsubscribing');
});

test('only Apple web browsers receive the Firestore transport workaround', () => {
    for (const ua of [safari, 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.6 Safari/605.1.15', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15']) {
        const fixture = makeAuth({ ua });
        fixture.manager.init();
        assert.equal(fixture.calls.settings.length, 1);
        assert.equal(fixture.calls.settings[0].experimentalForceLongPolling, true);
        assert.equal(fixture.calls.settings[0].experimentalAutoDetectLongPolling, false);
    }
    for (const options of [
        { ua: 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36' },
        { ua: 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36' },
        { platform: 'ios' }, { platform: 'android' }
    ]) {
        const fixture = makeAuth(options);
        fixture.manager.init();
        assert.equal(fixture.calls.settings.length, 0);
    }
});

test('Android credential fallback and iOS still use native login without web OAuth', async () => {
    for (const platform of ['android', 'ios']) {
        const fixture = makeAuth({ platform, nativeLogin: options => {
            if (options?.useCredentialManager) return Promise.reject(new Error('no credential'));
            return Promise.resolve({ credential: { idToken: 'fixture-only' } });
        } });
        await fixture.manager.signInWithGoogle();
        assert.equal(fixture.calls.native.length, platform === 'android' ? 2 : 1);
        assert.equal(fixture.calls.credentials.length, 1);
        assert.equal(fixture.calls.popups, 0);
        assert.equal(fixture.calls.redirects, 0);
    }
});

const html = read('index.html');
const startup = html.slice(html.indexOf('let isAppStarted = false;'), html.indexOf('// ── Resource Loading'));

function makeStartup({ getProfile = async () => ({ isProfileSetup: true }), profileError = null, initError } = {}) {
    const timers = new Map();
    const nodes = {};
    const calls = { screens: [], setup: 0, main: 0, reads: 0 };
    let nextTimer = 0, observer, errorObserver;
    const context = vm.createContext({
        window: {}, console: quiet, currentUserProfile: null,
        localStorage: { getItem: key => key === 'neoncard_privacy_version' ? '2026-11-23-r2' : null, removeItem() { assert.fail('must not clear player data'); } },
        document: { getElementById: id => nodes[id] ||= { classList: { add() {}, remove() {} }, style: {}, hidden: true, textContent: '' } },
        setTimeout: (fn, delay) => { timers.set(++nextTimer, { fn, delay }); return nextTimer; },
        clearTimeout: id => timers.delete(id),
        AuthManager: {
            init() { if (initError) throw initError; },
            onAuthChanged(callback, errorCallback) { observer = callback; errorObserver = errorCallback; }
        },
        UserProfile: { getProfile(uid) { calls.reads++; return getProfile(uid); }, getLastProfileError: () => profileError },
        showScreen: screen => calls.screens.push(screen),
        showFirstTimeSetup() { calls.setup++; }, showMain() { calls.main++; }
    });
    vm.runInContext(startup, context);
    return { context, timers, nodes, calls, start: () => vm.runInContext('startAppAfterLoading()', context),
        emit: user => observer(user), error: error => errorObserver(error),
        expire: delay => { const timer = [...timers.values()].find(timer => timer.delay === delay); assert.ok(timer); timer.fn(); } };
}

test('restored accounts show loading then enter the main menu with one profile read', async () => {
    const fixture = makeStartup();
    await fixture.start();
    assert.deepEqual(fixture.calls.screens, ['loading']);
    await fixture.emit({ uid: 'existing' });
    assert.equal(fixture.calls.reads, 1);
    assert.equal(fixture.calls.main, 1);
    assert.equal(fixture.calls.setup, 0);
    assert.equal([...fixture.timers.values()].some(timer => timer.delay === 15000), false);
});

test('new accounts reach setup only after a successful missing-profile read', async () => {
    const fixture = makeStartup({ getProfile: async () => null });
    await fixture.start();
    await fixture.emit(null);
    assert.equal(fixture.calls.screens.at(-1), 'login');
    await fixture.emit({ uid: 'new' });
    assert.equal(fixture.calls.setup, 1);
    assert.equal(fixture.calls.main, 0);
});

test('a stalled profile offers recovery and late completion cannot open a new account', async () => {
    let finish;
    const fixture = makeStartup({ getProfile: () => new Promise(resolve => { finish = resolve; }) });
    await fixture.start();
    const pending = fixture.emit({ uid: 'existing' });
    fixture.expire(15000);
    await pending;
    assert.equal(fixture.calls.screens.at(-1), 'login');
    assert.match(fixture.nodes.loginStatus.textContent, /逾時/);
    assert.equal(fixture.nodes.loginStatus.hidden, false);
    assert.equal(fixture.calls.setup, 0);
    finish(null);
    await Promise.resolve();
    assert.equal(fixture.calls.setup, 0);
    assert.equal(fixture.calls.main, 0);
});

test('failed cloud reads never send existing players to first-time setup', async () => {
    const fixture = makeStartup({ getProfile: async () => null, profileError: new Error('permission-denied') });
    await fixture.start();
    const pending = fixture.emit({ uid: 'existing' });
    await new Promise(resolve => setImmediate(resolve));
    fixture.expire(800);
    await pending;
    assert.equal(fixture.calls.reads, 2);
    assert.equal(fixture.calls.screens.at(-1), 'login');
    assert.match(fixture.nodes.loginStatus.textContent, /既有遊戲進度不會被重設/);
    assert.equal(fixture.calls.setup, 0);
});

test('auth startup timeout and initialization errors show a recovery message', async () => {
    const fixture = makeStartup();
    await fixture.start();
    fixture.expire(15000);
    assert.equal(fixture.calls.screens.at(-1), 'login');
    assert.match(fixture.nodes.loginStatus.textContent, /登入狀態讀取逾時/);
    fixture.error(new Error('auth/unavailable'));
    assert.match(fixture.nodes.loginStatus.textContent, /auth\/unavailable/);
    const failed = makeStartup({ initError: new Error('SDK unavailable') });
    await failed.start();
    assert.equal(failed.calls.screens.at(-1), 'login');
    assert.match(failed.nodes.loginStatus.textContent, /SDK unavailable/);
});

test('sign-out during a cloud read prevents a stale account from opening the menu', async () => {
    let finish;
    const fixture = makeStartup({ getProfile: () => new Promise(resolve => { finish = resolve; }) });
    await fixture.start();
    const pending = fixture.emit({ uid: 'existing' });
    await fixture.emit(null);
    finish({ isProfileSetup: true });
    await pending;
    assert.equal(fixture.calls.main, 0);
    assert.equal(fixture.calls.screens.at(-1), 'login');
});
