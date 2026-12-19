const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function setup() {
    const events = [], draws = [];
    const animations = { comicAction: async () => {}, drawCards: async (cards, options) => draws.push({cards, options}),
        probabilityRoll: async chance => chance >= 100, reviveEffect: async () => {},
        showHeal() {}, showDamage() {}, getCardEl() { return null; }, screenShake() {}, victory: async () => {} };
    const context = vm.createContext({window: {Animations: animations, SignatureMotion: {event: async (kind,data) => events.push({kind,data})}},
        Animations: animations, console, setTimeout, clearTimeout,
        document: {querySelectorAll: () => [], getElementById: () => null}});
    for (const file of ['js/core/rng.js', ...Array.from({length:6},(_,i)=>`js/data/characters_part${i+1}.js`),
        'js/data/characters.js','js/core/gameState.js','js/core/battleSystem.js']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),context);
    }
    const state=vm.runInContext('GameState',context), battle=vm.runInContext('BattleSystem',context);
    const card=name=>vm.runInContext(`createCharacterInstance(getCharacterByName(${JSON.stringify(name)}))`,context);
    state.init(); state.phase='battle'; state.firstPlayer=1; state.turnCount=1;
    state.player1.battleCard=card('戰士'); state.player2.battleCard=card('戰士');
    return {state,battle,card,context,events,draws,animations};
}

test('李翊Ray第三次大吃只轉換一次，後續技能繼續加攻、恢復且受冷卻和沉默限制',async()=>{
    const h=setup(), ray=h.card('李翊Ray');h.state.player1.battleCard=ray;
    for(let i=1;i<=5;i++) {
        ray.cooldowns[1]=0;
        await h.battle.useSkill(ray,h.state.player2.battleCard,1);
        assert.equal(ray.atk,i<3?30+i*10:60+(i-3)*10);
        if(i===3) {assert.equal(ray.hp,800);ray.hp=650;}
        if(i===4) assert.equal(ray.hp,750,'第四次按正常治療，不能再直接設800');
    }
    assert.equal(ray.resources.eat_count,5);
    assert.equal(ray.resources.skill_count_大吃一頓,5);
    assert.equal(await h.battle.useSkill(ray,h.state.player2.battleCard,1),false);
    ray.cooldowns[1]=0;ray.statusEffects.push({type:'silence',turns:1});
    assert.equal(await h.battle.useSkill(ray,h.state.player2.battleCard,1),false);
    assert.equal(ray.atk,80);
});

test('阿共陰謀零冷卻且黑筆閃避資料確實60%',async()=>{
    const h=setup(), gong=h.card('阿共');h.state.player1.battleCard=gong;
    assert.equal(gong.skills[0].cd,0);
    await h.battle.useSkill(gong,h.state.player2.battleCard,0);
    gong.hp=1000;await h.state.endTurn();await h.state.endTurn();
    assert.equal(gong.cooldowns[0],0);
    assert.equal(await h.battle.useSkill(gong,h.state.player2.battleCard,0),true);
    const pen=h.card('黑筆');assert.equal(pen.passive.effect.chance,60);
    assert.equal(h.battle.getDodgeChance(pen),60);
});

test('教學醫生治療受上限限制時，紀錄與浮字顯示實際恢復量',async()=>{
    const h=setup(), doctor=h.card('醫生'), heals=[];
    h.state.player1.battleCard=doctor;doctor.hp=90;
    h.animations.showHeal=(_element,amount)=>heals.push(amount);
    await h.battle.useSkill(doctor,h.state.player2.battleCard,0);
    assert.equal(doctor.hp,100);
    assert.deepEqual(heals,[10]);
    assert.ok(h.state.battleLog.some(entry=>entry.message==='醫生 恢復 10 HP'));
});

test('冥王星依目前回合恢復HP與成長ATK，不增加生命上限',async()=>{
    const h=setup(), pluto=h.card('冥王星');h.state.player1.battleCard=pluto;
    pluto.hp=10;h.state.turnCount=5;
    await h.state.processStartOfTurn();
    assert.equal(pluto.hp,20);assert.equal(pluto.atk,16);assert.equal(pluto.maxHp,50);
    pluto.hp=49;h.state.turnCount=8;await h.state.processStartOfTurn();
    assert.equal(pluto.hp,50);assert.equal(pluto.atk,25.6);
});

