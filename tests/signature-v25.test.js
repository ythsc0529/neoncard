const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function setup(random=.5) {
    const events=[], errors=[];
    let rolls=0;
    const c=vm.createContext({window:{GameRandom:()=>{rolls++;return random;}},
        console:{log(){},warn(){},error(...args){errors.push(args);}},
        document:{addEventListener(){},querySelectorAll:()=>[],getElementById:()=>null},setTimeout,clearTimeout});
    for(let part=1;part<=6;part++) vm.runInContext(read(`js/data/characters_part${part}.js`),c);
    for(const file of ['js/data/characters.js','js/ui/signatureMotion.js','js/ui/characterSignatureMotion.js',
        'js/ui/signatureStoryboardsV21.js','js/ui/signatureStoryboardsV25.js','js/ui/signatureStoryboardsV26.js','js/ui/animations.js','js/core/gameState.js','js/core/battleSystem.js']) vm.runInContext(read(file),c);
    const m=c.window.SignatureMotion,s=vm.runInContext('GameState',c),b=vm.runInContext('BattleSystem',c),a=vm.runInContext('Animations',c);
    m.event=m.preview=async(kind,data)=>events.push({kind,data});
    c.window.ComicMotion={evolution:data=>m.evolution(data)};
    a.comicAction=async(attacker,defender,skill)=>m.combat({attacker,defender,skill});
    a.probabilityRoll=a.showRandomNumber=a.reviveEffect=()=>{throw Error('unexpected generic animation / extra roll');};
    a.showHeal=()=>{};a.getCardEl=()=>null;
    s.init();s.addLog=()=>{};s.currentPlayer=1;s.phase='battle';
    b.applyDamage=async(_a,d,damage)=>{d.hp-=damage;return {damage};};
    const card=name=>vm.runInContext(`createCharacterInstance(getCharacterByName(${JSON.stringify(name)}))`,c);
    const use=async(actor,index,enemy=card('戰士'))=>{
        s.player1.battleCard=actor;s.player2.battleCard=enemy;actor.cooldowns[index]=0;
        await b.useSkill(actor,enemy,index);assert.deepEqual(errors,[]);return enemy;
    };
    return {c,m,s,b,a,card,use,events,rolls:()=>rolls};
}

test('all fourteen active result routes play once after actual resolution, with original values',async()=>{
    for(const [name,index,kind] of [
        ['瘋伊',0,'greenSmoke'],['瘋伊',1,'greenInjection'],['瘋伊',2,'greenTaunt'],
        ['死靈法師',1,'necroMend'],['死靈法師',2,'necroAscend'],
        ['K型戰機',0,'kDive'],['K型戰機',1,'kJam'],['K型戰機',2,'kFlares'],
        ['開發者',0,'devRewrite'],['開發者',1,'devSilence'],['開發者',2,'devDouble'],
        ['嗚條烏',0,'wuForward'],['嗚條烏',1,'wuReverse'],['嗚條烏',2,'wuDomain']]) {
        const h=setup(),actor=h.card(name);actor.hp=actor.maxHp-5;
        const initialAtk=actor.atk;
        const spawnRolls=h.rolls();
        const enemy=await h.use(actor,index);
        assert.equal(h.events.length,1,`${name}/${index}`);assert.equal(h.events[0].kind,kind);
        const d=h.events[0].data;
        assert.equal(h.rolls()-spawnRolls,['kDive','necroAscend'].includes(kind)?1:0);
        if(['greenInjection','necroMend','wuReverse'].includes(kind)) assert.equal(d.heal,5);
        if(kind==='greenSmoke') assert.equal(actor.statusEffects.at(-1).chance,80);
        if(['greenTaunt','kFlares'].includes(kind)) assert.equal(d.afterAtk,enemy.atk);
        if(kind==='devRewrite') {assert.equal(enemy.atk,0);assert.equal(enemy.statusEffects.at(-1).turns,3);}
        if(kind==='devSilence'||kind==='kJam') assert.equal(enemy.statusEffects.at(-1).turns,2);
        if(kind==='devDouble') {assert.equal(actor.atk,initialAtk*2);assert.equal(d.beforeAtk,initialAtk);}
        if(kind==='wuDomain') assert.equal(actor.statusEffects.at(-1).turns,3);
    }
});

test('green passive follows the fourth injection, waits for its scene, and never overwrites later buffs',async()=>{
    const h=setup(),green=h.card('瘋伊');
    for(let n=0;n<3;n++) await h.use(green,1);
    assert.equal(h.events.filter(e=>e.kind==='greenHornet').length,0);
    let release,finished=false;
    h.m.event=async(kind,data)=>{
        h.events.push({kind,data});
        if(kind==='greenInjection') await new Promise(resolve=>{release=resolve;});
    };
    const pending=h.use(green,1).then(()=>{finished=true;});await new Promise(setImmediate);
    assert.equal(finished,false);assert.equal(green.atk,30);
    release();await pending;
    assert.deepEqual(h.events.slice(-2).map(e=>e.kind),['greenInjection','greenHornet']);
    assert.equal(green.atk,100);assert.equal(h.events.at(-1).data.count,4);
    h.m.event=async(kind,data)=>h.events.push({kind,data});green.atk=123;await h.use(green,1);
    assert.equal(green.atk,123);assert.equal(h.events.filter(e=>e.kind==='greenHornet').length,1);
});

