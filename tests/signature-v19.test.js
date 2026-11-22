const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const kinds = ['basketball','heroShop','heroShoes','demonPeck','probabilityPassive','ordinary','soccerKick',
    'momentSleepWake','momentReplace','v10ZhouPassive','v10ZhouCall','v10Royal','v10Snipe','v10ChefCook',
    'v10ChefServe','v10IceLast','v10FistPassive','v10GalileoFar','v10SunStorm','v10SunFlare','v10Steal',
    'v10LiDrink','v10LiPoem','v10OppenDeath','v10Eggplant','v10LiReturn','machine','v10PhoenixFlame','v10TeaDraw'];

function load() {
    const window = {SignatureMotion:{scenes:Object.fromEntries(kinds.map(kind=>[kind,{}]))}};
    vm.runInNewContext(read('js/ui/signatureStoryboardsV19.js'), {window});
    return window;
}

test('all 29 requested scenes have their own props, timeline and 2.8.5 style drawing rules', () => {
    const {SignatureMotion,SignatureMotionV19} = load();
    const css = read('css/signature-storyboards-v19.css');
    assert.deepEqual([...SignatureMotionV19.kinds].sort(), kinds.slice().sort());
    const propSignatures = new Set();
    for (const kind of kinds) {
        const scene = SignatureMotion.scenes[kind];
        const markup = scene.markup();
        assert.match(markup, new RegExp(`v19-${kind}`), kind);
        assert.match(markup, /v19-name[\s\S]*v19-readout/, kind);
        assert.ok(scene.cues[0][0] < scene.cues[1][0] && scene.cues[1][0] < scene.cues[2][0], kind);
        assert.ok(scene.duration - scene.cues[2][0] >= 2300, kind);
        assert.match(css, new RegExp(`\\.v19-${kind}\\{`), kind);
        const props = [...markup.matchAll(/class="([^"]+)"/g)].map(match=>match[1]).filter(name=>!name.startsWith('v19-'));
        assert.ok(props.length >= 4, kind);
        propSignatures.add(props.join('|'));
    }
    assert.equal(propSignatures.size, 29);
    assert.match(css, /border:\d+px solid #171717/);
    for (const file of ['game.html','scratch/signature-gallery.html']) {
        assert.match(read(file), /signatureStoryboardsV19\.js/);
        assert.match(read(file), /signature-storyboards-v19\.css/);
        assert.doesNotMatch(read(file), /signatureStoryboardsV18|signature-storyboards-v18/);
    }
});

test('live result branches and specifically requested refinements appear in the new scenes', () => {
    const scenes = load().SignatureMotion.scenes;
    assert.match(scenes.probabilityPassive.markup({chance:27,fatal:true}), /27% 判定・<strong>死亡/);
    assert.match(scenes.momentReplace.markup({changes:[{player:'甲',from:'勇者',to:'巔峰'}]}), /甲：勇者 → 巔峰/);
    assert.match(scenes.v10Steal.markup({name:'空手而回'}), /空手！/);
    assert.match(scenes.v10LiDrink.markup({result:'失手！自身 -150 HP'}), /失手！自身 -150 HP/);
    assert.match(scenes.v10OppenDeath.markup({plan:8,result:'護盾 50・80 傷害'}), /護盾 50・80 傷害/);
    assert.match(scenes.v10LiReturn.markup(), /李榮浩〈李白〉[\s\S]*要是能重來[\s\S]*李太白加入手牌/);
    assert.match(scenes.machine.markup({to:'機器之神'}), /mc-panel p1[\s\S]*mc-panel p2[\s\S]*mc-panel p3[\s\S]*mc-god/);
    assert.match(scenes.v10PhoenixFlame.markup(), /ph-shield[\s\S]*crest[\s\S]*gem[\s\S]*barb/);
    assert.match(scenes.v10TeaDraw.markup(), /td-pot[\s\S]*spout[\s\S]*stream[\s\S]*td-cup c1[\s\S]*td-cup c2[\s\S]*td-cup c3/);
    assert.match(read('css/signature-storyboards-v19.css'), /@keyframes td-pour[\s\S]*@keyframes td-stream/);
});
