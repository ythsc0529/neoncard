const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
function load(){
    const c=vm.createContext({window:{},console});
    for(const file of ['signatureMotion','characterSignatureMotion','signatureStoryboardsV21','sportMotorcycleArt','signatureStoryboardsV22','signatureStoryboardsV23']) vm.runInContext(read(`js/ui/${file}.js`),c);
    const before={...c.window.SignatureMotion.scenes};
    vm.runInContext(read('js/ui/signatureStoryboardsV24.js'),c);
    return {c,before,m:c.window.SignatureMotion};
}
test('the two reshoots preserve accepted rush and roll choreography and use the same sport model everywhere',()=>{
    const {c,before,m}=load();
    assert.deepEqual([...c.window.SignatureMotionV24.kinds],['heavyWheelie','heavyAccident']);
    for(const [kind,scene] of Object.entries(before)) if(!['heavyWheelie','heavyAccident'].includes(kind)) assert.equal(m.scenes[kind],scene,kind);
    for(const kind of ['heavyWheelie','heavyAccident','heavyRush','dirtRoll']){
        const html=m.scenes[kind].markup({name:'重型摩托車'});
        assert.match(html,/data-body="full-fairing"/);
        assert.doesNotMatch(html,/h23-sword|h23-parry|h23-wrench|h23-garage/);
    }
    assert.equal(c.window.SignatureMotionV23.registry.length,3);
    for(const file of ['game.html','scratch/signature-gallery.html']){
        const html=read(file);
        assert.ok(html.indexOf('sportMotorcycleArt.js')<html.indexOf('signatureStoryboardsV22.js'));
        assert.ok(html.indexOf('signatureStoryboardsV24.js')>html.indexOf('signatureStoryboardsV23.js'));
    }
});
test('the new result panels retain resolved values, escaping, failure and fatal states',()=>{
    const {m}=load();
    assert.match(m.scenes.heavyWheelie.markup({beforeAtk:3,afterAtk:0,loss:3}),/ATK 3 → 0[\s\S]*永久降低 3/);
    assert.match(m.scenes.heavyAccident.markup({heal:5,hp:250,maxHp:250}),/回復 5 HP[\s\S]*HP 250\/250/);
    assert.match(m.scenes.heavyAccident.markup({heal:0,hp:250,maxHp:250}),/回復 0 HP/);
    assert.match(m.scenes.heavyAccident.markup({success:false,damage:70,hp:0,maxHp:250,fatal:true}),/failed fatal[\s\S]*70 傷害[\s\S]*HP 0\/250/);
    for(const kind of ['heavyWheelie','heavyAccident']){
        assert.doesNotMatch(m.scenes[kind].markup({result:'<img>'}),/<img>/);
        assert.ok(m.scenes[kind].duration-m.scenes[kind].cues.at(-1)[0]>=2200);
    }
});
