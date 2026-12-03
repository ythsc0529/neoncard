const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
function setup(random=.99) {
    let rolls=0;
    const events=[],errors=[];
    const c=vm.createContext({window:{GameRandom:()=>{rolls++;return random;}},console:{log(){},error(...a){errors.push(a);}},document:{addEventListener(){}},setTimeout,clearTimeout});
    for(let part=1;part<=6;part++) vm.runInContext(read(`js/data/characters_part${part}.js`),c);
    for(const file of ['js/data/characters.js','js/ui/signatureMotion.js','js/ui/characterSignatureMotion.js','js/ui/signatureStoryboardsV21.js','js/ui/sportMotorcycleArt.js','js/ui/signatureStoryboardsV22.js','js/ui/signatureStoryboardsV23.js','js/ui/signatureStoryboardsV24.js','js/ui/animations.js','js/core/gameState.js','js/core/battleSystem.js']) vm.runInContext(read(file),c);
    const m=c.window.SignatureMotion,s=vm.runInContext('GameState',c),b=vm.runInContext('BattleSystem',c),a=vm.runInContext('Animations',c);
    m.event=m.preview=async(kind,data)=>events.push({kind,data});
    a.comicAction=async(attacker,defender,skill)=>m.combat({attacker,defender,skill});
    a.probabilityRoll=()=>{throw Error('unexpected generic roll');};s.addLog=()=>{};
    b.applyDamage=async(_a,d,damage)=>{d.hp-=damage;return {damage};};
    const card=name=>vm.runInContext(`createCharacterInstance(getCharacterByName(${JSON.stringify(name)}))`,c);
    const bike=card('重型摩托車'),enemy=card('戰士');
    const use=async index=>{bike.cooldowns[index]=0;await b.useSkill(bike,enemy,index);assert.deepEqual(errors,[]);};
    return {c,m,s,b,bike,enemy,events,use,rolls:()=>rolls};
}
test('wheelie permanently lowers actual ATK, clamps at zero and adds no passive',async()=>{
    const h=setup();h.enemy.atk=3;await h.use(0);
    assert.equal(h.bike.passive,null);assert.equal(h.enemy.atk,0);
    assert.equal(h.enemy.statusEffects.at(-1).turns,-1);
    assert.equal(h.events.length,1);assert.equal(h.events[0].kind,'heavyWheelie');
    assert.equal(h.events[0].data.loss,3);assert.equal(h.rolls(),0);
});
test('rush uses one 40-percent roll and reveals resolved damage, misses, shields and dodges',async()=>{
    for(const [random,damage,extra,expected] of [[.39,50,{},'hit'],[.4,0,{},'miss'],[0,12,{},'hit'],[0,0,{blocked:true},'blocked'],[0,0,{dodged:true},'dodged']]){
        const h=setup(random);h.b.applyDamage=async()=>({damage,...extra});await h.use(1);
        assert.equal(h.rolls(),1);assert.equal(h.events.length,1);
        const e=h.events[0];assert.equal(e.kind,'heavyRush');
        if(expected==='miss') assert.equal(e.data.success,false);
        else {assert.equal(e.data.outcome,expected);assert.equal(e.data.damage,damage);assert.equal(e.data.connected,damage>0);}
    }
});
test('accident preserves capped healing, full HP and lethal self-damage with one roll',async()=>{
    for(const [random,before,after,heal,damage,fatal] of [[0,245,250,5,0,false],[0,250,250,0,0,false],[.5,180,110,0,70,false],[.99,60,-10,0,70,true]]){
        const h=setup(random);h.bike.hp=before;await h.use(2);
        assert.equal(h.bike.hp,after);assert.equal(h.rolls(),1);assert.equal(h.events.length,1);
        const e=h.events[0];assert.equal(e.kind,'heavyAccident');assert.equal(e.data.heal,heal);assert.equal(e.data.damage,damage);
        assert.equal(e.data.hp,Math.max(0,after));assert.equal(e.data.fatal,fatal);
    }
});
test('the skill awaits its result scene and each new scene keeps live data and a readable reveal',async()=>{
    const h=setup();let release,finished=false;
    h.m.event=()=>new Promise(resolve=>{release=resolve;});
    const pending=h.use(0).then(()=>{finished=true;});await new Promise(setImmediate);
    assert.equal(finished,false);release();await pending;assert.equal(finished,true);
    assert.equal(h.c.window.SignatureMotionV23.registry.length,3);
    for(const item of h.c.window.SignatureMotionV23.registry){
        const scene=h.m.scenes[item.kind];assert.ok(scene.duration-scene.cues.at(-1)[0]>=2200);
        assert.match(item.description,/入場：.*蓄勢：.*主動作：.*揭示：.*退場：/);
        assert.doesNotMatch(scene.markup({result:'<img>'}),/<img>/);
    }
    assert.match(h.m.scenes.heavyAccident.markup({success:false,damage:70,hp:0,maxHp:250,fatal:true}),/fatal[\s\S]*HP 0\/250/);
    assert.doesNotMatch(h.m.scenes.dirtRoll.markup({name:'水上摩托車'}),/從輪胎墨印中登場/);
    for(const file of ['game.html','scratch/signature-gallery.html']){assert.match(read(file),/signatureStoryboardsV23.js/);assert.match(read(file),/signature-storyboards-v23.css/);}
});
