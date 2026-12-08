const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');

function setup(owner=1) {
    let random=0.99, queue=[];
    const errors=[],draws=[],chances=[];
    const animations=new Proxy({comicAction:async()=>{},probabilityRoll:async chance=>{chances.push(chance);return next()*100<chance;},
        showRandomNumber:async(min,max)=>Math.floor(next()*(max-min+1))+min,drawCards:async cards=>draws.push(cards),getCardEl:()=>null},
        {get:(object,key)=>object[key] || (()=>{})});
    const next=()=>queue.length?queue.shift():random;
    const c=vm.createContext({window:{GameRandom:next,Animations:animations},Animations:animations,
        console:{log(){},warn(){},error(...args){errors.push(args);}},
        document:{querySelectorAll:()=>[],getElementById:()=>null},setTimeout:fn=>{fn();return 1;},clearTimeout(){}});
    for(let part=1;part<=6;part++) vm.runInContext(read(`js/data/characters_part${part}.js`),c);
    for(const f of ['js/data/characters.js','js/core/gameState.js','js/core/battleSystem.js']) vm.runInContext(read(f),c);
    const state=vm.runInContext('GameState',c),battle=vm.runInContext('BattleSystem',c);
    state.init();state.currentPlayer=owner;state.turnCount=1;state.phase='battle';
    const card=name=>vm.runInContext(`createCharacterInstance(getCharacterByName(${JSON.stringify(name)}))`,c);
    const use=async(actor,index,enemy=card('戰士'))=>{
        state[owner===1?'player1':'player2'].battleCard=actor;state[owner===1?'player2':'player1'].battleCard=enemy;
        actor.cooldowns[index]=0;const result=await battle.useSkill(actor,enemy,index);assert.deepEqual(errors,[]);return {enemy,result};
    };
    return {c,state,battle,card,use,draws,chances,errors,roll:(value,...values)=>{random=value;queue=values;},
        own:()=>state[owner===1?'player1':'player2'],enemy:()=>state[owner===1?'player2':'player1']};
}

test('角色保持原本304個ID，舊名稱與收藏仍指向相同角色，不加入新角色',()=>{
    const h=setup();
    assert.equal(vm.runInContext('ALL_CHARACTERS.length',h.c),304);
    assert.equal(vm.runInContext('new Set(ALL_CHARACTERS.map(c=>c.id)).size',h.c),304);
    assert.equal(vm.runInContext('new Set(ALL_CHARACTERS.map(c=>c.name)).size',h.c),304);
    assert.equal(h.card('綠褲子').name,'瘋伊');assert.equal(h.card('科比布萊恩特').id,180);
    const profile=vm.runInContext("normalizeCharacterProfile({unlockedCharacters:['綠褲子','瘋伊','轟狼']})",h.c);
    assert.deepEqual(Array.from(profile.unlockedCharacters),['瘋伊','孤狼']);
    assert.equal(vm.runInContext("drawRandomCharacter('LEGENDARY',['綠褲子']).name",h.c),'瘋伊');
    assert.equal(h.card('庫克').hp,200);assert.equal(h.card('史詩抽卡員').id,36);assert.equal(h.card('抽卡員').id,23);
});

test('小圓盾、僕從與李軍服的新複合技能同時結算傷害、治療與護盾',async()=>{
    const h=setup(),shield=h.card('小圓盾');shield.hp=100;
    await h.use(shield,0);assert.equal(shield.hp,110);assert.equal(shield.statusEffects[0].value,5);
    const result=await h.use(shield,1);assert.equal(shield.hp,60);assert.equal(result.enemy.hp,65);
    const servant=h.card('僕從');servant.hp=50;const r=await h.use(servant,0);assert.equal(servant.hp,60);assert.equal(r.enemy.hp,80);
    const li=h.card('李軍服');li.hp=100;await h.use(li,2);assert.equal(li.hp,150);assert.equal(li.shield,10);assert.equal(li.rarity,'EPIC');
});

test('小混混永久加攻、蘇賽德不自殺、夏天與你永久1.8倍，廚師以食物乘攻擊再乘2',async()=>{
    const h=setup(),gang=h.card('小混混');await h.use(gang,0);assert.equal(gang.atk,35);assert.equal(gang.shield,0);
    const suicide=h.card('蘇賽德');await h.use(suicide,0);assert.equal(suicide.hp,80);
    const summer=h.card('夏天與你');await h.use(summer,1);assert.equal(summer.atk,63);assert.equal(summer.nextAttackMult,undefined);
    const chef=h.card('廚師');chef.resources.food=3;const r=await h.use(chef,0);assert.equal(r.enemy.hp,-50);
});

