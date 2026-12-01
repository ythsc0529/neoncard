const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.resolve(__dirname, '../sw.js'), 'utf8');
function fixture({ cached, fail = false } = {}) {
    const handlers = {};
    vm.runInNewContext(source, {
        URL, Response, console,
        self: { location: { origin: 'https://uptocard.netlify.app' }, addEventListener: (name, handler) => { handlers[name] = handler; } },
        caches: { match: async () => cached },
        fetch: async () => { if (fail) throw new Error('offline'); return new Response('network'); }
    });
    return (pathname, destination = 'script', method = 'GET') => {
        let response;
        handlers.fetch({ request: { url: 'https://uptocard.netlify.app' + pathname, destination, method }, respondWith: value => { response = value; } });
        return response;
    };
}
test('the game worker never intercepts launcher auth assets or verified game downloads, including versioned scripts', () => {
    const fetch = fixture({ cached: new Response('stale-login-script') });
    for (const url of ['/desktop-login', '/desktop-login.html', '/desktop-login.js?v=20261201-compat2', '/launcher-auth.js?v=20261201-compat2', '/desktop-releases/catalog.json', '/desktop-releases/neoncard/2.8.13/index.html']) {
        assert.equal(fetch(url), undefined, url);
    }
    assert.equal(fetch('/api/example', '', 'POST'), undefined);
});
test('uncached offline navigation and other requests always resolve to a Response', async () => {
    const fetch = fixture({ fail: true });
    for (const [url, destination] of [['/game.html', 'document'], ['/api/status', '']]) {
        const response = await fetch(url, destination);
        assert(response instanceof Response);
        assert.equal(response.type, 'error');
    }
});
test('offline navigation preserves an existing game response', async () => {
    const cached = new Response('saved game shell');
    const response = await fixture({ cached, fail: true })('/game.html', 'document');
    assert.equal(await response.text(), 'saved game shell');
});
