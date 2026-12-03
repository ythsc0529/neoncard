const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
function load() {
    const c=vm.createContext({window:{},console});
    for(const file of ['signatureMotion','characterSignatureMotion','signatureStoryboardsV21','sportMotorcycleArt']) vm.runInContext(read(`js/ui/${file}.js`),c);
    const before={...c.window.SignatureMotion.scenes};
    vm.runInContext(read('js/ui/signatureStoryboardsV22.js'),c);
    return {c,before,m:c.window.SignatureMotion};
}
test('only the four requested scenes are reshot; live routes and catalog positions are preserved',()=>{
    const {c,before,m}=load();
    const expected=['waterCool','dirtTrek','dirtRoll','scooterEco'];
    assert.deepEqual([...c.window.SignatureMotionV22.kinds],expected);
    for(const [kind,scene] of Object.entries(before)){
        if(!expected.includes(kind)) assert.equal(m.scenes[kind],scene,kind);
    }
    assert.equal(c.window.SignatureMotionV21.registry.length,18);
    for(const kind of expected){
        assert.notEqual(m.scenes[kind],before[kind]);
        assert.match(c.window.SignatureMotionV21.registry.find(x=>x.kind===kind).description,/入場：.*蓄勢：.*主動作：.*揭示：.*退場：/);
        assert.ok(m.scenes[kind].duration-m.scenes[kind].cues.at(-1)[0]>=2000);
    }
    assert.equal(m.cardRevealKind({name:'越野摩托車'},{name:'翻滾'}),'dirtRoll');
    for(const file of ['game.html','scratch/signature-gallery.html']){
        assert.match(read(file),/signatureStoryboardsV22.js/);assert.match(read(file),/signature-storyboards-v22.css/);
    }
});
test('new compositions retain capped heals, failed summons, changed max HP, actual motorcycle type and two repaired cycles',()=>{
    const {m}=load();
    assert.match(m.scenes.waterCool.markup({success:true,heal:3}),/實際回復 3 HP/);
    assert.match(m.scenes.waterCool.markup({success:false,heal:0}),/failed[\s\S]*治療失敗/);
    assert.match(m.scenes.dirtTrek.markup({success:true,maxHp:2400}),/2400/);
    assert.match(m.scenes.dirtTrek.markup({success:false,maxHp:1200}),/維持 1200/);
    assert.match(m.scenes.dirtRoll.markup({success:false}),/召喚失敗/);
    const bikes=['水上摩托車','越野摩托車','重型摩托車','狗狗肉摩托車'].map(name=>m.scenes.dirtRoll.markup({name}));
    assert.equal(new Set(bikes.map(s=>s.match(/<g class="r22-product">([\s\S]*?)<g class="r22-empty">/)[1])).size,4);
    assert.equal((m.scenes.scooterEco.markup({name:'單車・單車'}).match(/class="e22-cycle"/g)||[]).length,2);
    assert.equal((m.scenes.scooterEco.markup({name:'單車'}).match(/class="e22-cycle"/g)||[]).length,1);
    for(const kind of ['waterCool','dirtTrek','dirtRoll','scooterEco']) assert.doesNotMatch(m.scenes[kind].markup({name:'<img>',result:'<script>'}),/<img>|<script>/);
});