test('隨便你重設數值上下界；永久隨便只在實際施放時判定且失敗消耗冷卻',async()=>{
    const h=setup(),a=h.card('隨便你'),enemy=h.card('戰士');h.roll(0);await h.use(a,0,enemy);assert.equal(enemy.hp,10);assert.equal(enemy.atk,1);
    h.roll(.9999);await h.use(a,0,enemy);assert.equal(enemy.hp,300);assert.equal(enemy.atk,20);assert.equal(enemy.maxHp,300);
    await h.use(a,1,enemy);assert.equal(enemy.statusEffects.find(e=>e.type==='silence').turns,2);
    enemy.statusEffects=enemy.statusEffects.filter(e=>e.type!=='silence');h.roll(0);
    const before=a.hp;await h.use(enemy,0,a);assert.equal(a.hp,before);assert.equal(enemy.cooldowns[0],2);
});

test('聖女免疫狀態和降攻，但仍受到正常傷害；臭臭永久降攻不疊加',async()=>{
    const h=setup(),saint=h.card('聖女'),eye=h.card('魔眼');
    await h.use(eye,0,saint);assert.equal(saint.statusEffects.length,0);
    const bully=h.card('城之內');await h.use(bully,1,saint);assert.equal(saint.atk,40);
    const hp=saint.hp;await h.use(h.card('戰士'),0,saint);assert.equal(saint.hp,hp-30);
    const stink=h.card('臭臭'),enemy=h.card('魔眼');await h.use(stink,0,enemy);assert.equal(enemy.atk,30);
    await h.use(stink,0,enemy);assert.equal(enemy.atk,30);h.state.processStatusEffects(enemy);assert.equal(enemy.atk,30);
});

test('法特18%復活法陣與無意義自殺抽牌各執行一次',async()=>{
    const h=setup(),fat=h.card('法特');h.roll(.1799);await h.use(fat,1);assert.equal(fat.hp,500);
    h.roll(.18);await h.use(fat,1);assert.equal(fat.hp,0);
    const none=h.card('無意義');await h.use(none,0);assert.equal(none.hp,0);assert.equal(h.own().standbyCards.length,1);assert.equal(h.draws.length,1);
});

test('結膜炎四回合傷害可堆疊且抗藥性回滿；足球永久傷害可堆疊',async()=>{
    const h=setup(),a=h.card('結膜炎'),enemy=h.card('魔眼');
    await h.use(a,0,enemy);await h.use(a,0,enemy);assert.equal(enemy.statusEffects.length,2);assert.equal(enemy.statusEffects[0].turns,4);
    h.state.processStatusEffects(enemy);assert.equal(enemy.hp,260);a.hp=1;await h.use(a,1);assert.equal(a.hp,200);
    const soccer=h.card('足球');enemy.statusEffects=[];await h.use(soccer,0,enemy);await h.use(soccer,0,enemy);
    h.state.processStatusEffects(enemy);assert.equal(enemy.hp,250);assert.equal(enemy.statusEffects.length,2);
});

test('體育生必定召喚一般球；大吉和吸血鬼召喚機率逐次累積',async()=>{
    const h=setup(),sport=h.card('體育生');await h.use(sport,0);assert.equal(h.own().standbyCards.length,1);assert.equal(h.own().standbyCards[0].rarity,'COMMON');
    const lucky=h.card('大吉');await h.use(lucky,0);await h.use(lucky,0);assert.deepEqual(h.chances.slice(-2),[5,7]);
    const vampire=h.card('吸血鬼');await h.use(vampire,0);await h.use(vampire,1);assert.equal(h.chances.at(-1),7);
});

test('史詩每次只獲得一個隨機能力，數值是10攻擊或30生命',async()=>{
    const h=setup(),a=h.card('史詩');h.roll(0);await h.use(a,0);assert.equal(a.atk,50);
    a.hp=100;h.roll(.25);await h.use(a,0);assert.equal(a.hp,130);
});

