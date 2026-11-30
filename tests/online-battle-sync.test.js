const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'js/core/onlineBattleSync.js'), 'utf8');
const context = vm.createContext({ window: {} });
vm.runInContext(source, context);
const sync = context.window.OnlineBattleSync;

function game() {
    return {
        turnCount: 4, currentPlayer: 2, firstPlayer: 1, phase: 'battle', winner: null,
        didSwapOrDie: { player1: false, player2: false }, battleLog: [{ message: '攻擊', type: 'damage' }],
        player1: {
            name: '甲', allCards: [{ id: 1 }], unlockedCharacters: ['戰士'], skipTurns: 0,
            battleCard: { id: 1, hp: 38, shield: 4, cooldowns: [2], statusEffects: [{ type: 'poison', turns: 1 }] },
            standbyCards: [{ id: 2, hp: 60 }]
        },
        player2: {
            name: '乙', allCards: [{ id: 3 }], unlockedCharacters: ['魔眼'], skipTurns: 1,
            battleCard: { id: 3, hp: 50, shield: 0, cooldowns: [1], statusEffects: [] }, standbyCards: []
        }
    };
}

test('動作結算後以操作者的血量、技能狀態、回合與亂數狀態修正另一端', () => {
    const actor = game();
    const observer = game();
    observer.player1.battleCard.hp = 99;
    observer.player1.battleCard.cooldowns[0] = 0;
    observer.player1.battleCard.statusEffects = [];
    observer.currentPlayer = 1;
    const originalCards = observer.player1.allCards;
    const rng = { seed: 17 };
    const snapshot = sync.capture(actor, { seed: 9527 }, 1);
    assert.equal(sync.apply(observer, rng, snapshot, 0), true);
    assert.equal(observer.player1.battleCard.hp, 38);
    assert.equal(observer.player1.battleCard.cooldowns[0], 2);
    assert.equal(observer.player1.battleCard.statusEffects[0].type, 'poison');
    assert.equal(observer.player2.skipTurns, 1);
    assert.equal(observer.currentPlayer, 2);
    assert.equal(rng.seed, 9527);
    assert.equal(observer.player1.allCards, originalCards);
});

test('重送或過期的快照不會覆蓋較新的戰鬥狀態', () => {
    const observer = game();
    const oldSnapshot = sync.capture(game(), { seed: 42 }, 2);
    observer.player1.battleCard.hp = 12;
    assert.equal(sync.apply(observer, { seed: 99 }, oldSnapshot, 2), false);
    assert.equal(observer.player1.battleCard.hp, 12);
    assert.equal(sync.apply(observer, { seed: 99 }, { ...oldSnapshot, player1: {} }, 1), false);
    assert.equal(observer.player1.battleCard.hp, 12);
});

test('開戰時的第零版快照能先校正首發與先手', () => {
    const actor = game();
    const observer = game();
    observer.firstPlayer = 2;
    observer.player2.battleCard.id = 99;
    const initial = sync.capture(actor, { seed: 123 }, 0);
    assert.equal(sync.apply(observer, { seed: 0 }, initial, -1), true);
    assert.equal(observer.firstPlayer, 1);
    assert.equal(observer.player2.battleCard.id, 3);
    assert.equal(sync.apply(observer, { seed: 0 }, initial, 0), false);
});

test('連線不可用時，傳送動作會明確回報失敗', () => {
    const networkSource = fs.readFileSync(path.join(__dirname, '..', 'js/core/networkManager.js'), 'utf8');
    const networkContext = vm.createContext({ window: {} });
    vm.runInContext(networkSource, networkContext);
    const manager = networkContext.window.NetManager;
    assert.equal(manager.sendAction({ type: 'do_action' }), false);
    const sent = [];
    manager.connected = true;
    manager.conn = { open: true, send(packet) { sent.push(packet); } };
    assert.equal(manager.sendAction({ type: 'do_action' }), true);
    assert.equal(sent[0].action.type, 'do_action');
    manager.conn.open = false;
    assert.equal(manager.sendAction({ type: 'do_action' }), false);
});

test('普攻先送出指令、完成結算再送狀態；傳送失敗時不會私自扣血', async () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'game.html'), 'utf8');
    const actionSource = html.slice(html.indexOf('async function doAction('), html.indexOf('// --- NPC AI Logic ---'));
    assert.ok(actionSource.startsWith('async function doAction('));
    async function run(sendAllowed) {
        const packets = [];
        let disconnects = 0;
        const state = {
            mode: 'online', type: 'pvp', phase: 'battle', winner: null, currentPlayer: 1, turnCount: 1,
            player1: { battleCard: { hp: 100 }, standbyCards: [] },
            player2: { battleCard: { hp: 100 }, standbyCards: [] },
            checkWin() { return false; },
            async endTurn() { this.currentPlayer = 2; }
        };
        const actionContext = vm.createContext({
            GameState: state, window: { isDisguisedBot: () => false },
            NetManager: {
                sendAction(packet) { if (!sendAllowed) return false; packets.push(packet); return true; },
                onDisconnected() { disconnects++; }
            },
            getLocalPlayerNumber: () => 1,
            BattleSystem: { async normalAttack(_attacker, defender) { defender.hp -= 20; } },
            document: { querySelectorAll: () => [] },
            updateUI() {}, updateBattleLog() {},
            sendResolvedBattleState() { packets.push({ type: 'battle_sync', hp: state.player2.battleCard.hp }); }
        });
        vm.runInContext(`let isProcessing = false; let awaitingBattleSyncRevision = null; let battleRevision = 0; ${actionSource}`, actionContext);
        await vm.runInContext("doAction('attack')", actionContext);
        return { packets, disconnects, hp: state.player2.battleCard.hp };
    }
    const successful = await run(true);
    assert.deepEqual(successful.packets.map(packet => packet.type), ['do_action', 'battle_sync']);
    assert.equal(successful.packets[1].hp, 80);
    const failed = await run(false);
    assert.equal(failed.disconnects, 1);
    assert.equal(failed.hp, 100);
    assert.equal(failed.packets.length, 0);
});
