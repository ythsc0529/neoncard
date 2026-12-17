/**
 * Neon Card Game - Firebase Auth & App Manager
 */

const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDK0A7oPyVIGSLXShqdOsqaDnkyW-dpN6U",
    authDomain: "neoncard-c4e2c.firebaseapp.com",
    databaseURL: "https://neoncard-c4e2c-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "neoncard-c4e2c",
    storageBucket: "neoncard-c4e2c.firebasestorage.app",
    messagingSenderId: "757364529881",
    appId: "1:757364529881:web:b2327c4575fb8ae89e3cc8",
    measurementId: "G-HFYQSBTDJ1"
};

const AuthManager = (() => {
    let _auth = null;
    let _db = null;
    let _rtdb = null;
    let _initialized = false;
    let _appCheckStarted = false;

    function initializeAppCheck() {
        const config = window.NEONCARD_REPORT_CONFIG;
        const native = window.Capacitor?.isNativePlatform?.() || ['android', 'ios'].includes(window.Capacitor?.getPlatform?.());
        if (!config?.appCheckSiteKey || native || window.DesktopBridge?.isDesktop || !/^https?:$/.test(window.location?.protocol || 'https:')) return false;
        if (_appCheckStarted) return true;
        if (typeof firebase.appCheck !== 'function') throw new Error('安全驗證尚未載入，請重新開啟遊戲後重試。');
        if (config.appCheckProvider && !['recaptcha-v3', 'recaptcha-enterprise'].includes(config.appCheckProvider)) throw new Error('安全驗證設定不正確。');
        const provider = config.appCheckProvider === 'recaptcha-enterprise'
            ? new firebase.appCheck.ReCaptchaEnterpriseProvider(config.appCheckSiteKey) : config.appCheckSiteKey;
        firebase.appCheck().activate(provider, true);
        _appCheckStarted = true;
        return true;
    }

    function init() {
        if (_initialized) return;
        if (!firebase.apps.length) {
            firebase.initializeApp(FIREBASE_CONFIG);
        }
        initializeAppCheck();
        if (typeof firebase.auth === 'function') _auth = firebase.auth();
        if (typeof firebase.firestore === 'function') {
            _db = firebase.firestore();
            const ua = navigator.userAgent || '';
            const isIOS = /iPad|iPhone|iPod/.test(ua) ||
                (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
            const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|Android/i.test(ua);
            const isNative = window.Capacitor?.isNativePlatform?.() ||
                ['android', 'ios'].includes(window.Capacitor?.getPlatform?.());
            // Safari can buffer Firestore's open response, leaving profile reads waiting.
            // Configure the transport before the first query (Firebase SDK issue #9789).
            if (!isNative && (isIOS || isSafari)) {
                _db.settings({ experimentalForceLongPolling: true, experimentalAutoDetectLongPolling: false });
            }
        }
        if (typeof firebase.database === 'function') _rtdb = firebase.database();
        _initialized = true;

        // ── [新增] 原生環境權限請求 ──
        const platform = (window.Capacitor && window.Capacitor.getPlatform) ? window.Capacitor.getPlatform() : "web";
        if (platform !== 'web') {
            requestNativePermissions();
        }

        // onAuthChanged owns each subscription. Registering it here too caused
        // every login/profile load to run twice. Firebase restores saved sessions itself.
    }

    async function requestNativePermissions() {
        try {
            const { LocalNotifications } = window.Capacitor.Plugins;
            if (LocalNotifications) {
                const status = await LocalNotifications.requestPermissions();
                console.log("[Auth] 通知權限狀態:", status.display);
            }
        } catch (e) {
            console.warn("[Auth] 請求通知權限失敗:", e);
        }
    }

    function isUserCancel(err) {
        if (!err) return false;
        const msg = (typeof err === 'string') ? err : (err.message || err.code || err.errorMessage || JSON.stringify(err));
        return (
            msg.includes("canceled") ||
            msg.includes("Canceled") ||
            msg.includes("cancelled") ||
            msg.includes("Cancelled") ||
            msg.includes("12501") ||
            msg.includes("1001") ||
            msg.includes("popup-closed-by-user") ||
            msg.includes("CancellationException") ||
            msg.includes("user canceled") ||
            msg.includes("Activity was cancelled") ||
            msg.includes("Caller has been cancelled")
        );
    }

    async function signInWithGoogle() {
        if (!_auth) init();

        if (window.DesktopBridge?.isDesktop) {
            const result = await window.DesktopBridge.signInWithGoogle();
            if (!result?.idToken) throw new Error('桌面登入尚未完成，請重新登入。');
            return _auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(result.idToken));
        }

        const platform = (window.Capacitor && window.Capacitor.getPlatform) ? window.Capacitor.getPlatform() : "unknown";
        console.log("[Auth] 當前偵測平台:", platform);

        // ── 1. Android / iOS：原生 Google 登入（嚴禁在 App 內走 Web OAuth 彈窗）──
        if (platform === 'android' || platform === 'ios') {
            const { FirebaseAuthentication } = window.Capacitor.Plugins || {};

            if (!FirebaseAuthentication) {
                const err = new Error("App 尚未載入 FirebaseAuthentication 原生插件，請確認已執行 npx cap sync 並重新打包。");
                alert(err.message);
                throw err;
            }

            let result = null;

            if (platform === 'android') {
                try {
                    console.log("[Auth] 優先嘗試使用 Credential Manager 登入...");
                    result = await FirebaseAuthentication.signInWithGoogle({
                        useCredentialManager: true
                    });
                    console.log("[Auth] Credential Manager 登入結果:", result);
                } catch (credErr) {
                    if (isUserCancel(credErr)) {
                        console.log("[Auth] 使用者在 Credential Manager 取消 Google 登入");
                        return;
                    }
                    console.warn("[Auth] Credential Manager 無可用憑證或失敗，自動降級切換至傳統 Google 登入 (GoogleSignInClient):", credErr);
                    try {
                        result = await FirebaseAuthentication.signInWithGoogle({
                            useCredentialManager: false
                        });
                        console.log("[Auth] 降級傳統 Google 登入成功:", result);
                    } catch (fallbackErr) {
                        if (isUserCancel(fallbackErr)) {
                            console.log("[Auth] 使用者在降級 Google 登入取消");
                            return;
                        }
                        console.error("[Auth] 傳統 Google 登入也失敗:", fallbackErr);
                        const fallbackMsg =
                            fallbackErr?.message ||
                            fallbackErr?.code ||
                            fallbackErr?.errorMessage ||
                            (typeof fallbackErr === 'string' ? fallbackErr : JSON.stringify(fallbackErr));
                        throw new Error(fallbackMsg);
                    }
                }
            } else {
                try {
                    result = await FirebaseAuthentication.signInWithGoogle();
                } catch (iosErr) {
                    if (isUserCancel(iosErr)) {
                        console.log("[Auth] 使用者取消 iOS Google 登入");
                        return;
                    }
                    throw iosErr;
                }
            }

            if (!result) {
                // 使用者取消返回
                return;
            }

            const googleIdToken = result?.credential?.idToken;

            if (!googleIdToken) {
                console.error("[Auth] Google 登入成功但沒有回傳 Google idToken:", result);
                throw new Error("Google 登入成功但沒有取得 idToken，無法同步 Firebase Web SDK。");
            }

            try {
                const credential = firebase.auth.GoogleAuthProvider.credential(googleIdToken);
                await _auth.signInWithCredential(credential);
                console.log("[Auth] Google 登入並同步 Web SDK 成功");
                return;
            } catch (syncErr) {
                console.error("[Auth] Google idToken 同步 Firebase Web SDK 失敗:", syncErr);
                throw syncErr;
            }
        }

        // ── 2. 純 Web：在點擊事件內立即開啟 Popup，保留 Safari 的使用者手勢 ──
        try {
            // Firebase defaults to local persistence and selects an available storage.
            // Awaiting setPersistence here can lose Safari's popup user activation.
            const provider = new firebase.auth.GoogleAuthProvider();
            provider.setCustomParameters({ prompt: 'select_account' });
            return await _auth.signInWithPopup(provider);
        } catch (webError) {
            if (webError.code === 'auth/popup-blocked') {
                const error = new Error('瀏覽器阻擋了 Google 登入視窗。請允許此網站的彈出式視窗，再按一次「使用 Google 登入」。');
                error.code = webError.code;
                throw error;
            }
            // Cross-site redirect fallback loses the result on Safari's partitioned
            // storage. Let the page display a retryable error instead.
            throw webError;
        }
    }

    async function signOut() {
        if (!_auth) return;
        await _auth.signOut();
    }

    function onAuthChanged(callback, onError) {
        if (!_auth) init();
        let sequence = 0;
        return _auth.onAuthStateChanged(async user => {
            const ticket = ++sequence;
            const allowed = !window.AccountModeration || await window.AccountModeration.check(user);
            if (ticket !== sequence) return;
            if (!allowed) { onError?.(Object.assign(new Error('帳號受限或狀態尚未確認。'), { code: 'account-restricted' })); return; }
            callback(user);
        }, onError);
    }
    async function requirePlayable() {
        if (!_auth) init();
        let user = _auth.currentUser;
        if (!user) user = await new Promise((resolve, reject) => {
            let off; off = _auth.onAuthStateChanged(value => { resolve(value); queueMicrotask(() => off?.()); }, reject);
        });
        if (window.AccountModeration && !await window.AccountModeration.check(user)) throw Object.assign(new Error('帳號受限或狀態尚未確認。'), { code: 'account-restricted' });
        return user;
    }

    function getCurrentUser() {
        if (!_auth) init();
        return _auth ? _auth.currentUser : null;
    }

    function getDb()   { if (!_db)   init(); return _db; }
    function getRtdb() { if (!_rtdb) init(); return _rtdb; }

    return { init, signInWithGoogle, signOut, onAuthChanged, getCurrentUser, getDb, getRtdb, requirePlayable, initializeAppCheck };
})();

window.AuthManager = AuthManager;
