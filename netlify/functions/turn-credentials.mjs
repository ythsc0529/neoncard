import { verify } from 'node:crypto';
import { createFirestore } from '../lib/casino-firestore.mjs';
import restrictionModule from '../lib/account-restrictions.cjs';

const PROJECT_ID = 'neoncard-c4e2c';
const CERT_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const ORIGINS = new Set(['https://uptocard.netlify.app', 'https://neoncard.local', 'http://neoncard.local', 'neoncard://studio', 'capacitor://localhost']);

// Verify Firebase's signature and project claims without a service-account key.
export function firebaseVerifier(fetcher = fetch, clock = Date.now) {
    let certificates = null;
    let refreshAt = 0;
    return async token => {
        const parts = token.split('.');
        if (parts.length !== 3 || token.length > 16384) throw new Error('invalid token');
        const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
        const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
        const now = Math.floor(clock() / 1000);
        if (header.alg !== 'RS256' || typeof header.kid !== 'string' ||
            claims.aud !== PROJECT_ID || claims.iss !== `https://securetoken.google.com/${PROJECT_ID}` ||
            typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 128 ||
            !Number.isFinite(claims.exp) || claims.exp <= now ||
            !Number.isFinite(claims.iat) || claims.iat > now ||
            !Number.isFinite(claims.auth_time) || claims.auth_time > now) throw new Error('invalid token');
        if (!certificates || clock() >= refreshAt || !Object.hasOwn(certificates, header.kid)) {
            try {
                const response = await fetcher(CERT_URL, { signal: AbortSignal.timeout(5000) });
                if (!response.ok) throw new Error('certificate service unavailable');
                const next = await response.json();
                if (!next || typeof next !== 'object' || Array.isArray(next) || !Object.keys(next).length ||
                    Object.values(next).some(value => typeof value !== 'string' || !/^-----BEGIN (CERTIFICATE|PUBLIC KEY)-----/.test(value))) {
                    throw new Error('invalid certificate response');
                }
                const maxAge = Number(/max-age=(\d+)/.exec(response.headers.get('cache-control') || '')?.[1] || 300);
                certificates = next;
                refreshAt = clock() + Math.min(maxAge, 3600) * 1000;
            } catch {
                // Transport/JSON failures belong to the verification service, not
                // the player's login. Never include tokens or response bodies.
                throw Object.assign(new Error('verification unavailable'), { code: 'verification-unavailable' });
            }
        }
        const certificate = Object.hasOwn(certificates, header.kid) && certificates[header.kid];
        if (!certificate || !verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), certificate,
            Buffer.from(parts[2], 'base64url'))) throw new Error('invalid token');
        return claims.sub;
    };
}

export function createTurnHandler({ env = key => Netlify.env.get(key), verifyToken = firebaseVerifier(), checkAccess } = {}) {
    const db = createFirestore({ env });
    const allowed = checkAccess || (uid => db.transaction(async tx => {
        const [record] = await tx.getAll(['accountRestrictions/' + uid]);
        return !restrictionModule.isRestricted(record);
    }));
    return async request => {
        const origin = request.headers.get('origin');
        const headers = { 'Cache-Control': 'no-store, private', 'Content-Type': 'application/json', Vary: 'Origin' };
        if (origin && ORIGINS.has(origin)) {
            headers['Access-Control-Allow-Origin'] = origin;
            headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
            headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
        }
        const reply = (status, body) => new Response(JSON.stringify(body), { status, headers });
        if (origin && !ORIGINS.has(origin)) return reply(403, { error: 'origin-denied' });
        if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
        if (request.method !== 'POST') return reply(405, { error: 'method-not-allowed' });
        const match = /^Bearer ([A-Za-z0-9_.-]+)$/.exec(request.headers.get('authorization') || '');
        if (!match) return reply(401, { error: 'auth-required' });
        let uid;
        try { uid = await verifyToken(match[1]); }
        catch (error) { return reply(error.code === 'verification-unavailable' ? 503 : 401,
            { error: error.code === 'verification-unavailable' ? 'relay-unavailable' : 'auth-required' }); }

        try { if (!await allowed(uid)) return reply(403, { error: 'account-restricted' }); }
        catch { return reply(503, { error: 'relay-unavailable' }); }
        const username = env('EXPRESSTURN_USERNAME');
        const credential = env('EXPRESSTURN_PASSWORD');
        if (!username || !credential) return reply(503, { error: 'relay-unavailable' });
        // Free plan only. Do not accept client-supplied servers or paid endpoints.
        return reply(200, {
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: ['turn:free.expressturn.com:3478?transport=udp', 'turn:free.expressturn.com:3478?transport=tcp'], username, credential }
            ],
            cacheSeconds: 300
        });
    };
}

export default createTurnHandler();
export const config = {
    path: '/.netlify/functions/turn-credentials',
    rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 20 }
};
