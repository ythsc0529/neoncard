const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function setup(random=.5){
    let rolls=0;const events=[],errors=[];
    const c=vm.createContext({window:{GameRandom:()=>{rolls++;return random;}},console:{log(){},warn(){},error(...e){errors.push(e);}},document:{addEventListener(){},getElementById(){return null;},querySelectorAll(){return [];}},setTimeout,clearTimeout});
    for(let i=1;i<=6;i++)vm.runInContext(read(`js/data/characters_part${i}.js`),c);
    for(const f of ['js/data/characters.js','js/ui/signatureMotion.js','js/ui/characterSignatureMotion.js','js/ui/signatureStoryboardsV21.js','js/ui/signatureStoryboardsV29.js','js/ui/signatureStoryboardsV30.js','js/ui/signatureStoryboardsV31.js','js/ui/signatureStoryboardsV32.js','js/ui/animations.js','js/core/gameState.js','js/core/battleSystem.js'])vm.runInContext(read(f),c);
    const m=c.window.SignatureMotion,s=vm.runInContext('GameState',c),b=vm.runInContext('BattleSystem',c),a=vm.runInContext('Animations',c);
    m.event=m.preview=async(kind,data)=>events.push({kind,data});
    a.comicAction=async(attacker,defender,skill)=>m.combat({attacker,defender,skill});
    a.probabilityRoll=()=>{throw Error('unexpected generic probability film');};a.getCardEl=()=>null;a.showHeal=()=>{};
    b.applyDamage=async(_a,d,damage)=>{d.hp-=damage;return {damage};};
    s.init();s.addLog=()=>{};s.phase='battle';s.currentPlayer=1;
    const card=name=>vm.runInContext(`createCharacterInstance(getCharacterByName(${JSON.stringify(name)}))`,c);
    const use=async(actor,index,owner=1,enemy=card('戰士'))=>{
        s.currentPlayer=owner;s[`player${owner}`].battleCard=actor;s[`player${3-owner}`].battleCard=enemy;
        actor.cooldowns[index]=0;await b.useSkill(actor,enemy,index);assert.deepEqual(errors,[]);return enemy;
    };
    return {c,m,s,b,a,card,use,events,rolls:()=>rolls};
}
test('all requested active skills reveal once using actual damage, healing, shield and growth',async()=>{
    for(const [name,index,kind] of [
        ['噬菌體',0,'phageHealth'],['抗生素',0,'antibioticErase'],['菸',0,'cigaretteHarm'],
        ['作弊者',0,'cheaterHack'],['作弊者',1,'cheaterCombo'],['作弊者',2,'cheaterDraw'],
        ['莉安娜',0,'leannaServant'],['莉安娜',1,'leannaCharge'],['莉安娜',2,'leannaDrain'],
        ['艾倫',0,'allenClaw'],['艾倫',1,'allenBlood'],['艾倫',2,'allenReflect'],
        ['達文西',0,'davinciPlan'],['達文西',1,'davinciEra'],['達文西',2,'davinciMona']]){
        const h=setup(),actor=h.card(name);actor.hp=actor.maxHp-5;
        await h.use(actor,index);assert.equal(h.events.length,1,`${name}/${index}`);assert.equal(h.events[0].kind,kind);
        const d=h.events[0].data;
        if(['leannaDrain','allenBlood'].includes(kind)){assert.equal(d.heal,5);assert.equal(d.hp,actor.maxHp);}
        if(kind==='phageHealth'){assert.equal(d.shield,300);assert.equal(d.gain,300);}
        if(kind==='leannaCharge')assert.equal(d.multiplier,2);
        if(kind==='allenReflect'){assert.equal(d.value,150);assert.equal(d.hits,1);}
        if(kind==='davinciEra'){assert.equal(d.hpGain,50);assert.equal(d.atkGain,5);assert.equal(d.maxHp,300);}
    }
});
test('damage scenes retain mitigated, blocked and dodged outcomes; shield never stacks and heals cap',async()=>{
    for(const [name,index] of [['抗生素',0],['菸',0],['作弊者',1],['艾倫',0],['達文西',2]])for(const flag of ['hit','blocked','dodged']){
        const h=setup();h.b.applyDamage=async()=>({damage:flag==='hit'?17:0,[flag]:true});
        await h.use(h.card(name),index);assert.equal(h.events[0].data.damage,flag==='hit'?17:0);assert.equal(h.events[0].data.outcome,flag);
    }
    for(const initial of [300,400]){const h=setup(),a=h.card('噬菌體');a.shield=initial;await h.use(a,0);assert.equal(a.shield,initial);assert.equal(h.events[0].data.gain,0);}
    for(const name of ['莉安娜','艾倫']){const h=setup(),a=h.card(name);await h.use(a,name==='莉安娜'?2:1);assert.equal(h.events[0].data.heal,0);}
    const h=setup(),enemy=h.card('戰士');enemy.statusEffects=[{type:'dodge'},{type:'buff_atk_temp'}];await h.use(h.card('抗生素'),0,1,enemy);assert.equal(h.events[0].data.cleared,2);assert.equal(enemy.statusEffects.length,0);
});
test('Mona Lisa preserves one 60-percent roll and the existing base-ATK failure damage',async()=>{
    for(const [value,success,damage] of [[.59999,true,30],[.6,false,20]]){
        const h=setup(value);await h.use(h.card('達文西'),2);assert.equal(h.rolls(),1);assert.equal(h.events[0].data.success,success);assert.equal(h.events[0].data.damage,damage);
    }
});
test('gambling consumes exactly its original card and relay rolls, with no second reveal and real excess cost',async()=>{
    for(const owner of [1,2]){
        const h=setup(),a=h.card('抽卡時間');let n=0;
        // Each draw uses rarity + selection + relay: five successes and three stops yield eight cards.
        h.c.window.GameRandom=()=>{n++;return n%3!==0?0:n<=15?.39999:.4;};
        h.s[`player${owner}`].unlockedCharacters=['戰士'];
        await h.use(a,2,owner);assert.equal(n,24);assert.equal(h.s[`player${owner}`].standbyCards.length,8);assert.equal(a.hp,200);
        assert.equal(h.events.length,1);assert.equal(h.events[0].kind,'timeGamble');assert.equal(h.events[0].data.selfDamage,30);assert.equal(h.events[0].data.name,Array(8).fill('戰士').join('・'));
        assert.deepEqual(Array.from(h.events[0].data.relays),[true,true,true,true,true,false,false,false]);
        assert.equal(h.events[0].data.initialCount,3);assert.equal(h.events[0].data.chance,40);
    }
});
test('gambling shows every card before its relay decision and waits for the real last card before the recap',async()=>{
    for(const count of [0,3,8]){
        let now=0,id=0,done=false;const timers=new Map(),events=[];
        const c=vm.createContext({window:{GameRandom(){throw Error('no visual rolls');}},document:{createElement(){
            const layer={dataset:{},setAttribute(){},remove(){events.push({state:'removed',at:now});}};
            layer.classList={add(phase){events.push({phase,index:layer.dataset.drawIndex,state:layer.dataset.drawState,at:now});}};return layer;
        },body:{appendChild(){}}},setTimeout(fn,delay){timers.set(++id,{fn,at:now+delay});return id;},clearTimeout(id){timers.delete(id);}});
        for(const f of ['signatureMotion','characterSignatureMotion','signatureStoryboardsV21','signatureStoryboardsV29','signatureStoryboardsV30','signatureStoryboardsV31','signatureStoryboardsV32'])vm.runInContext(read(`js/ui/${f}.js`),c);
        const data={name:Array(count).fill('火車').join('・'),initialCount:3,relays:Array.from({length:count},(_,i)=>i<count-3)};
        const m=c.window.SignatureMotion,pending=m.preview('timeGamble',data).then(()=>done=true);
        for(let n=0;n<100&&!done;n++){
            await Promise.resolve();await Promise.resolve();
            const next=[...timers.entries()].sort((a,b)=>a[1].at-b[1].at)[0];if(next){timers.delete(next[0]);now=next[1].at;next[1].fn();}
        }
        await pending;
        const draws=events.filter(e=>e.phase==='phase-5'),rolls=events.filter(e=>e.phase==='phase-6');
        assert.equal(draws.length,count);assert.equal(rolls.length,count);
        for(let i=0;i<count;i++){
            assert.equal(draws[i].state,'card');assert.equal(rolls[i].state,'judgement');assert.equal(draws[i].index,String(i));assert.equal(rolls[i].index,String(i));
            assert.equal(rolls[i].at-draws[i].at,1500);if(i<count-1)assert.equal(draws[i+1].at-rolls[i].at,1500);
        }
        const recap=events.find(e=>e.phase==='phase-3');assert.equal(recap.state,'summary');
        if(count)assert.ok(recap.at>rolls.at(-1).at);
        assert.ok(events.at(-1).at-recap.at>=3500);assert.equal(timers.size,0);
    }
    const h=setup(),scene=h.m.scenes.timeGamble;
    const html=scene.markup({name:'戰士・魔眼・火車',relays:[false,false,false],initialCount:3});
    assert.match(html,/本張未加抽[\s\S]*還有 2 張待抽/);assert.equal((html.match(/>收手！</g)||[]).length,1);
    const eight=scene.markup({name:Array(8).fill('火車').join('・'),relays:[true,true,true,true,true,false,false,false],initialCount:3});
    assert.equal((eight.match(/本張代價/g)||[]).length,1);assert.equal((eight.match(/>再抽一張！</g)||[]).length,5);
});
test('all twenty complete playback queues dispose their layers before another film starts',async()=>{
    let now=0,id=0,active=0,completed=0,done=false;const timers=new Map(),reveals=[],ends=[];
    const c=vm.createContext({window:{},document:{createElement(){return {dataset:{},setAttribute(){},classList:{add(p){if(p==='phase-3')reveals.push(now);}},remove(){active--;completed++;ends.push(now);}};},body:{appendChild(){assert.equal(active,0);active++;}}},setTimeout(fn,delay){timers.set(++id,{fn,at:now+delay});return id;},clearTimeout(id){timers.delete(id);}});
    for(const f of ['signatureMotion','characterSignatureMotion','signatureStoryboardsV21','signatureStoryboardsV29','signatureStoryboardsV30','signatureStoryboardsV31','signatureStoryboardsV32'])vm.runInContext(read(`js/ui/${f}.js`),c);
    const m=c.window.SignatureMotion,items=c.window.SignatureMotionV29.registry;
    const pending=Promise.all(items.map(i=>m.preview(i.kind,i.data))).then(()=>done=true);
    for(let n=0;n<300&&!done;n++){
        await Promise.resolve();await Promise.resolve();
        const next=[...timers.entries()].sort((a,b)=>a[1].at-b[1].at)[0];
        if(next){timers.delete(next[0]);now=next[1].at;next[1].fn();}
    }
    await pending;assert.equal(completed,20);assert.equal(active,0);assert.equal(timers.size,0);
    for(let i=0;i<20;i++)assert.ok(ends[i]-reveals[i]>=3500);
});
test('redraw, skill draws and death inheritance use the correct owner and actual selected characters',async()=>{
    for(const owner of [1,2]){
        const h=setup(),cheater=h.card('作弊者'),opp=h.s[`player${3-owner}`];
        opp.standbyCards=[h.card('火車'),h.card('魔眼')];opp.unlockedCharacters=['戰士'];await h.use(cheater,0,owner);
        assert.equal(h.events.length,1);assert.equal(h.events[0].data.name,'戰士・戰士');assert.equal(h.events[0].data.beforeCount,2);
        h.events.length=0;opp.standbyCards=[];await h.use(cheater,0,owner);assert.equal(h.events[0].data.name,'');
        const davinci=h.card('達文西');h.s[`player${owner}`].battleCard=davinci;h.s[`player${owner}`].unlockedCharacters=['火車'];h.events.length=0;
        await h.s.processPassive(davinci,'on_death');assert.equal(h.events.length,1);assert.equal(h.events[0].kind,'davinciGenius');assert.equal(h.events[0].data.name,'火車・火車');
    }
});
test('all four passives await their results; cheater checks once at the 10-percent boundary and increments by six',async()=>{
    for(const [random,fatal] of [[.09999,true],[.1,false]]){
        const h=setup(random),a=h.card('作弊者');h.s.player1.battleCard=a;
        let release,finished=false;h.m.event=async(kind,data)=>{h.events.push({kind,data});await new Promise(r=>release=r);};
        const pending=h.s.processPassive(a,'on_turn_start').then(()=>finished=true);await new Promise(setImmediate);
        assert.equal(finished,false);assert.equal(h.rolls(),1);assert.equal(h.events[0].kind,'cheaterService');assert.equal(h.events[0].data.fatal,fatal);
        assert.equal(a.hp===0,fatal);if(!fatal)assert.equal(a.resources.death_chance,16);release();await pending;
    }
    for(const [name,kind] of [['莉安娜','leannaNight'],['艾倫','allenNight']]){
        const h=setup(),a=h.card(name);h.s.player1.battleCard=a;await h.s.processPassive(a,'on_turn_start');assert.equal(h.events[0].kind,kind);assert.equal(h.rolls(),0);
        if(name==='莉安娜')assert.equal(h.events[0].data.atk,52);else assert.equal(h.events[0].data.maxHp,358);
    }
});
test('twenty distinct complete films retain prior scenes, review IDs, safe live text and three seconds for results',()=>{
    const h=setup(),m=h.m;const registry=h.c.window.SignatureMotionV29.registry;
    assert.equal(registry.length,20);assert.equal(new Set(registry.map(i=>i.kind)).size,20);
    for(const item of registry){
        const scene=m.scenes[item.kind],html=scene.markup({...item.data,name:'<script>・火車',target:'<script>'});
        assert.match(html,new RegExp(`data-film="${item.kind}"`));assert.match(html,new RegExp(`data-result="${item.kind}"`));
        assert.doesNotMatch(html,/<script>|v21-stage|v21-result/);assert.ok((scene.duration-scene.cues.at(-1)[0])*1.5>=3500);
        for(const beat of ['入場','蓄勢','主動作','揭示','退場'])assert.ok(item.description.includes(beat));
    }
    for(const f of ['game.html','scratch/signature-gallery.html'])assert.ok(read(f).indexOf('signatureStoryboardsV29.js')>read(f).indexOf('signatureStoryboardsV28.js'));
    assert.match(read('scratch/signature-gallery.html'),/本次新增 20 段/);assert.match(read('scratch/signature-gallery.html'),/neoncard-signature-gallery-review-v2/);
});

