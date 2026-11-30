const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const startup = html.slice(html.indexOf('let isAppStarted = false;'), html.indexOf('// ── Resource Loading'));
const handlers = html.slice(html.indexOf('function showPrivacyNotice('), html.indexOf('// ── Title Achievement Checks'));

function makePage(agreedVersion) {
    const stored = new Map(agreedVersion ? [['neoncard_privacy_version', agreedVersion]] : []);
    const classes = () => {
        const values = new Set();
        return { add: name => values.add(name), remove: name => values.delete(name), contains: name => values.has(name) };
    };
    const nodes = {};
    for (const id of ['resourcePreloader', 'privacyModal', 'privacyIssueLabel', 'privacyDialogTitle', 'privacyReadStatus', 'privacyAgreeBtn']) {
        nodes[id] = { classList: classes(), style: {}, textContent: '', disabled: false };
    }
    const scroll = { scrollHeight: 1800, scrollTop: 0, clientHeight: 500 };
    const frame = {
        src: '',
        getAttribute: name => name === 'src' && frame.src ? frame.src : null,
        dataset: { src: 'privacy.html?embed=1' },
        contentDocument: { querySelector: selector => selector === 'h1' ? {} : null, scrollingElement: scroll },
        contentWindow: { location: { pathname: '/privacy.html' }, addEventListener() {} }
    };
    nodes.privacyPolicyFrame = frame;
    let authStarts = 0;
    const context = vm.createContext({
        document: { getElementById: id => nodes[id] },
        localStorage: { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value) },
        location: { href: 'http://localhost/index.html' },
        setTimeout() {},
        clearTimeout() {},
        window: {},
        AuthManager: { init() { authStarts++; }, onAuthChanged() {} },
        showScreen() {}
    });
    vm.runInContext(`${startup}\n${handlers}`, context);
    return { context, nodes, scroll, stored, get authStarts() { return authStarts; } };
}

test('old and first-time consent block the game until the full policy reaches its end', async () => {
    for (const previous of ['2026-05-01', '2026-11-23', null]) {
        const page = makePage(previous);
        await vm.runInContext('startAppAfterLoading()', page.context);
        assert.equal(page.authStarts, 0);
        assert.equal(page.nodes.privacyModal.classList.contains('active'), true);
        assert.equal(page.nodes.privacyAgreeBtn.disabled, true);
        assert.equal(page.nodes.privacyPolicyFrame.src, 'privacy.html?embed=1');
        assert.match(page.nodes.privacyDialogTitle.textContent, previous ? /更新/ : /歡迎/);

        vm.runInContext('handlePrivacyFrameLoad(); handlePrivacyAgree()', page.context);
        assert.equal(page.authStarts, 0);
        assert.equal(page.stored.get('neoncard_privacy_version'), previous || undefined);

        page.scroll.scrollTop = 1300;
        vm.runInContext('handlePrivacyScroll(); handlePrivacyAgree()', page.context);
        assert.equal(page.nodes.privacyAgreeBtn.disabled, false);
        assert.equal(page.stored.get('neoncard_privacy_version'), '2026-11-23-r2');
        assert.equal(page.authStarts, 1);
    }
});

test('current policy consent enters without showing the notice again', async () => {
    const page = makePage('2026-11-23-r2');
    await vm.runInContext('startAppAfterLoading()', page.context);
    assert.equal(page.authStarts, 1);
    assert.equal(page.nodes.privacyModal.classList.contains('active'), false);
});
