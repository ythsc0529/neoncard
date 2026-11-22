const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
function load() {
    const calls = [];
    const motion = {
        scenes: {},
        preview(kind, data) { calls.push({ kind, data }); return Promise.resolve(); },
        combat() { return Promise.resolve(); }
    };
    const context = vm.createContext({ window: { SignatureMotion: motion }, console });
    vm.runInContext(read('js/ui/signatureStoryboardsV10.js'), context);
    const before = new Map(Object.entries(motion.scenes));
    vm.runInContext(read('js/ui/signatureStoryboardsV11.js'), context);
    return { motion, before, calls, registry: context.window.SignatureMotionV10.registry };
}

const reviewed = [
    'Erosion','ZhouPassive','ZhouDraw','ZhouDouble','Royal','Snipe','IceLast','BeakerBurn',
    'PhoenixRise','PhoenixFlame','PhoenixDive','PhoenixAge','FistPassive','FistPunch',
    'FistSuper','GalileoFar','SunStorm','Orange','LiDrink','LiPoem','LiReturn',
    'Curry','MonaSacrifice','OppenPlan','OppenDevelop','OppenDeath'
].map(name => `v10${name}`);

test('all 26 reviewed storyboards replace the prior action without changing other scenes', () => {
    const { motion, before, registry } = load();
    const firstProps = new Set();
    assert.equal(reviewed.length, 26);
    for (const kind of reviewed) {
        const item = registry.find(entry => entry.kind === kind);
        const scene = motion.scenes[kind];
        assert.notEqual(scene, before.get(kind), kind);
        assert.match(item.description, /入場：.*蓄勢：.*主動作：.*揭示：.*退場：/, kind);
        assert.ok(scene.duration > scene.cues[2][0] + 1000, kind);
        const html = scene.markup(item.data);
        assert.match(html, new RegExp(`b11-${kind}`), kind);
        assert.match(html, /b11-verdict/, kind);
        firstProps.add(html.match(/<div class="b11-art">\s*<div class="([^"]+)/)[1]);
    }
    assert.equal(firstProps.size, 26);
    assert.equal(motion.scenes.v10FistGuard, before.get('v10FistGuard'));
    assert.equal(registry.length, 38);
    assert.match(read('game.html'), /signatureStoryboardsV11\.js/);
    assert.match(read('scratch/signature-gallery.html'), /signatureStoryboardsV11\.js/);
});

test('inspired scenes and branching outcomes show actual battle data', async () => {
    const { motion, calls } = load();
    assert.doesNotMatch(motion.scenes.v10FistPassive.markup({ rate: 55 }), /拳王|腰帶/);
    assert.match(motion.scenes.v10Orange.markup({ result: '橘子落空', bonus: 'ATK +10' }), /橘子落空 ATK \+10/);
    assert.match(motion.scenes.v10Curry.markup({ result: '未命中・球彈框而出' }), /b11-fail/);
    assert.match(motion.scenes.v10MonaSacrifice.markup(), /巴萬.*巴萬.*巴萬/);
    assert.match(motion.scenes.v10PhoenixRise.markup({ result: '復活失敗' }), /b11-fail/);
    assert.match(motion.scenes.v10OppenPlan.markup({ plan: 2 }), /b11-locked/);
    assert.doesNotMatch(motion.scenes.v10OppenPlan.markup({ plan: 8 }), /b11-locked/);
    assert.match(motion.scenes.v10OppenDeath.markup({ plan: 4, result: '回復 30 HP・60 傷害' }), /回復 30 HP・60 傷害/);
    assert.doesNotMatch(motion.scenes.v10Snipe.markup({ target: '<img>' }), /<img>/);
    await motion.combat({ attacker: { name: '太陽' }, defender: { name: '靶牌' }, skill: { name: '太陽風暴' } });
    assert.equal(calls.at(-1).kind, 'v10SunStorm');
    assert.match(motion.scenes.v10SunStorm.markup(calls.at(-1).data), /b11-v10SunStorm/);
});
