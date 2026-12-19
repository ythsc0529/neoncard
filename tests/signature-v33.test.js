const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const films=['signatureMotion','characterSignatureMotion',...Array.from({length:34},(_,i)=>i+2).filter(i=>fs.existsSync(path.join(__dirname,`../js/ui/signatureStoryboardsV${i}.js`))).map(i=>`signatureStoryboardsV${i}`)];
function setup(){
    const events=[],draws=[];
    const a={comicAction:async()=>{},showDamage:async()=>{},showHeal(){},showShield(){},getCardEl(){return null;},showSkillName:async()=>{},reviveEffect:async()=>{},
        probabilityRoll:()=>{throw Error('dedicated result must use only the gameplay roll');},
        drawCards:async(cards,options={})=>{
            draws.push({cards,options});
            const kind=options.scene||c.window.SignatureMotion.cardRevealKind(options.source,options.skill);
            if(kind)await c.window.SignatureMotion.event(kind,{...options.data,name:cards.map(card=>card.name).join('・')});
        }};
    const c=vm.createContext({window:{Animations:a},Animations:a,setTimeout,clearTimeout,console:{log(){},warn(){},error:console.error},
        document:{querySelectorAll:()=>[],getElementById:()=>null}});
    for(const file of ['js/core/rng.js',...Array.from({length:6},(_,i)=>`js/data/characters_part${i+1}.js`),'js/data/characters.js','js/core/gameState.js','js/core/battleSystem.js',...films.map(f=>`js/ui/${f}.js`)]) vm.runInContext(read(file),c);
    const m=c.window.SignatureMotion;
    m.event=async(kind,data)=>events.push({kind,data});
    const state=vm.runInContext('GameState',c),battle=vm.runInContext('BattleSystem',c);
    const card=name=>vm.runInContext(`createCharacterInstance(getCharacterByName(${JSON.stringify(name)}))`,c);
    state.init();state.phase='battle';state.turnCount=1;state.firstPlayer=1;
    const use=async(name,index,owner=1)=>{
        state.currentPlayer=owner;const actor=card(name),defender=card('戰士');defender.hp=defender.maxHp=1000;
        state[`player${owner}`].battleCard=actor;state[`player${3-owner}`].battleCard=defender;
        await battle.useSkill(actor,defender,index);return {actor,defender};
    };
    return {c,state,battle,card,use,m,events,draws,a};
}

test('18 directed films replace only requested scenes, preserve old routes and escape all supplied names',()=>{
    const h=setup(),m=h.m,registry=h.c.window.SignatureMotionV33.registry;
    assert.equal(registry.length,18);assert.equal(new Set(registry.map(i=>i.kind)).size,18);
    for(const item of registry){
        assert.match(item.description,/入場：.*蓄勢：.*主動作：.*揭示：.*退場：/);
        const scene=m.scenes[item.kind],html=scene.markup({...item.data,target:'<script>',name:'<script>'});
        assert.match(html,new RegExp(`data-film="${item.kind}"`));
        assert.match(html,new RegExp(`data-result="${item.kind}"`));
        assert.doesNotMatch(html,/<script>|v21-stage|v21-result|r29-canvas/);
        assert.ok((scene.duration-scene.cues.at(-1)[0])*1.5>=3500,item.kind);
    }
    assert.equal(h.card('UR卡').passive,null);
    assert.equal(m.cardRevealKind({name:'莫那魯道'},{name:'上吊'}),'v10MonaSacrifice');
    assert.equal(m.cardRevealKind({name:'阿福'},{name:'呼叫增援'}),'alfred');
    for(const file of ['game.html','scratch/signature-gallery.html']) {
        const html=read(file);assert.ok(html.indexOf('signatureStoryboardsV33.js')>html.indexOf('signatureStoryboardsV32.js'));
        assert.match(html,/signature-storyboards-v33.css/);
    }
});

