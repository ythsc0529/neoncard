const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function setup() {
    const events = [], errors = [];
    let rolls = 0, random = .9;
    const c = vm.createContext({window:{GameRandom:()=>{rolls++; return random;}},
        document:{addEventListener(){}},console:{log(){},warn(){},error(...args){errors.push(args);}},
        setTimeout,clearTimeout});
    for (let part=1;part<=6;part++) vm.runInContext(read(`js/data/characters_part${part}.js`),c);
    for (const file of ['js/data/characters.js','js/ui/signatureMotion.js','js/ui/characterSignatureMotion.js',
        'js/ui/signatureStoryboardsV10.js','js/ui/signatureStoryboardsV21.js','js/ui/sportMotorcycleArt.js','js/ui/signatureStoryboardsV22.js',
        'js/ui/animations.js','js/core/gameState.js','js/core/battleSystem.js']) vm.runInContext(read(file),c);
    const motion=c.window.SignatureMotion;
    motion.event=motion.preview=async(kind,data)=>{events.push({kind,data});};
    const state=vm.runInContext('GameState',c), battle=vm.runInContext('BattleSystem',c), animations=vm.runInContext('Animations',c);
    state.addLog=()=>{};
    state.currentPlayer=1;
    state.addToStandby=(key,card)=>state[key].standbyCards.push(card);
    animations.comicAction=async(attacker,defender,skill)=>motion.combat({attacker,defender,skill});
    animations.probabilityRoll=()=>{throw Error('dedicated results must not use a second generic roll');};
    battle.applyDamage=async(_a,d,amount)=>{d.hp-=amount; return {damage:amount};};
    const card=name=>vm.runInContext(`createCharacterInstance(getCharacterByName(${JSON.stringify(name)}))`,c);
    const use=async(a,index,enemy=card('魔眼'))=>{
        a.cooldowns[index]=0;
        state.player1.battleCard=a;state.player2.battleCard=enemy;
        await battle.useSkill(a,enemy,index);
        assert.deepEqual(errors,[]);
        return enemy;
    };
    return {c,motion,state,battle,events,card,use,errors,setRoll:v=>{random=v;rolls=0;},rolls:()=>rolls};
}

test('all requested skills route once after gameplay; chance results consume one roll',async()=>{
    for(const [name,index,kind,chance] of [
        ['魔眼',0,'eyeInsight',false],['魔眼',1,'eyeWeakness',false],['魔眼',2,'eyeGuard',false],
        ['賈伯斯',0,'jobsPhone',true],['水上摩托車',0,'waterFly',false],['水上摩托車',1,'waterCool',true],
        ['水上摩托車',2,'waterStyle',true],['越野摩托車',0,'dirtTrek',true],
        ['狗狗肉摩托車',0,'scooterNoise',false],['狗狗肉摩托車',1,'scooterMusic',false],['狗狗肉摩托車',2,'scooterBattery',false]]){
        for(const roll of chance?[0,.99]:[.99]){
            const h=setup(),a=h.card(name);a.resources.apple=1;a.hp=Math.max(1,a.maxHp-5);
            // Isolate the active skill here; on-skill drowning is exercised below.
            a.passive=null;h.setRoll(roll);
            const enemy=await h.use(a,index);
            assert.equal(h.events.length,1,`${name}/${index}`);
            assert.equal(h.events[0].kind,kind);
            assert.equal(h.rolls(),chance?1:0);
            if(chance) assert.equal(h.events[0].data.success,roll===0);
            if(kind==='waterCool' && roll===0) assert.equal(h.events[0].data.heal,5,'healing is capped at max HP');
            if(kind==='scooterBattery') assert.equal(a.hp,a.maxHp);
            if(kind==='eyeInsight') assert.equal(enemy.statusEffects.find(e=>e.type==='silence').turns,1);
            if(kind==='eyeWeakness') assert.equal(enemy.hp,210);
            if(kind==='eyeGuard') assert.equal(a.statusEffects.find(e=>e.type==='immunity').hits,1);
            if(kind==='waterFly') assert.equal(a.statusEffects.find(e=>e.type==='dodge').chance,70);
            if(kind==='scooterNoise') assert.equal(enemy.statusEffects.find(e=>e.type==='stun').turns,2);
            if(kind==='scooterMusic') assert.equal(a.nextAttackMult,100);
            if(kind==='dirtTrek') assert.equal(a.maxHp,roll===0?600:300);
        }
    }
});

test('a skill result finishes before drowning, and basic attacks alone increase its chance',async()=>{
    const h=setup(),water=h.card('水上摩托車'),enemy=h.card('魔眼');
    h.setRoll(.99);
    await h.battle.normalAttack(water,enemy);
    assert.equal(water.resources.drown_chance,30);assert.equal(h.rolls(),0);
    let release,finished=false;
    h.motion.event=async(kind,data)=>{
        h.events.push({kind,data});
        if(kind==='waterFly') await new Promise(resolve=>{release=resolve;});
    };
    const pending=h.use(water,0,enemy).then(()=>{finished=true;});
    await new Promise(setImmediate);
    assert.equal(finished,false);assert.equal(h.rolls(),0);assert.equal(h.events.at(-1).kind,'waterFly');
    release();await pending;
    assert.equal(finished,true);assert.equal(h.events.at(-1).kind,'waterDrown');
    assert.equal(h.events.at(-1).data.chance,30);assert.equal(h.rolls(),1);
    assert.equal(water.resources.drown_chance,30);
});

