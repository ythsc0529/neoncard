const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
function setup(random=0) {
    let rolls=0;
    const events=[],errors=[];
    const c=vm.createContext({window:{GameRandom(){rolls++;return random;}},document:{addEventListener(){}},
        console:{log(){},warn(){},error(...args){errors.push(args);}},setTimeout,clearTimeout});
    for(let i=1;i<=6;i++)vm.runInContext(read(`js/data/characters_part${i}.js`),c);
    for(const file of ['js/data/characters.js','js/ui/signatureMotion.js','js/ui/characterSignatureMotion.js',
        'js/ui/signatureStoryboardsV21.js','js/ui/signatureStoryboardsV25.js','js/ui/sportMotorcycleArt.js',
        'js/ui/signatureStoryboardsV27.js','js/ui/signatureStoryboardsV28.js','js/ui/animations.js','js/core/gameState.js','js/core/battleSystem.js'])vm.runInContext(read(file),c);
    const m=c.window.SignatureMotion,s=vm.runInContext('GameState',c),b=vm.runInContext('BattleSystem',c),a=vm.runInContext('Animations',c);
    m.preview=m.event=async(kind,data)=>events.push({kind,data});
    s.addLog=()=>{};s.addToStandby=(owner,card)=>s[owner].standbyCards.push(card);
    a.comicAction=async(attacker,defender,skill)=>m.combat({attacker,defender,skill});
    b.applyDamage=async(_a,d,damage)=>{d.hp-=damage;return {damage};};
    const card=name=>vm.runInContext(`createCharacterInstance(getCharacterByName(${JSON.stringify(name)}))`,c);
    const use=async(attacker,index=0,defender=card('戰士'),owner=1)=>{
        attacker.cooldowns[index]=0;s.currentPlayer=owner;
        s[owner===1?'player1':'player2'].battleCard=attacker;
        s[owner===1?'player2':'player1'].battleCard=defender;
        await b.useSkill(attacker,defender,index);assert.deepEqual(errors,[]);
    };
    return {c,m,s,b,a,card,use,events,rolls:()=>rolls,errors};
}
test('bicycle summons select once, reveal the actual vehicle once and keep either owner',async()=>{
    for(const owner of [1,2]){
        const h=setup();await h.use(h.card('單車'),0,h.card('戰士'),owner);
        const standby=h.s[owner===1?'player1':'player2'].standbyCards;
        assert.equal(standby.length,1);assert.equal(h.rolls(),1);
        assert.equal(h.events.length,1);assert.equal(h.events[0].kind,'bicycleMotor');
        assert.equal(h.events[0].data.name,standby[0].name);
        assert.equal(h.m.cardRevealKind({name:'越野摩托車'},{name:'翻滾'}),'dirtRoll');
    }
});
test('tea draws and planetary death inherit the actual card without another draw overlay or RNG',async()=>{
    for(const owner of [1,2]){
        const h=setup();await h.use(h.card('採茶員'),0,h.card('戰士'),owner);
        const key=owner===1?'player1':'player2';
        assert.equal(h.events.length,1);assert.equal(h.events[0].kind,'tea');
        assert.equal(h.events[0].data.name,h.s[key].standbyCards[0].name);
        const earth=h.card('地球');h.s[key].battleCard=earth;
        await h.s.processPassive(earth,'on_death');
        assert.equal(h.events.length,2);assert.equal(h.events[1].kind,'planetDeath');
        assert.equal(h.events[1].data.from,'地球');assert.equal(h.events[1].data.name,h.s[key].standbyCards.at(-1).name);
        assert.equal(h.rolls(),2);assert.deepEqual(h.errors,[]);
    }
});
test('copy keeps one original selection and identifies the skill source and recipient',async()=>{
    for(const random of [0,.99]){
        const h=setup(random),ninja=h.card('摳屎不累'),foe=h.card('戰士');
        const expected=foe.skills[random===0?0:foe.skills.length-1];
        await h.use(ninja,0,foe);
        assert.equal(h.rolls(),1);assert.equal(ninja.skills.at(-1).name,expected.name);
        assert.equal(h.events.length,1);assert.equal(h.events[0].kind,'momentCopy');
        assert.equal(h.events[0].data.source,'戰士');assert.equal(h.events[0].data.target,'摳屎不累');
        assert.equal(h.events[0].data.skill,expected.name);
    }
});
test('blast doubling shows resolved damage and next base while preserving growth on block/dodge',async()=>{
    for(const result of [{damage:7},{damage:0,blocked:true},{damage:0,dodged:true}]){
        const h=setup(),blast=h.card('爆破'),amounts=[];
        h.b.applyDamage=async(_a,_d,amount)=>{amounts.push(amount);return result;};
        await h.use(blast);await h.use(blast);
        assert.deepEqual(amounts,[10,20]);assert.equal(blast.resources.blast_count,2);assert.equal(h.rolls(),0);
        assert.deepEqual(h.events.map(e=>e.kind),['blastDouble','blastDouble']);
        assert.equal(h.events[1].data.damage,result.damage);assert.equal(h.events[1].data.count,2);
        assert.equal(h.events[1].data.baseDamage,20);assert.equal(h.events[1].data.nextDamage,40);
        assert.equal(h.events[1].data.outcome,result.dodged?'dodged':result.blocked?'blocked':'hit');
    }
});
test('gameplay waits for the complete dedicated result before continuing',async()=>{
    for(const name of ['爆破','單車','摳屎不累','採茶員']){
        const h=setup();let release,finished=false;
        h.m.event=h.m.preview=()=>new Promise(resolve=>{release=resolve;});
        const pending=h.use(h.card(name)).then(()=>{finished=true;});
        await new Promise(setImmediate);assert.equal(finished,false,name);assert.equal(typeof release,'function');
        release();await pending;assert.equal(finished,true);
    }
});
test('five scenes preserve other objects, read live data safely and retain result reading time',()=>{
    const c=vm.createContext({window:{GameRandom(){throw Error('art must not roll');}}});
    for(const f of ['signatureMotion','characterSignatureMotion','signatureStoryboardsV21'])vm.runInContext(read(`js/ui/${f}.js`),c);
    const m=c.window.SignatureMotion,before={...m.scenes};
    vm.runInContext(read('js/ui/signatureStoryboardsV27.js'),c);
    vm.runInContext(read('js/ui/signatureStoryboardsV28.js'),c);
    for(const kind of Object.keys(before))assert.equal(m.scenes[kind]===before[kind],!['tea','planetDeath'].includes(kind),kind);
    assert.equal(c.window.SignatureMotionV27.registry.length,5);
    for(const item of c.window.SignatureMotionV27.registry){
        const scene=m.scenes[item.kind];assert.ok(scene.duration-scene.cues.at(-1)[0]>=2300);
        assert.match(item.description,/入場：.*蓄勢：.*主動作：.*揭示：.*退場：/);
        assert.doesNotMatch(scene.markup({name:'<img>',skill:'<script>',source:'<svg>',result:'<script>'}),/<script>|<img>/);
    }
    assert.match(m.scenes.momentCopy.markup({source:'來源',target:'取得者',skill:'真實技能'}),/來源 → 取得者/);
    assert.match(m.scenes.planetDeath.markup({from:'土星',name:'北極星'}),/土星 殞落[\s\S]*北極星/);
    assert.match(m.scenes.blastDouble.markup({damage:13,count:4,nextDamage:160}),/造成 13 傷害[\s\S]*下次基礎 160/);
    for(const file of ['game.html','scratch/signature-gallery.html']){
        assert.match(read(file),/signature-storyboards-v27.css/);
        assert.ok(read(file).indexOf('signatureStoryboardsV27.js')>read(file).indexOf('signatureStoryboardsV26.js'));
    }
});