test('all active abilities route resolved values and actual drawn cards for either owner',async()=>{
    const skills=[['不死者',1,'v10Erosion'],['骷髏王',0,'kingCommand'],['骷髏王',1,'kingCurse'],['骷髏王',2,'kingAbsorb'],
        ['UR卡',0,'urWhale'],['UR卡',1,'urImpossible'],['UR卡',2,'urPrint'],['莫那魯道',0,'monaStrike'],['莫那魯道',1,'monaRun'],['莫那魯道',2,'v10MonaSacrifice'],
        ['足球',0,'soccerKick'],['庫裡面',0,'v10Curry'],['包牌俠',0,'baoFalseWin'],['包牌俠',1,'baoSelfDraw'],['包牌俠',2,'baoWrongHand']];
    for(const owner of [1,2])for(const [name,index,kind] of skills){
        const h=setup();h.c.window.GameRandom=()=>0;
        const {actor,defender}=await h.use(name,index,owner);
        assert.equal(h.events.filter(event=>event.kind===kind).length,1,`${name}/${index}/${owner}`);
        for(const draw of h.draws) for(const card of draw.cards)assert.ok(h.state[`player${owner}`].standbyCards.includes(card));
        if(name==='莫那魯道'&&index===0){
            assert.deepEqual(h.events.map(i=>i.kind),['monaStrike','monaHatred']);assert.equal(actor.atk,40);
        }
        if(kind==='v10Curry'){assert.equal(h.events[0].data.damage,45);assert.equal(h.events[0].data.shieldGain,25);assert.equal(actor.shield,25);}
        if(kind==='urWhale'){assert.equal(h.events[0].data.damage,250);assert.equal(defender.hp,750);}
        if(kind==='urPrint'){assert.equal(h.events[0].data.damage,100);assert.equal(h.events[0].data.name,actor.skills[2].effect.targets[0]);assert.equal(defender.hp,900);}
        if(kind==='baoWrongHand')assert.equal(h.events[0].data.bao,1);
        if(kind==='kingAbsorb'){assert.equal(defender.hp,1000);assert.equal(h.events[0].data.mult,1.25);}
    }
});

test('probability skills use one real roll, misses show zero; block/dodge preserve successful passives',async()=>{
    for(const [name,index,kind,chance]of [['庫裡面',0,'v10Curry',70],['包牌俠',1,'baoSelfDraw',80]]){
        for(const [roll,success]of [[0,true],[(chance-1)/100,true],[chance/100,false],[.99,false]]){
            const h=setup();let count=0;h.c.window.GameRandom=()=>{count++;return roll;};
            const {actor}=await h.use(name,index);
            assert.equal(count,1);assert.equal(h.events[0].kind,kind);assert.equal(h.events[0].data.success,success);
            assert.equal(name==='庫裡面'?actor.shield:actor.resources.bao,success?(name==='庫裡面'?25:1):0);
        }
        for(const [outcome,status]of [['blocked',{type:'immunity',hits:1}],['dodged',{type:'dodge',hits:1,chance:100}]]){
            const h=setup();h.c.window.GameRandom=()=>0;
            h.a.probabilityRoll=async()=>true;
            const actor=h.card(name),defender=h.card('戰士');defender.statusEffects.push(status);
            h.state.player1.battleCard=actor;h.state.player2.battleCard=defender;
            await h.battle.useSkill(actor,defender,index);
            assert.equal(h.events[0].data.damage,0);assert.equal(h.events[0].data.outcome,outcome);
            assert.equal(name==='庫裡面'?actor.shield:actor.resources.bao,name==='庫裡面'?25:1);
        }
    }
});

test('king revival consumes one roll when needed and waits for the result before death removal',async()=>{
    for(const [chance,roll,success]of [[100,.99,true],[90,.899,true],[90,.9,false],[40,.399,true],[40,.4,false]]){
        const h=setup(),king=h.card('骷髏王');h.state.player1.battleCard=king;king.hp=0;king.resources.revive_chance_current=chance;
        let rolls=0;h.c.window.GameRandom=()=>{rolls++;return roll;};
        let release,finished=false;
        h.m.event=(kind,data)=>{h.events.push({kind,data});return new Promise(resolve=>release=resolve);};
        const pending=h.state.handleDeath('player1').then(result=>{finished=true;return result;});
        await new Promise(setImmediate);assert.equal(finished,false);assert.equal(h.events[0].kind,'kingResistance');
        release();assert.equal(await pending,!success);assert.equal(rolls,chance===100?0:1);
        assert.equal(h.state.player1.battleCard===king,success);assert.equal(h.events[0].data.success,success);
        if(success)assert.equal(king.resources.revive_chance_current,Math.max(40,chance-10));
    }
});

test('UR loop reveals exactly its resolved sequence once and only common results continue',async()=>{
    const h=setup(),ur=h.card('UR卡');h.state.player1.battleCard=ur;h.state.player2.battleCard=h.card('戰士');
    const sequence=['戰士','醫生','赫特'];let index=0;
    h.c.sequence=sequence;
    vm.runInContext('drawRandomCharacter=()=>getCharacterByName(sequence.shift())',h.c);
    await h.battle.useSkill(ur,h.state.player2.battleCard,1);
    assert.equal(h.events.length,1);assert.equal(h.events[0].kind,'urImpossible');assert.equal(h.events[0].data.name,'戰士・醫生・赫特');
    assert.equal(h.draws.length,1);assert.equal(h.draws[0].cards.length,3);
    const timeline=h.m.scenes.urImpossible.timeline(h.events[0].data);
    assert.deepEqual(Array.from(timeline.cues.filter(c=>c[2]?.drawIndex>=0),c=>c[2].drawIndex),[0,1,2]);
    assert.ok((timeline.duration-timeline.cues.at(-1)[0])*1.5>=3500);
});

