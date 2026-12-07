const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function setup() {
    const events = [], draws = [];
    const animations = { comicAction: async () => {}, drawCards: async cards => { draws.push(cards); },
        victory: async () => {}, probabilityRoll: () => { throw Error('翻車應只使用戰鬥判定'); } };
    const c = vm.createContext({ window: { Animations: animations, SignatureMotion: {
        scenes: { dirtCrash: {} }, event: async (kind, data) => { events.push({ kind, data }); }
    }, isDisguisedBot: () => false }, Animations: animations, console: { log() {}, warn() {}, error: console.error }, setTimeout, clearTimeout,
        document: { querySelectorAll: () => [], getElementById: () => ({ classList: { add() {}, remove() {} } }) } });
    for (const file of ['js/core/rng.js', ...Array.from({ length: 6 }, (_, i) => `js/data/characters_part${i + 1}.js`),
        'js/data/characters.js', 'js/data/story.js', 'js/core/gameState.js', 'js/core/battleSystem.js']) {
        vm.runInContext(read(file), c);
    }
    const state = vm.runInContext('GameState', c), battle = vm.runInContext('BattleSystem', c);
    const card = name => vm.runInContext(`createCharacterInstance(getCharacterByName(${JSON.stringify(name)}))`, c);
    state.init(); state.firstPlayer = 1; state.turnCount = 1; state.phase = 'battle';
    const use = async (actor, index) => {
        state.player1.battleCard = actor;
        state.player2.battleCard ||= card('戰士');
        return battle.useSkill(actor, state.player2.battleCard, index);
    };
    return { c, state, battle, card, use, events, draws, animations };
}

test('綠褲子只計入成功施放的激素針，第四次將攻擊設為100且不重複覆寫', async () => {
    const h = setup(), green = h.card('綠褲子');
    await h.use(green, 0);
    assert.equal(green.resources.skill_counts['激素針'], 0);
    green.statusEffects.push({ type: 'silence' });
    assert.equal(await h.use(green, 1), false);
    assert.equal(green.resources.skill_counts['激素針'], 0);
    green.statusEffects = [];
    for (let count = 1; count <= 4; count++) {
        green.cooldowns[1] = 0;
        await h.use(green, 1);
        assert.equal(green.resources.skill_counts['激素針'], count);
        assert.equal(green.atk, count === 4 ? 100 : 30);
        assert.equal(await h.use(green, 1), false, '冷卻中的技能不應計數');
        assert.equal(green.resources.skill_counts['激素針'], count);
    }
    green.atk = 120;
    green.cooldowns[1] = 0;
    await h.use(green, 1);
    assert.equal(green.atk, 120, '門檻達成後不把後續增益重設');
    assert.equal(green.resources.skill_counts['激素針'], 5);
});

test('開發者在第3、6回合各抽三張到自己的備戰區，並等待揭牌完成', async () => {
    for (const owner of ['player1', 'player2']) {
        const h = setup(), dev = h.card('開發者');
        h.state[owner].battleCard = dev;
        h.state[owner].unlockedCharacters = ['戰士'];
        h.state.currentPlayer = owner === 'player1' ? 1 : 2;
        for (let turn = 1; turn <= 6; turn++) {
            h.state.turnCount = turn;
            await h.state.processStartOfTurn();
            assert.equal(h.state[owner].standbyCards.length, Math.floor(turn / 3) * 3);
        }
        assert.equal(h.draws.length, 2);
        assert.ok(h.draws.flat().every(card => card.name === '戰士'));
        assert.equal(h.state[owner === 'player1' ? 'player2' : 'player1'].standbyCards.length, 0);
        let release, completed = false;
        h.animations.drawCards = () => new Promise(resolve => { release = resolve; });
        h.state.turnCount = 9;
        const pending = h.state.processStartOfTurn().then(() => { completed = true; });
        await new Promise(setImmediate);
        assert.equal(completed, false);
        release(); await pending;
        assert.equal(completed, true);
        assert.equal(h.state[owner].standbyCards.length, 9);
    }
});

