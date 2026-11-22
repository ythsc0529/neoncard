const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
function load() {
    const calls = [];
    const motion = { scenes: {}, combat() { return Promise.resolve(); }, preview(kind, data) { calls.push({ kind, data }); return Promise.resolve(); } };
    const context = vm.createContext({ window: { SignatureMotion: motion }, console });
    for (const file of ['js/ui/signatureStoryboardsV10.js','js/ui/signatureStoryboardsV11.js']) vm.runInContext(read(file), context);
    const before = new Map(Object.entries(motion.scenes));
    vm.runInContext(read('js/ui/signatureStoryboardsV12.js'), context);
    return { motion, before, registry: context.window.SignatureMotionV10.registry, calls };
}
const reviewed = [
    'Erosion','ZhouPassive','Royal','Snipe','IceLast','PhoenixRise','PhoenixFlame','PhoenixDive',
    'FistSuper','GalileoFar','SunStorm','SunFlare','OppenEnergy','OppenDeath','BeakerBurn',
    'PhoenixAge','Orange','LiReturn','Curry','LiDrink','LiPoem','OppenPlan'
].map(name => `v10${name}`);

test('all 22 feedback scenes use new distinct artwork and preserve the other scenes', () => {
    const { motion, before, registry } = load();
    const firstShapes = new Set();
    assert.equal(reviewed.length, 22);
    for (const kind of reviewed) {
        const item = registry.find(entry => entry.kind === kind);
        const scene = motion.scenes[kind];
        assert.notEqual(scene, before.get(kind), kind);
        assert.match(item.description, /入場：.*蓄勢：.*主動作：.*揭示：.*退場：/, kind);
        assert.ok(scene.duration > scene.cues[2][0] + 1000, kind);
        const markup = scene.markup(item.data);
        assert.match(markup, new RegExp(`b12-${kind}`), kind);
        assert.match(markup, /<svg class="b12-art"/, kind);
        firstShapes.add(markup.match(/<svg class="b12-art"[^>]*>\s*<([^\s>]+)/)[1] + markup.match(/<svg class="b12-art"[^>]*>\s*<[^>]+class="([^"]+)/)?.[1]);
    }
    assert.equal(firstShapes.size, 22);
    assert.equal(motion.scenes.v10ZhouDraw, before.get('v10ZhouDraw'));
    assert.equal(motion.scenes.v10FistPassive, before.get('v10FistPassive'));
    assert.match(read('game.html'), /signatureStoryboardsV12\.js/);
    assert.match(read('scratch/signature-gallery.html'), /signature-storyboards-v12\.css/);
});

test('specific feedback survives real success, failure and plan values', async () => {
    const { motion, calls } = load();
    const beaker = motion.scenes.v10BeakerBurn.markup();
    assert.match(beaker, /bb12-beaker/);
    assert.match(beaker, /bb12-rim/);
    assert.match(beaker, /bb12-marks/);
    assert.match(motion.scenes.v10PhoenixAge.markup(), /p12-wing left/);
    assert.match(motion.scenes.v10Orange.markup({ result: '橘子落空', bonus: 'ATK +10' }), /橘子落空 ATK \+10/);
    assert.match(motion.scenes.v10LiReturn.markup(), /要是能重來/);
    assert.match(motion.scenes.v10Curry.markup({ result: '未命中・球彈框而出' }), /b12-fail/);
    assert.match(motion.scenes.v10LiDrink.markup({ result: '失手！自身 -150 HP' }), /ld12-failure/);
    assert.doesNotMatch(motion.scenes.v10LiPoem.markup(), /飛刀|blade/);
    assert.match(motion.scenes.v10OppenPlan.markup({ plan: 8 }), /op12-bomb/);
    assert.match(motion.scenes.v10OppenPlan.markup({ plan: 1 }), /b12-locked/);
    assert.match(motion.scenes.v10OppenDeath.markup({ plan: 4, result: '回復 30 HP・60 傷害' }), /b12-gate-mid/);
    assert.match(motion.scenes.v10PhoenixRise.markup({ result: '復活失敗' }), /b12-fail/);
    assert.doesNotMatch(motion.scenes.v10Snipe.markup({ target: '<script>' }), /<script>/);
    await motion.combat({ attacker: { name: '太陽' }, defender: { name: '靶牌' }, skill: { name: '閃焰' } });
    assert.equal(calls.at(-1).kind, 'v10SunFlare');
    assert.match(motion.scenes.v10SunFlare.markup(calls.at(-1).data), /b12-v10SunFlare/);
});