test('bao sixth skill reveals its own result before fatal passive; ordinary turns do not add bao',async()=>{
    const h=setup(),bao=h.card('包牌俠');bao.resources.bao=5;
    h.state.player1.battleCard=bao;h.state.player2.battleCard=h.card('戰士');
    await h.battle.useSkill(bao,h.state.player2.battleCard,0);
    assert.equal(bao.hp,0);assert.equal(bao.resources.bao,6);
    assert.deepEqual(h.events.map(i=>i.kind),['baoFalseWin','baoLimit']);assert.equal(h.events[1].data.fatal,true);
});

test('reviewed second direction replaces exactly twelve scenes and keeps existing review identities',()=>{
    const h=setup();
    const expected=['kingCurse','kingAbsorb','kingResistance','urWhale','urImpossible','urPrint','monaStrike','monaRun','monaHatred','baoFalseWin','baoSelfDraw','baoLimit'];
    assert.deepEqual(Array.from(h.c.window.SignatureMotionV34.kinds),expected);
    for(const kind of expected){
        const item=h.c.window.SignatureMotionV33.registry.find(item=>item.kind===kind);
        assert.equal(item.description,h.c.window.SignatureMotionV35.descriptions[kind]||h.c.window.SignatureMotionV34.descriptions[kind]);
        assert.match(h.m.scenes[kind].markup(item.data),/class="(?:v34|n35)-film/);
    }
    for(const kind of ['v10Erosion','kingCommand','v10MonaSacrifice','soccerKick'])assert.match(h.m.scenes[kind].markup({}),/class="n33-film/);
    assert.match(h.m.scenes.baoLimit.markup({fatal:true,bao:6}),/v34-limit-enclosure/);
    assert.doesNotMatch(h.m.scenes.baoLimit.markup({fatal:true,bao:6}),/v34-limit-stolen/);
    for(const file of ['game.html','scratch/signature-gallery.html']){
        const html=read(file);assert.ok(html.indexOf('signatureStoryboardsV34.js')>html.indexOf('signatureStoryboardsV33.js'));
        assert.match(html,/signature-storyboards-v34.css/);
    }
});

test('basketball paints in front of the board and inside the rim; wrong hand visibly has fifteen tiles and one vacancy',()=>{
    const h=setup(),shot=h.m.scenes.v10Curry.markup({success:true}),hand=h.m.scenes.baoWrongHand.markup({name:'火車'});
    assert.ok(shot.indexOf('n33-curry-backboard')<shot.indexOf('n33-curry-ball'));
    assert.ok(shot.indexOf('n33-curry-rear-rim')<shot.indexOf('n33-curry-ball'));
    assert.ok(shot.indexOf('n33-curry-hoop-front')<shot.indexOf('n35-curry-flight'));
    assert.ok(shot.indexOf('n35-curry-flight')<shot.indexOf('n33-curry-ball'));
    assert.equal((shot.match(/class="n33-curry-ball"/g)||[]).length,1);
    assert.equal((hand.match(/class="n33-wronghand-tile"/g)||[]).length,15);
    assert.equal((hand.match(/class="n33-wronghand-missing"/g)||[]).length,1);
    assert.match(hand,/15 張／應有 16 張 · 少 1 張/);
});

test('third review keeps six redesigned routes and visibly tears both packet halves before releasing each actual card',()=>{
    const h=setup(),v=h.c.window.SignatureMotionV35;
    assert.deepEqual(Array.from(v.kinds),['kingCurse','kingResistance','urWhale','urPrint','monaStrike','monaRun']);
    assert.deepEqual(Array.from(v.detailKinds),['v10Curry','urImpossible']);
    for(const kind of v.kinds)assert.match(h.m.scenes[kind].markup({}),/class="n35-film/);
    for(const kind of ['kingAbsorb','monaHatred','baoFalseWin','baoSelfDraw','baoLimit'])assert.match(h.m.scenes[kind].markup({}),/class="v34-film/);
    const packets=h.m.scenes.urImpossible.markup({name:'戰士・醫生・赫特'});
    for(const part of ['n35-pack-left','n35-pack-right','n35-pack-topstrip'])assert.equal((packets.match(new RegExp(`class="[^"]*${part}[^"]*"`,'g'))||[]).length,3);
    assert.doesNotMatch(packets,/<div class="v34-wrapper"/);
    assert.match(packets,/animation:n35-card-release \.65s \.85s both/);
    assert.match(h.m.scenes.urWhale.markup({}),/n35-banknote-17/);
    assert.match(h.m.scenes.kingResistance.markup({success:false}),/data-success="false"/);
    for(const file of ['game.html','scratch/signature-gallery.html']){
        const html=read(file);assert.ok(html.indexOf('signatureStoryboardsV35.js')>html.indexOf('signatureStoryboardsV34.js'));
        assert.match(html,/signature-storyboards-v35.css/);
    }
});
