const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeAnimations() {
    const timers = [];
    let html = '';
    let stage;
    let now = 0;
    const classes = new Set(['hidden']);
    const makeNode = () => {
        const added = new Set();
        return { added, innerHTML: '', textContent: '', classList: { add: value => added.add(value), remove: value => added.delete(value) }, querySelector: () => makeNode() };
    };
    const container = {
        classList: { add: value => classes.add(value), remove: value => classes.delete(value) },
        get innerHTML() { return html; },
        set innerHTML(value) {
            html = value;
            if (value) {
                stage = makeNode();
                stage.isConnected = true;
                stage.nodes = new Map();
                stage.querySelector = selector => {
                    if (!stage.nodes.has(selector)) stage.nodes.set(selector, makeNode());
                    return stage.nodes.get(selector);
                };
                stage.querySelectorAll = () => [stage.querySelector('.coin-front-mark'), stage.querySelector('.coin-back-mark')];
            }
            else if (stage) stage.isConnected = false;
        },
        querySelector: () => stage
    };
    const document = { addEventListener() {}, getElementById: () => container };
    const context = {
        document, window: { GameRandom: () => .25 },
        GameState: { player1: { name: '甲' }, player2: { name: '乙' } },
        getRarityClass: () => 'rarity-common', getRarityName: () => '普通',
        setTimeout: (callback, delay) => timers.push({ callback, delay: now + delay })
    };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/ui/animations.js'), 'utf8') + '\nglobalThis.subject = Animations;', context);
    const animations = context.subject;
    animations.container = container;
    function runUntil(time) {
        while (timers.some(timer => timer.delay <= time)) {
            timers.sort((a, b) => a.delay - b.delay);
            const timer = timers.shift();
            now = timer.delay;
            timer.callback();
        }
        now = time;
    }
    function flush() { runUntil(Infinity); }
    return { context, animations, container, classes, timers, runUntil, flush, get stage() { return stage; } };
}

test('draw reveals every character and closes without a click', async () => {
    const harness = makeAnimations();
    const { animations, container, classes, runUntil, flush } = harness;
    const finished = animations.drawCards([{ name: '戰士', rarity: 'COMMON', hp: 100, atk: 20 }, { name: '醫生', rarity: 'COMMON', hp: 90, atk: 5 }]);
    assert.match(container.innerHTML, /戰士/);
    assert.match(container.innerHTML, /醫生/);
    assert.equal(container.onclick, undefined);
    runUntil(949);
    assert.equal(harness.stage.added.has('is-opening'), true);
    assert.equal(harness.stage.querySelector('.manga-draw-focus').innerHTML, '');
    runUntil(950);
    assert.match(harness.stage.querySelector('.manga-draw-focus').innerHTML, /戰士/);
    runUntil(1800);
    assert.match(harness.stage.querySelector('.manga-draw-focus').innerHTML, /醫生/);
    runUntil(2600);
    assert.equal(harness.stage.added.has('is-revealed'), true);
    flush();
    await finished;
    assert.equal(classes.has('hidden'), true);
    assert.equal(container.innerHTML, '');
});

