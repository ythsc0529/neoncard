const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const kinds = [
    'basketball','heroShop','heroShoes','demonPeck','probabilityPassive',
    'ordinary','soccerKick','momentSleepWake','momentReplace',
    'v10ZhouPassive','v10ZhouCall','v10Royal','v10Snipe','v10ChefCook',
    'v10ChefServe','v10IceLast','v10FistPassive','v10GalileoFar',
    'v10SunStorm','v10SunFlare','v10Steal','v10LiDrink','v10LiPoem',
    'v10OppenDeath','v10Eggplant','v10LiReturn',
    'machine','v10PhoenixFlame','v10TeaDraw'
];
function load() {
    const scenes = Object.fromEntries(kinds.map(kind => [kind, { markup: () => '<div>old</div>' }]));
    const context = vm.createContext({ window: { SignatureMotion: { scenes, combat() {}, preview() {} } }, console });
    vm.runInContext(read('js/ui/signatureStoryboardsV10.js'), context);
    vm.runInContext(read('js/ui/signatureStoryboardsV14.js'), context);
    return context.window;
}

test('all 29 review items own live comic art and five named beats', () => {
    const { SignatureMotion: motion, SignatureMotionV14: review } = load();
    assert.equal(kinds.length, 29);
    assert.deepEqual([...review.kinds].sort(), [...kinds].sort());
    const unique = new Set();
    for (const kind of kinds) {
        assert.match(review.descriptions[kind], /入場：.*蓄勢：.*主動作：.*揭示：.*退場：/, kind);
        const scene = motion.scenes[kind];
        assert.ok(scene.duration - scene.cues[2][0] >= 1800, kind);
        const markup = scene.markup();
        assert.match(markup, new RegExp(`s14-${kind}`), kind);
        assert.match(markup, /s14-entry|s14-prep|s14-action|s14-proof/, kind);
        unique.add(markup.match(/<svg class="s14-art"[^>]*>([\s\S]*?)<\/svg>/)?.[1]);
    }
    assert.equal(unique.size, kinds.length);
    assert.match(read('game.html'), /signatureStoryboardsV14\.js/);
    assert.match(read('scratch/signature-gallery.html'), /signature-storyboards-v14\.css/);
});

test('live data overrides gallery examples for branching results', () => {
    const { SignatureMotion: motion } = load();
    assert.match(motion.scenes.probabilityPassive.markup({chance:43,fatal:true}), /43% 判定・死亡/);
    assert.match(motion.scenes.momentSleepWake.markup({character:'赫特'}), /赫特甦醒/);
    assert.match(motion.scenes.momentReplace.markup({changes:[{player:'甲',from:'勇者',to:'巔峰'}]}), /甲：勇者→巔峰/);
    assert.match(motion.scenes.v10Steal.markup({name:'空手而回'}), /s14-failed/);
    assert.match(motion.scenes.v10LiDrink.markup({result:'失手！自身 -150 HP'}), /s14-failed/);
    assert.match(motion.scenes.v10OppenDeath.markup({plan:8,result:'護盾 50・80 傷害'}), /護盾 50・80 傷害/);
    assert.match(motion.scenes.v10TeaDraw.markup({name:'紅茶・紅茶'}), /紅茶・紅茶加入牌組/);
});