test('備戰狀態每個所屬回合計算一次，持續傷害可殺死、復活與觸發抽牌',async()=>{
    for(const owner of ['player1','player2']) {
        const h=setup(), reserve=h.card('戰士'), undead=h.card('不死者'), king=h.card('骷髏王');
        h.state.currentPlayer=owner==='player1'?1:2;
        h.state[owner].unlockedCharacters=['戰士'];
        reserve.hp=50;reserve.atk=27;reserve.statusEffects=[{type:'silence',turns:2},{type:'poison',damage:7,turns:2},{type:'buff_atk_temp',value:7,turns:1}];
        undead.hp=3;undead.statusEffects=[{type:'poison',damage:5,turns:1}];
        king.hp=3;king.statusEffects=[{type:'burn',damage:5,turns:1}];
        h.state[owner].standbyCards=[reserve,undead,king];
        await h.state.endTurn();
        assert.equal(reserve.hp,43);assert.equal(reserve.atk,20);assert.equal(reserve.statusEffects[0].turns,1);
        assert.ok(!h.state[owner].standbyCards.includes(undead));
        assert.ok(h.state[owner].standbyCards.includes(king));assert.equal(king.hp,30);
        assert.equal(h.draws.length,1,'備戰不死者死亡仍抽牌');
        await h.state.endTurn();assert.equal(reserve.hp,43,'對手回合不能再扣一次');
        await h.state.endTurn();assert.equal(reserve.hp,36);assert.equal(reserve.statusEffects.length,0);
    }
});

test('包牌俠每兩個上場回合偷麻將俠備戰的實際物件，不自增包牌或複製、重抽',async()=>{
    for(const owner of ['player1','player2']) {
        const h=setup(), bao=h.card('包牌俠'), other=owner==='player1'?'player2':'player1';
        h.state[owner].battleCard=bao;h.state[other].battleCard=h.card('麻將俠');
        const stolen=h.card('赫特');stolen.hp=123;stolen.cooldowns[0]=2;
        h.state[other].standbyCards=[stolen];h.context.window.GameRandom=()=>0;
        await h.state.processPassive(bao,'on_turn_start');assert.equal(h.draws.length,0);
        await h.state.processPassive(bao,'on_turn_start');
        assert.equal(h.state[owner].standbyCards[0],stolen);assert.equal(stolen.hp,123);assert.equal(stolen.cooldowns[0],2);
        assert.equal(h.state[other].standbyCards.length,0);assert.equal(bao.resources.bao,0);
        assert.equal(h.draws.length,1);assert.equal(h.draws[0].cards[0],stolen);
        await h.state.processPassive(bao,'on_turn_start');await h.state.processPassive(bao,'on_turn_start');
        assert.equal(h.draws.length,1,'空備戰不消耗亂數或虛構抽牌');
        h.state[other].battleCard=h.card('戰士');
        h.state[other].standbyCards=[h.card('醫生')];
        await h.state.processPassive(bao,'on_turn_start');await h.state.processPassive(bao,'on_turn_start');
        assert.equal(h.draws.length,1,'沒有麻將俠不偷牌');
    }
});

test('備戰與前鋒在同一回合死亡時先清掉備戰，線上前鋒只交由所屬端選替補',async()=>{
    for(const isHost of [true,false]){
        const h=setup(),front=h.card('戰士'),reserve=h.card('醫生'),deadReserve=h.card('戰士');
        h.state.mode='online';h.state.player1.battleCard=front;
        front.hp=5;front.statusEffects=[{type:'poison',damage:10,turns:1}];
        deadReserve.hp=5;deadReserve.statusEffects=[{type:'poison',damage:10,turns:1}];
        h.state.player1.standbyCards=[deadReserve,reserve];
        h.context.NetManager={isHost};let local=0,remote=0;
        const replace=()=>{assert.deepEqual(h.state.player1.standbyCards.map(c=>c.name),['醫生']);h.state.player1.battleCard=h.state.player1.standbyCards.shift();};
        h.context.window.promptReplacement=async()=>{local++;replace();};
        h.context.window.waitForRemoteReplacement=async()=>{remote++;replace();};
        await h.state.endTurn();
        assert.equal(local,isHost?1:0);assert.equal(remote,isHost?0:1);assert.equal(h.state.player1.battleCard,reserve);
    }
});