test('垃圾第一次100%閃避，三倍成長後機率依成功次數下降8%',async()=>{
    const h=setup(),a=h.card('垃圾'),enemy=h.card('戰士');h.roll(0);
    assert.equal(h.battle.getDodgeChance(a),100);await h.battle.applyDamage(enemy,a,20);
    assert.equal(a.hp,3);assert.equal(a.maxHp,3);assert.equal(a.atk,3);assert.equal(h.battle.getDodgeChance(a),92);
    await h.battle.applyDamage(enemy,a,20);assert.equal(h.battle.getDodgeChance(a),84);assert.equal(a.atk,9);
});

test('亞克升階只有資源足夠才消耗、自殺與召喚，第三和第四階新消耗為6與10',async()=>{
    for(const owner of [1,2])for(const [name,index,cost,target] of [['亞克-I',1,2,'亞克-II'],['亞克-II',1,3,'亞克-III'],['亞克-III',2,6,'亞克-VI'],['亞克-VI',2,10,'亞克-V']]){
        const h=setup(owner),a=h.card(name);a.resources.upgrade=cost-1;await h.use(a,index);assert.ok(a.hp>0);assert.equal(h.own().standbyCards.length,0);
        a.resources.upgrade=cost;await h.use(a,index);assert.equal(a.hp,0);assert.equal(a.resources.upgrade,0);assert.equal(h.own().standbyCards[0].name,target);assert.equal(h.draws.length,1);
    }
});

test('機器之神初始4攻擊，技能及回合齒輪成長後同步為4倍齒輪',async()=>{
    const h=setup(),a=h.card('機器之神');assert.equal(a.atk,4);await h.use(a,0);assert.equal(a.resources.gear,2);assert.equal(a.atk,8);
    h.state.turnCount=2;await h.state.processTurnIntervalPassives(a);assert.equal(a.resources.gear,3);assert.equal(a.atk,12);
});

test('小資刷新冷卻限兩次且炫耀閃避不再延長',async()=>{
    const h=setup(),a=h.card('小資');
    for(let n=1;n<=9;n++){await h.use(a,0);if(n===3||n===6)assert.equal(a.cooldowns[0],0);}
    assert.equal(a.resources.refresh_count,2);assert.equal(a.cooldowns[0],6);
    a.statusEffects=a.statusEffects.slice(-1);h.roll(0);await h.battle.applyDamage(h.card('戰士'),a,30);assert.equal(a.statusEffects[0].turns,2);
});

test('K型只在回合結束以30%召喚L型；L型不變回且有4段10傷害',async()=>{
    for(const owner of [1,2]){
        const h=setup(owner),a=h.card('K型戰機');h.own().battleCard=a;h.roll(.2999);await h.state.processPassive(a,'on_turn_end');
        assert.equal(a.name,'K型戰機');assert.equal(h.own().standbyCards[0].name,'L型戰機');assert.equal(h.enemy().standbyCards.length,0);
        const l=h.own().standbyCards[0];assert.equal(l.passive,null);const r=await h.use(l,0);assert.equal(r.enemy.hp,60);
    }
});

test('教宗無神論降攻25、給目標150盾與兩回合沉默，不重複堆疊',async()=>{
    const h=setup(),a=h.card('教宗'),enemy=h.card('魔眼');await h.use(a,0,enemy);assert.equal(enemy.atk,25);assert.equal(enemy.shield,150);
    await h.use(a,0,enemy);assert.equal(enemy.atk,25);assert.equal(enemy.shield,150);assert.equal(enemy.statusEffects.filter(e=>e.type==='silence').length,1);
    h.state.processStatusEffects(enemy);h.state.processStatusEffects(enemy);assert.equal(enemy.atk,50);assert.equal(enemy.statusEffects.length,0);
});

test('海軍請求支援每次增2%，成功後永久停用該技能',async()=>{
    const h=setup(),a=h.card('海軍');await h.use(a,1);await h.use(a,1);assert.deepEqual(h.chances,[10,12]);
    h.roll(0);await h.use(a,1);assert.equal(h.own().standbyCards[0].name,'海軍上將');const r=await h.use(a,1);assert.equal(r.result,false);assert.equal(h.own().standbyCards.length,1);
});