test('coin result is fixed before the panel closes', async () => {
    const harness = makeAnimations();
    const { animations, container, timers, runUntil, flush } = harness;
    const finished = animations.coinFlip(2);
    assert.match(container.innerHTML, /乙/);
    assert.match(container.innerHTML, /先手出擊/);
    assert.match(container.innerHTML, /manga-coin-front manga-coin-mark">\?/);
    assert.equal(timers.at(-1).delay, 4300);
    runUntil(350);
    assert.equal(harness.stage.added.has('is-tossing'), true);
    runUntil(2550);
    assert.equal(harness.stage.added.has('is-revealed'), true);
    flush();
    assert.equal(await finished, 2);
});

test('replacement panel identifies both cards that changed', async () => {
    const harness = makeAnimations();
    const { animations, container, runUntil, flush } = harness;
    const finished = animations.characterMoment('replace', {
        changes: [
            { player: '甲', from: '戰士', to: '平凡' },
            { player: '乙', from: '醫生', to: '平凡' }
        ]
    });
    assert.match(container.innerHTML, /戰士/);
    assert.match(container.innerHTML, /醫生/);
    assert.match(container.innerHTML, /平凡/);
    assert.match(container.innerHTML, /v3-fate-row/);
    runUntil(1050);
    assert.equal(harness.stage.added.has('is-shuffling'), true);
    runUntil(2100);
    assert.equal(harness.stage.added.has('is-revealed'), true);
    flush();
    await finished;
    assert.equal(container.innerHTML, '');
});

test('賦能哥 uses the live animation system and one gameplay roll for death and survival', async () => {
    const { context, animations } = makeAnimations();
    assert.equal(context.window.Animations, animations);
    const outcomes = [];
    context.window.SignatureMotion = { empowerment: async fatal => outcomes.push(fatal) };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/core/gameState.js'), 'utf8') + '\nglobalThis.state = GameState;', context);
    context.state.addLog = () => {};
    for (const [roll, expectedHp, fatal] of [[.1, 0, true], [.2, 30, false], [.9, 30, false]]) {
        let rolls = 0;
        context.window.GameRandom = () => { rolls++; return roll; };
        const card = { name: '賦能哥', hp: 30, passive: { name: '天才少年', effect: { trigger: 'on_turn_start', action: 'self_kill_chance', chance: 20 } } };
        await context.state.processPassive(card, 'on_turn_start');
        assert.equal(card.hp, expectedHp);
        assert.equal(outcomes.at(-1), fatal);
        assert.equal(rolls, 1);
    }
});

test('resolved summons reveal the real card once without the default draw overlay', async () => {
    const { context, animations, container, timers } = makeAnimations();
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/ui/signatureMotion.js'), 'utf8'), context);
    const motion = context.window.SignatureMotion;
    const events = [];
    motion.event = async (kind, data) => events.push({ kind, data });
    for (const kind of ['robotParts', 'motorcycle', 'ball', 'tea', 'basketball', 'alfred', 'machineNest', 'photocopy', 'v10ZhouDraw', 'v10TeaDraw', 'injuryChain']) motion.scenes[kind] = {};
    context.VEHICLES = ['高鐵'];
    for (const [name, tags, kind] of [
        ['火星', ['planet'], 'planet'], ['高鐵', [], 'vehicle'], ['紅中', ['mahjong'], 'mahjong'],
        ['機器人II', ['robot_part'], 'robotParts'], ['水上摩托車', [], 'motorcycle'], ['足球', [], 'ball'], ['烏龍茶', [], 'tea']
    ]) {
        const before = events.length;
        await animations.drawCards([{ name, tags }]);
        assert.equal(events.length, before + 1);
        assert.equal(events.at(-1).kind, kind);
        assert.equal(events.at(-1).data.name, name);
    }
    for (const [source, skill, name, kind] of [
        ['周瑜', '妙計', '魔眼', 'v10ZhouDraw'], ['堯冥', '打籃球', '籃球', 'basketball'],
        ['阿福', '呼叫增援', '扁佛狹', 'alfred'], ['機器母巢', '生產', '機器人III', 'machineNest'], ['影印機', '複印', '火星', 'photocopy']
    ]) {
        await animations.drawCards([{ name }], { source: { name: source }, skill: { name: skill } });
        assert.equal(events.at(-1).kind, kind);
        assert.equal(events.at(-1).data.name, name);
    }
    await animations.drawCards([{ name: '紅茶' }, { name: '烏龍茶' }, { name: '水果茶' }], { source: { name: '大吉' }, skill: { name: '大吉領紅茶' } });
    assert.equal(events.at(-1).data.name, '紅茶・烏龍茶・水果茶');
    await animations.drawCards([{ name: '殘骸' }], { scene: 'injuryChain', data: { from: '巔峰' } });
    assert.equal(events.at(-1).kind, 'injuryChain');
    assert.equal(events.at(-1).data.from, '巔峰');
    assert.equal(container.innerHTML, '');
    assert.equal(timers.length, 0);
});

test('missing signature scenes keep the default result reveal', async () => {
    const { animations, context, container, flush } = makeAnimations();
    context.window.SignatureMotion = { scenes: {}, event() { throw Error('missing scene must not play'); } };
    const pending = animations.drawCards([{ name: '火星', tags: ['planet'], hp: 50, atk: 10 }]);
    assert.match(container.innerHTML, /火星/);
    flush();
    await pending;
});

test('skill resolution passes actual draws to a single signature, including partial tea draws', async () => {
    const { context, animations, container } = makeAnimations();
    const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    for (const file of ['js/ui/signatureMotion.js', 'js/ui/characterSignatureMotion.js', 'js/ui/signatureStoryboardsV10.js']) vm.runInNewContext(read(file), context);
    vm.runInNewContext(read('js/core/battleSystem.js') + '\nglobalThis.battle = BattleSystem;', context);
    const state = { currentPlayer: 1, player1: { standbyCards: [] }, player2: { standbyCards: [] }, addLog() {},
        addToStandby(key, card) { this[key].standbyCards.push(card); } };
    context.GameState = state;
    context.createCharacterInstance = card => ({ ...card });
    context.drawRandomCharacter = () => ({ name: '魔眼' });
    context.getCharacterByName = name => ({ name });
    const events = [];
    const motion = context.window.SignatureMotion;
    motion.event = async (kind, data) => events.push({ kind, data });
    motion.preview = () => { throw Error('summon must wait for resolved cards'); };
    for (const [name, skillName, effect, kind, result] of [
        ['周瑜', '妙計', { type: 'draw', count: 1 }, 'v10ZhouDraw', '魔眼'],
        ['周瑜', '呼喚', { type: 'summon', target: '黃蓋' }, 'v10ZhouCall', '黃蓋'],
        ['阿福', '呼叫增援', { type: 'summon', target: '扁佛狹' }, 'alfred', '扁佛狹'],
        ['奧本海默', '質能守恆', { type: 'summon_multiple', count: 2, target: '愛因斯坦' }, 'v10OppenEnergy', '愛因斯坦・愛因斯坦'],
        ['莫那魯道', '上吊', { type: 'suicide_summon_multiple', count: 3, target: '巴萬' }, 'v10MonaSacrifice', '巴萬・巴萬・巴萬']
    ]) {
        const attacker = { name, hp: 100 };
        const skill = { name: skillName, effect };
        const before = events.length;
        await motion.combat({ attacker, skill });
        await context.battle.executeSkillEffect(attacker, {}, skill);
        assert.equal(events.length, before + 1);
        assert.equal(events.at(-1).kind, kind);
        assert.equal(events.at(-1).data.name, result);
    }
    let draws = 0;
    context.getRandomFromCategory = () => ++draws === 2 ? null : { name: draws === 1 ? '紅茶' : '水果茶' };
    state.player1.standbyCards = [{ name: '舊卡' }];
    await context.battle.executeSkillEffect({ name: '大吉' }, {}, { name: '大吉領紅茶', effect: { type: 'draw_category', category: 'tea', count: 3 } });
    assert.equal(events.at(-1).kind, 'v10TeaDraw');
    assert.equal(events.at(-1).data.name, '紅茶・水果茶');
    assert.equal(container.innerHTML, '');
});

test('opening reveals and recap share approved artwork and preserve ranged stats and timing', async()=>{
 const h=makeAnimations();
 h.context.window.CharacterArt={markup:card=>'<svg data-character="'+card.name+'"></svg>'};
 const cards=[{name:'戰士',rarity:'COMMON',hp:{min:80,max:120},atk:20},{name:'魔眼',rarity:'COMMON',hp:90,atk:{min:5,max:10}}];
 const done=h.animations.drawCards(cards);
 assert.match(h.container.innerHTML,/<svg data-character="戰士"/);
 assert.match(h.container.innerHTML,/<svg data-character="魔眼"/);
 h.runUntil(950);
 const focus=h.stage.querySelector('.manga-draw-focus');
 assert.match(focus.innerHTML,/<svg data-character="戰士"/);
 assert.match(focus.innerHTML,/80–120/);
 h.runUntil(1800);
 assert.match(focus.innerHTML,/<svg data-character="魔眼"/);
 assert.match(focus.innerHTML,/5–10/);
 assert.doesNotMatch(focus.innerHTML,/\[object Object\]/);
 h.flush();await done;assert.equal(h.container.innerHTML,'');
});
