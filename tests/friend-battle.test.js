const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'game.html'), 'utf8');
const draftSource = html.slice(html.indexOf('function showFriendDraftWaiting()'), html.indexOf('async function initGame()'));
assert.ok(draftSource.startsWith('function showFriendDraftWaiting()'));

function makeClient(mode, isHost, cards) {
    const byId = Object.fromEntries(cards.map(card => [card.id, card]));
    const elements = new Map();
    const element = () => ({
        classList: { add() {}, remove() {}, toggle() {} }, textContent: '', disabled: false,
        children: [], replaceChildren() { this.children = []; }, appendChild(child) { this.children.push(child); }
    });
    const document = {
        getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
        createElement: element
    };
    const sent = [];
    const decks = {};
    const timers = new Map();
    const timerDelays = [];
    let nextTimerId = 0;
    const context = vm.createContext({
        document, window: {}, localStorage: { getItem: () => mode },
        NetManager: { isHost, sendAction(packet) { sent.push(packet); } },
        GameState: { player1: {}, player2: {}, setDeckForPlayer(key, names) { decks[key] = [...names]; } },
        getDrawableCharacters: () => cards, CHARACTER_BY_ID: byId,
        getRarityClass: () => '', renderCardInfo: () => '',
        startDrawPhase: async () => {},
        setTimeout(callback, delay) { const id = ++nextTimerId; timers.set(id, callback); timerDelays.push(delay); return id; },
        clearTimeout(id) { timers.delete(id); },
        setInterval() { return ++nextTimerId; }, clearInterval() {}
    });
    vm.runInContext(`let friendDraft = null; let friendDraftTimeout = null; let friendDraftCountdownInterval = null;
        const FRIEND_DRAFT_CHOICE_MS = 30000; let selectionPhase = '';
        const friendModeNames = { draft: '三選一', super_draft: '超級選卡' }; ${draftSource}`, context);
    return { context, sent, decks, timers, timerDelays, elements };
}

function setup(mode) {
    const cards = Array.from({ length: 120 }, (_, i) => ({
        id: i + 1, name: `角色${i + 1}`, rarity: ['COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC'][i % 5]
    }));
    const host = makeClient(mode, true, cards);
    const guest = makeClient(mode, false, cards);
    guest.context.showFriendDraftWaiting();
    host.context.startFriendDraft();
    const packet = host.sent.shift();
    assert.equal(packet.type, 'draft_offers');
    guest.context.receiveFriendDraftOffers(packet);
    return { cards, host, guest, packet };
}

function pickAll(client, count, timedOut = false) {
    for (let round = 0; round < count; round++) {
        if (timedOut) {
            const callback = client.timers.values().next().value;
            assert.ok(callback);
            callback();
        } else client.context.chooseFriendDraftCard(0, round);
    }
}

function reveal(host, guest) {
    const ready = guest.sent.shift();
    assert.equal(ready.type, 'draft_ready');
    vm.runInContext('friendDraft.ready.player2 = true; tryRevealFriendDraft()', host.context);
    const request = host.sent.shift();
    assert.equal(request.type, 'draft_reveal_request');
    guest.context.sendFriendDraftReveal();
    host.context.finishHostFriendDraft(guest.sent.shift().picks);
    const final = host.sent.shift();
    assert.equal(final.type, 'draft_final');
    guest.context.receiveFriendDraftFinal(final);
    return final;
}

test('三選一雙方各自選七次，選完前不傳選擇與對方候選牌', () => {
    const { host, guest, packet } = setup('draft');
    const hostOffers = vm.runInContext('friendDraft.offers.player1', host.context);
    assert.equal(packet.offers.length, 7);
    assert.ok(packet.offers.every(offer => offer.length === 3));
    assert.equal(new Set([...hostOffers, ...packet.offers].flat()).size, 42);
    assert.equal(vm.runInContext('friendDraft.offers.player1.length', guest.context), 0);
    pickAll(host, 7);
    assert.equal(host.sent.length, 0, '房主選完後仍不公開選擇');
    pickAll(guest, 7);
    assert.deepEqual(guest.sent.map(packet => packet.type), ['draft_ready'], '來賓只告知完成，不傳選牌');
    reveal(host, guest);
    for (const client of [host, guest]) {
        assert.equal(client.decks.player1.length, 7);
        assert.equal(client.decks.player2.length, 7);
    }
    assert.deepEqual(host.decks, guest.decks);
});

test('超級選卡雙方各選四次，同稀有度另一張在揭曉後送給對手', () => {
    const { cards, host, guest, packet } = setup('super_draft');
    const byId = Object.fromEntries(cards.map(card => [card.id, card]));
    const hostOffers = vm.runInContext('friendDraft.offers.player1', host.context);
    assert.ok([...hostOffers, ...packet.offers].every(offer =>
        offer.length === 2 && byId[offer[0]].rarity === byId[offer[1]].rarity));
    pickAll(guest, 4);
    assert.deepEqual(guest.sent.map(packet => packet.type), ['draft_ready']);
    assert.equal(host.sent.length, 0);
    pickAll(host, 4);
    const final = reveal(host, guest);
    assert.equal(final.picks.length, 4);
    assert.equal(host.decks.player1.length, 8);
    assert.equal(host.decks.player2.length, 8);
    assert.deepEqual(host.decks, guest.decks);
    for (const offer of packet.offers) {
        assert.ok(host.decks.player2.includes(byId[offer[0]].name));
        assert.ok(host.decks.player1.includes(byId[offer[1]].name));
    }
});

test('雙方逾時時各自在 30 秒後自動選第一張', () => {
    const { host, guest } = setup('draft');
    pickAll(host, 7, true);
    pickAll(guest, 7, true);
    assert.ok(host.timerDelays.every(delay => delay === 30000));
    assert.ok(guest.timerDelays.every(delay => delay === 30000));
    assert.equal(host.timers.size, 0);
    assert.equal(guest.timers.size, 0);
    reveal(host, guest);
    assert.equal(host.decks.player1.length, 7);
    assert.equal(guest.decks.player2.length, 7);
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
