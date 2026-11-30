const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('game.html');
const surrender = html.slice(html.indexOf('function surrenderBattle()'), html.indexOf('let isProcessing = false;', html.indexOf('function surrenderBattle()')));

test('single-player surrender cancels AI thinking and settles once as a defeat', async () => {
    const timers = [];
    const victories = [];
    let actions = 0;
    let stopped = 0;
    const context = vm.createContext({
        window: { GameRandom: () => .5 },
        document: { getElementById: () => ({ classList: { add() {}, remove() {} } }) },
        setTimeout: callback => timers.push(callback),
        stopTurnTimer: () => stopped++,
        confirm: () => true, getLocalPlayerKey: () => 'player1',
        updateUI() {}, updateBattleLog() {}, doAction: () => actions++,
        Animations: { victory: name => victories.push(name) },
        NetManager: { sendSurrender() { throw Error('offline must not send'); } }
    });
    vm.runInContext(read('js/core/gameState.js') + '\nglobalThis.state = GameState;', context);
    const state = context.state;
    Object.assign(state, { mode: 'classic', type: 'pve', phase: 'battle', currentPlayer: 2, winner: null,
        player1: { name: '玩家' }, player2: { name: '電腦', battleCard: { skills: [] } } });
    const ai = html.slice(html.indexOf('async function playAITurn()'), html.indexOf('// --------------------', html.indexOf('async function playAITurn()')));
    vm.runInContext(`let isProcessing = false; ${surrender} ${ai}`, context);
    await vm.runInContext('playAITurn()', context);
    assert.equal(timers.length, 1);
    vm.runInContext('surrenderBattle(); surrenderBattle();', context);
    assert.equal(state.winner, 2);
    assert.equal(state.phase, 'game_over');
    assert.deepEqual(victories, ['電腦']);
    assert.equal(stopped, 1);
    await timers[0]();
    assert.equal(actions, 0);
    assert.equal(state.currentPlayer, 2);
});

test('cancelled or mid-action surrender leaves the battle active', () => {
    let confirmations = 0;
    const state = { phase: 'battle', winner: null, handleSurrender() { throw Error('must not surrender'); } };
    const context = vm.createContext({ GameState: state, confirm: () => { confirmations++; return false; } });
    vm.runInContext(`let isProcessing = false; ${surrender} surrenderBattle(); isProcessing = true; surrenderBattle();`, context);
    assert.equal(confirmations, 1);
    assert.equal(state.phase, 'battle');
});