test('第七話第一戰的魔眼陣亡後可結束戰鬥，其他戰鬥與原卡燃盡保留', async () => {
    const h = setup();
    const chapter = vm.runInContext("STORY_CHAPTERS.find(c => c.id === 'main_7')", h.c);
    const firstBattle = chapter.nodes.findIndex(node => node.type === 'battle');
    h.state.initStoryMode('main_7', firstBattle);
    const eye = h.state.player2.allCards[0];
    assert.equal(eye.hp, 300); assert.equal(eye.maxHp, 300); assert.equal(eye.passive, null);
    h.state.setBattleCard('player1', 0); h.state.setBattleCard('player2', 0);
    eye.hp = 0;
    assert.equal(await h.state.handleDeath('player2'), true);
    assert.equal(h.state.player2.standbyCards.length, 0);
    assert.equal(h.state.checkWin(), true); assert.equal(h.state.winner, 1);
    assert.equal(h.draws.length, 0);
    const sixth = vm.runInContext("STORY_CHAPTERS.find(c => c.id === 'main_6')", h.c);
    h.state.initStoryMode('main_6', sixth.nodes.findIndex(node => node.type === 'battle'));
    assert.equal(h.state.player2.allCards.find(card => card.name === '魔眼').passive.name, '燃盡');
    const normalEye = h.card('魔眼');
    h.state.player2.battleCard = normalEye;
    h.state.player2.unlockedCharacters = ['戰士'];
    normalEye.hp = 0;
    await h.state.handleDeath('player2');
    assert.equal(h.state.player2.standbyCards.length, 1);
    assert.equal(h.draws.length, 1);
});

test('雙端攻擊從操作者的亂數起點重播翻車，撤退封包也攜帶起點', async () => {
    const html = read('game.html');
    const anchor = html.slice(html.indexOf('function applyRemoteTurnAnchor('), html.indexOf('function startTurnTimer('));
    const actionCode = html.slice(html.indexOf('async function doAction('), html.indexOf('// --- NPC AI Logic ---'));
    const retreatHandler = html.slice(html.indexOf("} else if (action.type === 'retreat')"), html.indexOf("} else if (action.type === 'sync_mahjong_choice')"));
    assert.match(retreatHandler, /applyRemoteTurnAnchor\(action\)/);
    const retreatSend = html.slice(html.indexOf('sentOnlineRetreat = NetManager.sendAction('));
    assert.match(retreatSend.slice(0, 550), /rngSeed: window.GameRNG\?\.seed/);
    for (const actorNumber of [1, 2]) for (const seed of [0, 12345]) {
        const actor = setup(), observer = setup(), packets = [];
        for (const h of [actor, observer]) {
            h.state.mode = 'online'; h.state.currentPlayer = actorNumber;
            h.state[`player${actorNumber}`].battleCard = h.card('戰士');
            h.state[`player${3 - actorNumber}`].battleCard = h.card('越野摩托車');
            h.battle.normalAttack = async () => {};
            Object.assign(h.c, { getLocalPlayerNumber: () => actorNumber,
                updateUI() {}, updateBattleLog() {}, sendResolvedBattleState() {},
                NetManager: { sendAction(packet) { packets.push(packet); return true; } } });
            vm.runInContext(`let isProcessing = false, awaitingBattleSyncRevision = null, battleRevision = 0, awaitingAuthoritativeVictory = false; ${anchor}\n${actionCode}`, h.c);
        }
        actor.c.window.GameRNG.seed = seed;
        observer.c.window.GameRNG.seed = seed === 0 ? 12345 : 0;
        await vm.runInContext("doAction('attack')", actor.c);
        assert.equal(packets[0].rngSeed, seed);
        observer.c.packet = packets[0];
        await vm.runInContext("applyRemoteTurnAnchor(packet); doAction(packet.actionType, packet.skillIdx, true)", observer.c);
        assert.equal(actor.events.length, 1); assert.equal(observer.events.length, 1);
        const fatal = seed === 0;
        assert.equal(actor.events[0].data.fatal, fatal);
        assert.equal(observer.events[0].data.fatal, fatal);
        assert.equal(actor.state[`player${3 - actorNumber}`].battleCard === null, fatal);
        assert.equal(observer.state[`player${3 - actorNumber}`].battleCard === null, fatal);
        assert.equal(observer.c.window.GameRNG.seed, actor.c.window.GameRNG.seed);
        const before = observer.c.window.GameRNG.seed;
        observer.c.invalid = { rngSeed: -1 };
        vm.runInContext('GameState.phase = "battle"; applyRemoteTurnAnchor(invalid)', observer.c);
        assert.equal(observer.c.window.GameRNG.seed, before);
    }
});

test('翻車在缺少動畫時仍只判定一次，15%邊界與動畫結果相符', async () => {
    for (const withScene of [true, false]) for (const [roll, fatal] of [[0, true], [.14999, true], [.15, false], [.99, false]]) {
        const h = setup(), dirt = h.card('越野摩托車');
        let rolls = 0;
        h.c.window.GameRandom = () => { rolls++; return roll; };
        if (!withScene) h.c.window.SignatureMotion = undefined;
        await h.state.processPassive(dirt, 'on_turn_start');
        assert.equal(rolls, 1); assert.equal(dirt.hp === 0, fatal);
        if (withScene) assert.equal(h.events[0].data.fatal, fatal);
    }
});
