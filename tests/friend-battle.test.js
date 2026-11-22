const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'game.html'), 'utf8');
const draftSource = html.slice(html.indexOf('function showFriendDraftWaiting()'), html.indexOf('async function initGame()'));
assert.ok(draftSource.startsWith('function showFriendDraftWaiting()'));

function runDraft(mode, skipGuest = false) {
    const cards = Array.from({ length: 120 }, (_, i) => ({
        id: i + 1, name: `角色${i + 1}`, rarity: ['COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC'][i % 5]
    }));
    const byId = Object.fromEntries(cards.map(card => [card.id, card]));
    const elements = new Map();
    const element = () => ({
        classList: { add() {}, remove() {}, toggle() {} }, textContent: '', disabled: false,
        children: [], replaceChildren() { this.children = []; }, appendChild(child) { this.children.push(child); }
    });
    const document = {
        getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
        createElement() { return element(); },
        querySelectorAll() { return []; }
    };
    const sent = [];
    const decks = {};
    const timers = new Map();
    const timerDelays = [];
    let nextTimerId = 0;
    const context = vm.createContext({
        document, window: {}, localStorage: { getItem: () => mode },
        NetManager: { isHost: true, sendAction(packet) { sent.push(packet); } },
        GameState: {
            player1: {}, player2: {},
            setDeckForPlayer(key, names) { decks[key] = [...names]; }
        },
        getDrawableCharacters: () => cards, CHARACTER_BY_ID: byId,
        getRarityClass: () => '', renderCardInfo: () => '',
        startDrawPhase: async () => {},
        setTimeout(callback, delay) {
            const id = ++nextTimerId;
            if (delay <= 100) callback();
            else { timers.set(id, callback); timerDelays.push(delay); }
            return id;
        },
        clearTimeout(id) { timers.delete(id); },
        setInterval() { return ++nextTimerId; },
        clearInterval() {}
    });
    vm.runInContext(`let friendDraft = null; let friendDraftTimeout = null; let friendDraftCountdownInterval = null; const FRIEND_DRAFT_CHOICE_MS = 30000; let selectionPhase = ''; const friendModeNames = { draft: '三選一', super_draft: '超級選卡' }; ${draftSource}`, context);
    vm.runInContext('startFriendDraft()', context);
    while (!decks.player1) {
        const chooser = vm.runInContext('friendDraft.offer.chooser', context);
        if (skipGuest === 'all' || (skipGuest && chooser === 'player2')) {
            const callback = timers.values().next().value;
            assert.ok(callback, '房主必須保有自動選牌計時器');
            callback();
        } else {
            vm.runInContext('resolveFriendDraftPick(0)', context);
        }
    }
    return { sent, decks, byId, timerDelays, timers };
}

test('三選一輪流選七次，每人取得七張且候選牌不重複', () => {
    const { sent, decks } = runDraft('draft');
    const offers = sent.filter(packet => packet.type === 'draft_offer');
    assert.equal(offers.length, 14);
    assert.ok(offers.every(packet => packet.offer.length === 3));
    assert.equal(new Set(offers.flatMap(packet => packet.offer)).size, 42);
    assert.equal(decks.player1.length, 7);
    assert.equal(decks.player2.length, 7);
});

test('超級選卡輪流選四次，同稀有度的另一張進入對方牌組', () => {
    const { sent, decks, byId } = runDraft('super_draft');
    const offers = sent.filter(packet => packet.type === 'draft_offer');
    assert.equal(offers.length, 8);
    assert.ok(offers.every(packet => packet.offer.length === 2 &&
        byId[packet.offer[0]].rarity === byId[packet.offer[1]].rarity));
    assert.equal(decks.player1.length, 8);
    assert.equal(decks.player2.length, 8);
    for (const packet of offers) {
        const chooser = packet.chooser;
        const other = chooser === 'player1' ? 'player2' : 'player1';
        assert.ok(decks[chooser].includes(byId[packet.offer[0]].name));
        assert.ok(decks[other].includes(byId[packet.offer[1]].name));
    }
});

test('來賓不選牌時，房主在 30 秒後代選且選卡繼續到完成', () => {
    const { sent, decks, timerDelays, timers } = runDraft('super_draft', true);
    const results = sent.filter(packet => packet.type === 'draft_result');
    assert.equal(results.length, 8);
    assert.equal(results.filter(packet => packet.automatic).length, 4);
    assert.ok(results.filter(packet => packet.automatic).every(packet => packet.index === 0));
    assert.ok(timerDelays.every(delay => delay === 30000));
    assert.equal(timers.size, 0);
    assert.equal(decks.player1.length, 8);
    assert.equal(decks.player2.length, 8);
});

test('房主也不選牌時，三選一仍會在每輪逾時後完成', () => {
    const { sent, decks, timers } = runDraft('draft', 'all');
    assert.equal(sent.filter(packet => packet.type === 'draft_result' && packet.automatic).length, 14);
    assert.equal(timers.size, 0);
    assert.equal(decks.player1.length, 7);
    assert.equal(decks.player2.length, 7);
});

test('公平對決只使用雙方牌庫都有的稀有度', () => {
    const source = html.slice(html.indexOf('function setupFriendFairDistribution()'), html.indexOf('function showFriendDraftWaiting()'));
    const cards = [
        { name: '甲', rarity: 'COMMON' }, { name: '乙', rarity: 'RARE' },
        { name: '丙', rarity: 'EPIC' }, { name: '丁', rarity: 'MYTHIC' }
    ];
    const state = {
        player1: { unlockedCharacters: ['甲', '乙', '丁'] },
        player2: { unlockedCharacters: ['乙', '丙', '丁'] },
        setupRankedDistribution(count) {
            assert.equal(count, 7);
            this.rarityDistribution = ['COMMON', 'RARE', 'EPIC', 'MYTHIC', 'COMMON', 'EPIC', 'RARE'];
        }
    };
    const context = vm.createContext({ GameState: state, getDrawableCharacters: () => cards });
    vm.runInContext(`${source} setupFriendFairDistribution();`, context);
    assert.deepEqual([...state.rarityDistribution], ['RARE', 'RARE', 'RARE', 'MYTHIC', 'RARE', 'RARE', 'RARE']);
});
