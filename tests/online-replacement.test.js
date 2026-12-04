const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'game.html'), 'utf8');
const handler = html.slice(html.indexOf('async function handleRemoteAction(action)'), html.indexOf('window.showMahjongSelectionModal ='));
const syncHelpers = html.slice(html.indexOf('let battleRevision ='), html.indexOf('function waitForBattleSync(revision)'));

function client(isHost = true) {
    const timers = new Map();
    const sent = [];
    const animations = [];
    const logs = [];
    const opponentKey = isHost ? 'player2' : 'player1';
    const player = { name: '對手', battleCard: null, lastFallenName: '戰士',
        standbyCards: [{ name: '魔眼', hp: 80 }, { name: '醫生', hp: 100 }] };
    const state = { [opponentKey]: player,
        replacementOutgoing: () => ({ name: '戰士', hp: 0 }),
        addLog: message => logs.push(message) };
    const context = vm.createContext({
        window: {}, GameState: state, console,
        NetManager: { isHost, connected: true, sendAction(packet) { sent.push(packet); return true; } },
        ComicMotion: { swap(options) { return new Promise((resolve, reject) => animations.push({ options, resolve, reject })); } },
        document: { getElementById: () => ({ classList: { remove() {} } }) },
        updateUI() {}, updateBattleLog() {},
        setInterval(callback) { const id = {}; timers.set(id, callback); return id; },
        clearInterval(id) { timers.delete(id); }
    });
    vm.runInContext(`${syncHelpers}\n${handler}`, context);
    return { context, player, opponentKey, timers, sent, animations, logs,
        receive: packet => context.handleRemoteAction(packet),
        wait: () => context.window.waitForRemoteReplacement(opponentKey),
        retry: () => [...timers.values()].forEach(callback => callback()) };
}

for (const isHost of [true, false]) {
    test(`${isHost ? '房主' : '來賓'}收到動畫期間的換角重送，只播一次並只移除一張備戰牌`, async () => {
        const c = client(isHost);
        const packet = { type: 'replace_death', skillIdx: 0, revision: 1, replacementId: '1:1' };
        let resumed = false;
        const waiting = c.wait().then(() => { resumed = true; });
        const first = c.receive(packet);
        const retries = [];
        // Several 3-second retries arrive before the long storyboard finishes.
        for (let retry = 0; retry < 4; retry++) {
            c.retry();
            retries.push(c.receive({ ...packet }));
        }
        assert.equal(c.animations.length, 1);
        assert.equal(resumed, false);
        assert.equal(c.player.standbyCards.length, 2);
        c.animations[0].resolve();
        await first;
        await Promise.all(retries);
        await waiting;
        assert.equal(c.player.battleCard.name, '魔眼');
        assert.deepEqual(c.player.standbyCards.map(card => card.name), ['醫生']);
        assert.equal(c.logs.length, 1);
        assert.equal(c.timers.size, 0, '完成後停止重送');
        await c.receive(packet);
        assert.equal(c.animations.length, 1, '完成後的遲到重送也不重播');
    });
}

test('先收到的換角封包與等待期間重送共用同一次替換，下一次死亡仍能正常換角', async () => {
    const c = client();
    const packet = { type: 'replace_death', skillIdx: 0, revision: 1, replacementId: '1:1' };
    await c.receive(packet);
    await c.receive({ ...packet });
    assert.equal(c.animations.length, 0);
    const waiting = c.wait();
    const retry = c.receive({ ...packet });
    assert.equal(c.animations.length, 1);
    c.animations[0].resolve();
    await waiting;
    await retry;
    c.player.battleCard = null;
    c.player.lastFallenName = '魔眼';
    vm.runInContext('battleRevision = 1;', c.context);
    const nextWait = c.wait();
    await c.receive(packet);
    const next = c.receive({ ...packet, revision: 2, replacementId: '2:2' });
    assert.equal(c.animations.length, 2);
    c.animations[1].resolve();
    await next;
    await nextWait;
    assert.equal(c.player.battleCard.name, '醫生');
    assert.equal(c.player.standbyCards.length, 0);
});

test('無效選擇及播放失敗不消耗備戰牌，之後的重送仍能完成換角', async () => {
    const c = client();
    const waiting = c.wait();
    const packet = { type: 'replace_death', skillIdx: 0, revision: 1, replacementId: '1:1' };
    await c.receive({ ...packet, skillIdx: 99 });
    assert.equal(c.animations.length, 0);
    const failed = c.receive(packet);
    c.animations[0].reject(new Error('播放失敗'));
    await assert.rejects(failed, /播放失敗/);
    assert.equal(c.player.standbyCards.length, 2);
    assert.equal(c.player.battleCard, null);
    const retried = c.receive(packet);
    assert.equal(c.animations.length, 2);
    c.animations[1].resolve();
    await retried;
    await waiting;
    assert.equal(c.player.battleCard.name, '魔眼');
    assert.equal(c.logs.length, 1);
});
