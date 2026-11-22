const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const kinds = [
    'basketball','photocopy','heroShop','heroShoes','demonPeck','probabilityPassive',
    'probabilityZero','ordinary','soccerKick','momentSleepWake','momentReplace','machine',
    'v10ZhouPassive','v10ZhouCall','v10Royal','v10Snipe','v10ChefCook','v10ChefServe',
    'v10FistPassive','v10SunStorm','v10Steal','v10LiDrink','v10LiPoem',
    'v10OppenEnergy','v10OppenDeath','v10Eggplant','jet','jetGuard','v10TeaDraw','v10LiReturn'
];
function load() {
    const scenes = Object.fromEntries(kinds.filter(kind => !kind.startsWith('v10') && !kind.startsWith('moment')).map(kind => [kind, { markup() { return '<div>old</div>'; } }]));
    const context = vm.createContext({ window: { SignatureMotion: { scenes, combat() {}, preview() {} } }, console });
    for (const version of [10,11,12,13]) vm.runInContext(read(`js/ui/signatureStoryboardsV${version}.js`), context);
    return context.window;
}

test('thirty requested storyboards have distinct art, five beats and live registrations', () => {
    const { SignatureMotion: motion, SignatureMotionV13: v13 } = load();
    assert.equal(kinds.length, 30);
    assert.equal(Object.keys(v13.descriptions).length, 30);
    const art = new Set();
    for (const kind of kinds) {
        assert.match(v13.descriptions[kind], /入場：.*蓄勢：.*主動作：.*揭示：.*退場：/, kind);
        const scene = motion.scenes[kind];
        assert.ok(scene.duration > scene.cues[2][0] + 1200, kind);
        const markup = scene.markup();
        assert.match(markup, new RegExp(`s13-${kind}`), kind);
        assert.match(markup, /<svg class="s13-art"/, kind);
        art.add(markup.match(/<svg class="s13-art"[^>]*>\s*<[^>]*class="([^"]+)/)?.[1]);
    }
    assert.equal(art.size, 30);
    assert.match(read('game.html'), /signatureStoryboardsV13\.js/);
    assert.match(read('scratch/signature-gallery.html'), /signature-storyboards-v13\.css/);
});

test('redesigns preserve actual outcomes and the two moment routes', () => {
    const { SignatureMotion: motion } = load();
    assert.match(motion.scenes.photocopy.markup({ name: '機器人III' }), /機器人III加入備戰區/);
    assert.match(motion.scenes.probabilityPassive.markup({ chance: 40, fatal: true }), /生存判定 40%・死亡/);
    assert.match(motion.scenes.probabilityZero.markup({ turns: 2 }), /免疫 2 回合/);
    assert.match(motion.scenes.ordinary.markup({ from: '赫特', name: '一般般' }), /赫特 → 一般般/);
    assert.match(motion.scenes.momentSleepWake.markup({ character: '魔眼' }), /魔眼 恢復行動/);
    assert.match(motion.scenes.momentReplace.markup({ changes: [{player:'甲',from:'勇者',to:'巔峰'}] }), /甲：勇者 → 巔峰/);
    assert.match(motion.scenes.v10Steal.markup({ name: '空手而回' }), /s13-fail/);
    assert.match(motion.scenes.v10LiDrink.markup({ result: '失手！自身 -150 HP' }), /s13-fail/);
    assert.match(motion.scenes.v10OppenDeath.markup({ plan: 8, result: '護盾 50・80 傷害' }), /s13-plan-high/);
    assert.match(motion.scenes.v10TeaDraw.markup({ name: '紅茶・紅茶' }), /紅茶・紅茶加入牌組/);
    assert.match(motion.scenes.jet.markup(), /kj13-plane/);
    assert.match(motion.scenes.jetGuard.markup(), /lj13-plane/);
    assert.match(read('js/ui/animations.js'), /SignatureMotion\.preview\('momentSleepWake', details\)/);
    assert.match(read('js/ui/animations.js'), /SignatureMotion\.preview\('momentReplace', details\)/);
});