test('necro evolution and resurrection each preserve single rolls, boundaries, limits and one scene',async()=>{
    for(const [random,success] of [[.099,true],[.1,false]]) {
        const h=setup(random),necro=h.card('死靈法師');await h.use(necro,2);
        assert.equal(h.rolls(),1);assert.equal(h.events.length,1);assert.equal(h.events[0].data.success,success);
        assert.equal(necro.name,success?'骷髏王':'死靈法師');
    }
    for(const [random,success] of [[.989,true],[.99,false]]) {
        const h=setup(random),necro=h.card('死靈法師');necro.hp=0;
        assert.equal(await h.s.checkRevive(necro),success);assert.equal(h.rolls(),1);
        assert.equal(h.events.length,1);assert.equal(h.events[0].kind,'necroPact');assert.equal(h.events[0].data.success,success);
        if(success) {assert.equal(necro.hp,1);necro.hp=0;assert.equal(await h.s.checkRevive(necro),false);assert.equal(h.rolls(),1);}
    }
});

test('summoning reveals the real undead and storage reveals the same three cards for either owner',async()=>{
    const h=setup(),necro=h.card('死靈法師');await h.use(necro,0);
    assert.equal(h.events.length,1);assert.equal(h.events[0].kind,'necroSummon');
    assert.equal(h.events[0].data.name,h.s.player1.standbyCards[0].name);
    for(const owner of [1,2]) {
        const h=setup(),dev=h.card('開發者');h.s[`player${owner}`].battleCard=dev;
        h.s[`player${owner}`].unlockedCharacters=['戰士'];h.s.currentPlayer=owner;
        h.s.turnCount=2;await h.s.processTurnIntervalPassives(dev);assert.equal(h.events.length,0);
        h.s.turnCount=3;await h.s.processTurnIntervalPassives(dev);
        assert.equal(h.events.length,1);assert.equal(h.events[0].kind,'devStorage');
        assert.equal(h.events[0].data.name,'戰士・戰士・戰士');assert.equal(h.s[`player${owner}`].standbyCards.length,3);
    }
});

test('random bombing and both techniques show mitigated damage, block/dodge and capped heals',async()=>{
    for(const [random,rolled] of [[0,35],[.9999,60]]) {
        const h=setup(random);await h.use(h.card('K型戰機'),0);
        assert.equal(h.events[0].data.rolled,rolled);assert.equal(h.rolls(),1);
    }
    for(const name of ['K型戰機','嗚條烏']) for(const index of name==='K型戰機'?[0]:[0,1]) {
        for(const [damage,flag,outcome] of [[17,{},'hit'],[0,{blocked:true},'blocked'],[0,{dodged:true},'dodged']]) {
            const h=setup();h.b.applyDamage=async()=>({damage,...flag});
            const actor=h.card(name);await h.use(actor,index);
            assert.equal(h.events[0].data.damage,damage);assert.equal(h.events[0].data.outcome,outcome);
            if(name==='嗚條烏'&&index===1) assert.equal(h.events[0].data.heal,0);
        }
    }
});

test('hollow passive waits for the second technique before consuming equal nonzero counters',async()=>{
    const h=setup(),wu=h.card('嗚條烏'),enemy=h.card('戰士');enemy.hp=1000;
    await h.use(wu,0,enemy);assert.equal(h.events.length,1);assert.equal(wu.resources.forward,1);
    let release,done=false;
    h.m.event=async(kind,data)=>{h.events.push({kind,data});if(kind==='wuReverse') await new Promise(resolve=>{release=resolve;});};
    const pending=h.use(wu,1,enemy).then(()=>{done=true;});await new Promise(setImmediate);
    assert.equal(done,false);assert.equal(wu.resources.forward,1);assert.equal(wu.resources.reverse,1);
    release();await pending;
    assert.deepEqual(h.events.map(e=>e.kind),['wuForward','wuReverse','wuHollow']);
    assert.equal(wu.resources.forward,0);assert.equal(wu.resources.reverse,0);assert.equal(enemy.hp,720);
    assert.equal(h.events.at(-1).data.damage,120);
    await h.use(wu,2,enemy);assert.equal(h.events.filter(e=>e.kind==='wuHollow').length,1);
});

test('nineteen scenes retain full five-beat descriptions, live escaping, reveal time and local catalog',()=>{
    const h=setup(),items=h.c.window.SignatureMotionV25.registry;
    assert.equal(items.length,19);assert.equal(new Set(items.map(i=>i.kind)).size,19);
    for(const item of items) {
        const scene=h.m.scenes[item.kind];assert.ok(scene.duration-scene.cues.at(-1)[0]>=2400);
        assert.match(item.description,/入場：.*蓄勢：.*主動作：.*揭示：.*退場：/);
        assert.doesNotMatch(scene.markup({name:'<img>',result:'<script>'}),/<img>|<script>/);
    }
    assert.match(h.m.scenes.necroAscend.markup({success:false}),/進化未成功/);
    assert.match(h.m.scenes.necroPact.markup({success:false}),/未能復活/);
    assert.match(h.m.scenes.devStorage.markup({name:'甲・乙・丙'}),/3 張加入/);
    for(const file of ['game.html','scratch/signature-gallery.html']) {
        assert.match(read(file),/signatureStoryboardsV25.js/);assert.match(read(file),/signature-storyboards-v25.css/);
    }
    assert.ok(read('scratch/signature-gallery.html').indexOf('SignatureMotionV25?.registry')>read('scratch/signature-gallery.html').indexOf("kind:'retreat'"));
});