test('real summons and death draws reveal their selected cards once',async()=>{
    const h=setup();h.setRoll(0);
    const jobs=h.card('賈伯斯');jobs.resources.apple=7;
    await h.use(jobs,1);
    assert.equal(jobs.resources.apple,0);
    assert.equal(h.events.at(-1).kind,'jobsDropout');assert.equal(h.events.at(-1).data.name,'庫克');
    const dirt=h.card('越野摩托車');await h.use(dirt,1);
    assert.equal(h.events.at(-1).kind,'dirtRoll');
    assert.equal(h.events.at(-1).data.name,h.state.player1.standbyCards.at(-1).name);
    const eye=h.card('魔眼');h.state.player1.battleCard=eye;
    await h.state.processPassive(eye,'on_death');
    assert.equal(h.events.at(-1).kind,'eyeBurn');
    assert.equal(h.events.at(-1).data.name,h.state.player1.standbyCards.at(-1).name);
    const scooter=h.card('狗狗肉摩托車');h.state.player1.battleCard=scooter;
    await h.state.processPassive(scooter,'on_death');
    assert.equal(h.events.at(-1).kind,'scooterEco');assert.equal(h.events.at(-1).data.name,'單車・單車');
    assert.equal(h.events.length,4);assert.deepEqual(h.errors,[]);
});

test('passives await the real death roll and reflect existing apple threshold without balance changes',async()=>{
    for(const roll of [0,.99]){
        const h=setup(),water=h.card('水上摩托車');water.resources.drown_chance=35;
        h.setRoll(roll);await h.use(water,0);
        assert.deepEqual(h.events.map(e=>e.kind),['waterFly','waterDrown']);
        assert.equal(h.events[1].data.fatal,roll===0);assert.equal(h.events[1].data.chance,35);
        assert.equal(water.hp===0,roll===0);assert.equal(h.rolls(),1);
        const dirt=h.card('越野摩托車');h.setRoll(roll);
        await h.state.processPassive(dirt,'on_turn_start');
        assert.equal(h.events.at(-1).kind,'dirtCrash');assert.equal(dirt.hp===0,roll===0);assert.equal(h.rolls(),1);
    }
    const h=setup(),jobs=h.card('賈伯斯');jobs.hp=280;
    await h.state.processPassive(jobs,'on_turn_start');
    assert.equal(h.events.at(-1).data.apples,1);assert.equal(h.events.at(-1).data.shield,50);
    jobs.resources.apple=7;jobs.shield=350;
    await h.state.processPassive(jobs,'on_turn_start');
    assert.equal(jobs.resources.apple,8);assert.equal(jobs.hp,290);
    assert.equal(h.events.at(-1).data.heal,10);assert.equal(h.events.at(-1).data.regen,true);
});

test('failures preserve resources, summoned lists and capped maximum HP',async()=>{
    const h=setup(),jobs=h.card('賈伯斯');h.setRoll(0);
    await h.use(jobs,0);await h.use(jobs,1);
    assert.equal(h.rolls(),0);assert.equal(jobs.resources.apple,0);
    assert.equal(h.state.player1.standbyCards.length,0);
    assert.match(h.events[0].data.result,/蘋果不足/);assert.match(h.events[1].data.result,/蘋果不足/);
    const dirt=h.card('越野摩托車');h.setRoll(.99);await h.use(dirt,1);
    assert.equal(h.events.at(-1).data.success,false);assert.equal(h.events.at(-1).data.name,undefined);
    assert.equal(h.state.player1.standbyCards.length,0);assert.equal(h.rolls(),1);
    const water=h.card('水上摩托車');water.passive=null;const enemy=h.card('魔眼');enemy.maxHp=20;enemy.hp=20;
    h.setRoll(0);await h.use(water,2,enemy);assert.equal(h.events.at(-1).data.loss,19);assert.equal(enemy.maxHp,1);
});

test('18 complete scenes preserve existing routes, escape live data and load from both entry points',()=>{
    const h=setup(),registry=h.c.window.SignatureMotionV21.registry;
    assert.equal(registry.length,18);
    assert.equal(new Set(registry.map(r=>r.kind)).size,18);
    assert.equal(h.motion.cardRevealKind({name:'周瑜'},{name:'呼喚'}),'v10ZhouCall');
    for(const item of registry){
        const scene=h.motion.scenes[item.kind],markup=scene.markup(item.data);
        assert.match(markup,/<svg class="v21-art"/);
        assert.ok(scene.cues[0][0]<scene.cues[1][0] && scene.cues[1][0]<scene.cues[2][0]);
        assert.ok(scene.duration-scene.cues[2][0]>=2000);
        assert.doesNotMatch(scene.markup({name:'<script>',result:'<img>'}),/<script>|<img>/);
    }
    for(const file of ['game.html','scratch/signature-gallery.html']){
        assert.match(read(file),/signatureStoryboardsV21.js/);assert.match(read(file),/signature-storyboards-v21.css/);
    }
});