test('改造人12段必定造成傷害，清除閃避成功刷新，下一次普攻三段',async()=>{
    const h=setup(),a=h.card('改造人'),enemy=h.card('魔眼');enemy.hp=1000;enemy.maxHp=1000;
    await h.use(a,0,enemy);assert.equal(enemy.hp,880);assert.equal(h.chances.length,0);
    enemy.resources.dodge=50;await h.use(a,1,enemy);assert.equal(a.cooldowns[1],0);assert.equal(h.battle.getDodgeChance(enemy),0);
    await h.use(a,1,enemy);assert.equal(a.cooldowns[1],100);
    await h.use(a,2,enemy);await h.battle.normalAttack(a,enemy);assert.equal(enemy.hp,760);await h.battle.normalAttack(a,enemy);assert.equal(enemy.hp,720);
});

test('塔盾手60%減傷上限、黃蓋無30上限、太陽回血上限50',async()=>{
    const h=setup(),tower=h.card('塔盾手');for(let n=0;n<20;n++)await h.use(tower,1);assert.equal(tower.resources.defense_stacks,60);
    const huang=h.card('黃蓋');huang.hp=10;await h.state.processPassive(huang,'passive');assert.equal(huang.atk,88);
    const sun=h.card('太陽');sun.hp=1;h.state.turnCount=100;await h.state.processPassive(sun,'on_turn_start');assert.equal(sun.hp,51);
});

test('虎式坦克攻擊只累積損壞率，在自己回合開始判定；作弊者普攻仍為30',async()=>{
    const h=setup(),tank=h.card('虎式坦克');h.roll(0);await h.state.processPassive(tank,'on_attack');assert.equal(tank.resources.wear_chance,5);assert.equal(tank.resources.broken,false);
    await h.state.processPassive(tank,'on_turn_start');assert.equal(tank.resources.broken,true);assert.equal(tank.atk,30);
    const cheat=h.card('作弊者'),enemy=h.card('戰士');assert.equal(cheat.atk,99);await h.battle.normalAttack(cheat,enemy);assert.equal(enemy.hp,70);
});

test('很亮的魚回合100不能施放，負計算傷害不會治療；新抽牌賭博逐張判定並按超額張數扣血',async()=>{
    const h=setup(),fish=h.card('很亮的魚');h.state.turnCount=100;const r=await h.use(fish,2);assert.equal(r.result,false);
    h.state.turnCount=50;h.roll(0);const hit=await h.use(fish,2);assert.equal(hit.enemy.hp,100);
    const a=h.card('抽卡時間');h.roll(.99);await h.use(a,2);assert.equal(h.own().standbyCards.length,3);assert.equal(a.hp,230);assert.equal(h.draws.length,1);
});

test('扁佛狹高科技必定減傷90%，開發者的初始隨機攻擊不會抹掉永久加倍',async()=>{
    const h=setup(),bat=h.card('扁佛狹'),enemy=h.card('戰士');await h.use(bat,0,enemy);assert.equal(h.chances.at(-1),100);
    await h.battle.applyDamage(enemy,bat,100);assert.equal(bat.hp,240);
    h.roll(.5);const developer=h.card('開發者'),base=developer.atk;await h.use(developer,2);h.roll(0);
    const target=h.card('戰士');target.hp=1000;target.maxHp=1000;
    await h.battle.normalAttack(developer,target);assert.equal(1000-target.hp,base*2);
});

test('橘子每三次結果增35最大生命，英國紳士有兩次減傷，莫那魯道只在人頭成功施放後加攻',async()=>{
    const h=setup(),orange=h.card('橘子');for(let n=0;n<3;n++)await h.use(orange,0);assert.equal(orange.maxHp,285);
    const gentleman=h.card('英國紳士');await h.use(gentleman,0);assert.equal(gentleman.statusEffects[0].hits,2);
    const hunter=h.card('莫那魯道');await h.use(hunter,1);assert.equal(hunter.atk,30);await h.use(hunter,0);assert.equal(hunter.atk,40);
});

test('E人血怒每損失10生命只加4攻，自傷可觸發且保留技能的額外加攻',async()=>{
    const h=setup(),a=h.card('E人'),enemy=h.card('戰士');await h.battle.applyDamage(enemy,a,25);
    assert.equal(a.atk,18);assert.equal(a.resources.missing_hp_bonus,8);
    await h.battle.applyDamage(enemy,a,5);assert.equal(a.atk,22);
    await h.use(a,0,enemy);assert.equal(a.hp,190);assert.equal(a.atk,54);
});
