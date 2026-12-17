const test = require('node:test');
const assert = require('node:assert/strict');
const { generateKeyPairSync, sign } = require('node:crypto');
const load = () => import('../netlify/functions/turn-credentials.mjs');
const env = key => ({ EXPRESSTURN_USERNAME: 'fixture-user', EXPRESSTURN_PASSWORD: 'fixture-password' })[key];
const request = (origin = 'https://neoncard.local', token = 'fixture.token') => new Request('https://example.test/.netlify/functions/turn-credentials', { method: 'POST', headers: { Origin: origin, Authorization: `Bearer ${token}` } });

function signedFixture() {
    const pair = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const publicKey = pair.publicKey.export({ type: 'spki', format: 'pem' });
    const now = 1800000000000, seconds = now / 1000;
    const claims = { sub: 'fixture-uid', aud: 'neoncard-c4e2c', iss: 'https://securetoken.google.com/neoncard-c4e2c', iat: seconds - 60, auth_time: seconds - 60, exp: seconds + 600 };
    const token = (kid = 'fixture') => {
        const body = [Buffer.from(JSON.stringify({ alg: 'RS256', kid })).toString('base64url'), Buffer.from(JSON.stringify(claims)).toString('base64url')].join('.');
        return `${body}.${sign('RSA-SHA256', Buffer.from(body), pair.privateKey).toString('base64url')}`;
    };
    return { now, publicKey, token };
}

test('已登入的網頁、Android 及桌面可取得免費中繼，回應不可快取', async () => {
    const { createTurnHandler } = await load();
    const handler = createTurnHandler({ env, checkAccess: async uid => { assert.equal(uid,'fixture-uid'); return true; }, verifyToken: async token => { assert.equal(token, 'fixture.token'); return 'fixture-uid'; } });
    for (const origin of ['https://uptocard.netlify.app', 'https://neoncard.local', 'neoncard://studio']) {
        const response = await handler(request(origin));
        assert.equal(response.status, 200);
        assert.equal(response.headers.get('access-control-allow-origin'), origin);
        assert.match(response.headers.get('cache-control'), /no-store/);
        const data = await response.json();
        assert.equal(data.iceServers[1].credential, 'fixture-password');
        assert.ok(data.iceServers[1].urls.every(url => url.includes('free.expressturn.com:3478')));
    }
});

test('陌生網站、未登入、無效登入及未設定憑證均不能取得中繼密碼', async () => {
    const { createTurnHandler } = await load();
    const handler = createTurnHandler({ env, verifyToken: async () => { throw new Error('fixture-password'); } });
    for (const r of [request('https://unknown.test'), request(), new Request('https://example.test', { method: 'POST' })]) {
        const response = await handler(r);
        assert.ok([401, 403].includes(response.status));
        assert.doesNotMatch(await response.text(), /fixture-password|fixture-user/);
    }
    const missing = createTurnHandler({ env: () => undefined, verifyToken: async () => 'uid' });
    assert.equal((await missing(request())).status, 503);
});

test('原生跨來源預檢可通過，但 GET 不會回傳憑證', async () => {
    const { createTurnHandler } = await load();
    const handler = createTurnHandler({ env });
    const preflight = await handler(new Request('https://example.test', { method: 'OPTIONS', headers: { Origin: 'neoncard://studio' } }));
    assert.equal(preflight.status, 204);
    assert.match(preflight.headers.get('access-control-allow-headers'), /Authorization/);
    assert.equal((await handler(new Request('https://example.test'))).status, 405);
});

test('Firebase 驗證真正檢查 RSA 簽章、有效期限和專案，不能只解碼 token', async () => {
    const { firebaseVerifier } = await load();
    const pair = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const publicKey = pair.publicKey.export({ type: 'spki', format: 'pem' });
    const now = 1800000000000, seconds = now / 1000;
    let fetches = 0;
    const verifyToken = firebaseVerifier(async () => { fetches++; return Response.json({ fixture: publicKey }, { headers: { 'cache-control': 'max-age=3600' } }); }, () => now);
    const claims = { sub: 'fixture-uid', aud: 'neoncard-c4e2c', iss: 'https://securetoken.google.com/neoncard-c4e2c', iat: seconds - 60, auth_time: seconds - 60, exp: seconds + 600 };
    const token = values => {
        const body = [Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'fixture' })).toString('base64url'), Buffer.from(JSON.stringify(values)).toString('base64url')].join('.');
        return `${body}.${sign('RSA-SHA256', Buffer.from(body), pair.privateKey).toString('base64url')}`;
    };
    assert.equal(await verifyToken(token(claims)), 'fixture-uid');
    await verifyToken(token(claims));
    assert.equal(fetches, 1);
    for (const values of [{ ...claims, exp: seconds - 1 }, { ...claims, aud: 'foreign-project' }, { ...claims, iss: 'https://attacker.test' }, { ...claims, auth_time: seconds + 60 }, { ...claims, sub: '' }]) await assert.rejects(verifyToken(token(values)));
    const forged = token(claims).split('.');
    forged[1] = Buffer.from(JSON.stringify({ ...claims, sub: 'forged-user' })).toString('base64url');
    await assert.rejects(verifyToken(forged.join('.')));
});

test('驗證公鑰服務暫時失效不誤報玩家登入失效，也不回傳設定', async () => {
    const { createTurnHandler } = await load();
    const handler = createTurnHandler({ env, verifyToken: async () => { throw Object.assign(new Error('unavailable'), { code: 'verification-unavailable' }); } });
    const response = await handler(request());
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'relay-unavailable' });
});

test('真正公鑰查詢斷線、逾時或回應損壞回傳 503，不誤報登入過期', async () => {
    const { createTurnHandler, firebaseVerifier } = await load();
    const f = signedFixture();
    for (const fetcher of [
        async () => { throw new TypeError('fixture network failure'); },
        async () => { throw new DOMException('fixture timeout', 'TimeoutError'); },
        async () => new Response('not json'),
        async () => Response.json(null),
        async () => Response.json({ fixture: false })
    ]) {
        const handler = createTurnHandler({ env, verifyToken: firebaseVerifier(fetcher, () => f.now) });
        const response = await handler(request('https://neoncard.local', f.token()));
        assert.equal(response.status, 503);
        assert.deepEqual(await response.json(), { error: 'relay-unavailable' });
    }
});

test('Firebase 換簽署公鑰時更新快取，驗證有效新憑證且拒絕未知簽署者', async () => {
    const { firebaseVerifier } = await load();
    const f = signedFixture();
    let fetches = 0;
    const verifier = firebaseVerifier(async () => {
        fetches++;
        return Response.json(fetches === 1 ? { fixture: f.publicKey } : { fixture: f.publicKey, rotated: f.publicKey },
            { headers: { 'cache-control': 'max-age=3600' } });
    }, () => f.now);
    assert.equal(await verifier(f.token()), 'fixture-uid');
    assert.equal(await verifier(f.token('rotated')), 'fixture-uid');
    assert.equal(fetches, 2);
    await assert.rejects(verifier(f.token('unknown')));
});
