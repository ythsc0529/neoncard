const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const targetKinds = ['heroShoes','demonPeck','v10ZhouPassive','v10ZhouCall','v10Snipe',
    'v10GalileoFar','v10SunFlare','v10LiDrink','v10LiPoem','v10OppenDeath','v10PhoenixFlame'];
const allKinds = ['basketball','heroShop','heroShoes','demonPeck','probabilityPassive','ordinary','soccerKick',
    'momentSleepWake','momentReplace','v10ZhouPassive','v10ZhouCall','v10Royal','v10Snipe','v10ChefCook',
    'v10ChefServe','v10IceLast','v10FistPassive','v10GalileoFar','v10SunStorm','v10SunFlare','v10Steal',
    'v10LiDrink','v10LiPoem','v10OppenDeath','v10Eggplant','v10LiReturn','machine','v10PhoenixFlame','v10TeaDraw'];

function load() {
    const window = {SignatureMotion:{scenes:Object.fromEntries(allKinds.map(kind=>[kind,{}]))}};
    const context = vm.createContext({window});
    vm.runInContext(read('js/ui/signatureStoryboardsV19.js'), context);
    const accepted = window.SignatureMotion.scenes.heroShop;
    vm.runInContext(read('js/ui/signatureStoryboardsV20.js'), context);
    return {window,accepted};
}

test('all 11 reviewed events have new illustrated scenes and preserve accepted routes', () => {
    const {window,accepted} = load();
    assert.deepEqual([...window.SignatureMotionV20.kinds].sort(), targetKinds.slice().sort());
    assert.equal(window.SignatureMotion.scenes.heroShop, accepted);
    const css = read('css/signature-storyboards-v20.css');
    const signatures = new Set();
    for (const kind of targetKinds) {
        const scene = window.SignatureMotion.scenes[kind];
        const markup = scene.markup();
        assert.match(markup, new RegExp(`v20-${kind}`), kind);
        assert.match(markup, /<svg[^>]+viewBox=/, kind);
        assert.match(css, new RegExp(`\\.v20-${kind}\\{`), kind);
        assert.ok(scene.cues[0][0] < scene.cues[1][0] && scene.cues[1][0] < scene.cues[2][0], kind);
        assert.ok(scene.duration - scene.cues[2][0] >= 2800, kind);
        const artClasses = [...markup.matchAll(/class="(v20-[^" ]+)/g)].map(match=>match[1]);
        signatures.add(artClasses.join('|'));
        assert.ok(artClasses.length >= 5, kind);
    }
    assert.equal(signatures.size, 11);
    assert.match(css, /@media\(max-width:600px\)/);
    for (const file of ['game.html','scratch/signature-gallery.html']) {
        assert.match(read(file), /signatureStoryboardsV20\.js/);
        assert.match(read(file), /signature-storyboards-v20\.css/);
    }
});

test('redrawn outcomes use live data and the phoenix has separate bird and shield drawings', () => {
    const m = load().window.SignatureMotion.scenes;
    assert.match(m.demonPeck.markup({count:2,heal:30}), /吞噬 2 隻魔穢[\s\S]*回復 30 HP/);
    assert.equal((m.demonPeck.markup({count:2,heal:30}).match(/class="v20-peck-victim /g) || []).length, 2);
    assert.match(m.v10Snipe.markup({target:'魔眼'}), /魔眼[\s\S]*50 傷害/);
    assert.match(m.v10LiDrink.markup({result:'失手！自身 -150 HP'}), /missed[\s\S]*失手！自身 -150 HP/);
    assert.match(m.v10OppenDeath.markup({plan:8,result:'護盾 50・80 傷害・原子彈 +50'}), /high[\s\S]*護盾 50・80 傷害・原子彈 \+50/);
    const phoenix = m.v10PhoenixFlame.markup();
    assert.match(phoenix, /v20-phoenix-bird[\s\S]*v20-phoenix-left-wing[\s\S]*v20-phoenix-right-wing/);
    assert.match(phoenix, /v20-phoenix-shot[\s\S]*v20-phoenix-shield/);
    assert.match(phoenix, /v20-phoenix-shield[\s\S]*path d=[\s\S]*×80%/);
    assert.doesNotMatch(m.v10Snipe.markup({target:'<script>'}), /<script>/);
});
