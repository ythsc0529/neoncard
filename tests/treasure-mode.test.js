'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const M=require('../js/core/treasureMode.js');
const {Store,loadCharacters,loadTicketPools,handle}=require('../scratch/treasure-preview.cjs');
const characters=loadCharacters();
const context={characters,rng:()=>0.5};
function game() {
    let doc=M.transition(M.newDocument(),{type:'start'},context).doc;
    return {
        get doc(){return doc;},get run(){return doc.run;},
        step(action,rng=context.rng){const next=M.transition(doc,action,{characters,rng});doc=next.doc;return next.result;},
        item(id,acquired=0){const item={uid:doc.run.nextItem++,id,acquired};doc.run.items.push(item);if(id==='lens')doc.run.lensObtained=true;return item.uid;},
        board(first={type:'money',size:0,amount:101},second={type:'item',item:'double'}){doc.run.board={cards:[first,second,{type:'bomb'}],selected:[],usedActive:false,revealed:false,glove:false};},
        use(id){const uid=this.item(id);this.step({type:'use',item:uid});},
        safe(){this.board();return this.step({type:'pick',index:0});},
        next(){this.step({type:'continue'});},
        shop(amount=100000){doc.run.phase='decision';this.step({type:'stop'});doc.run.money=amount;}
    };
}
test('確認數值表、價格與權重保持原設計',()=>{
    assert.deepEqual(M.Data.amounts,[[50,80,100],[80,100,150],[100,150,200],[150,200,300],[200,300,400],[250,400,600],[300,500,800],[400,650,1000],[500,800,1200],[600,1000,1500],[700,1200,1800],[800,1400,2000],[900,1600,2200],[1000,1800,2500],[1200,2000,3000]]);
    assert.deepEqual(M.Data.amount(999999),[1200,2000,3000]);
    assert.deepEqual(M.Data.products.map(p=>p.price),[500,1000,1500,2000,3500,7000,9000,15000,100000]);
    assert.deepEqual(M.Data.items.map(p=>p.weight),[22,18,14,12,10,7,5,4,3,2,2,1]);
});
test('每個炸彈位置及多次隨機回合固定恰好一顆炸彈',()=>{
    for(let i=0;i<300;i++){
        let n=0;const rng=()=>n++===0?(i%3+.5)/3:((i*17+n*13)%100)/100;
        const board=M.createRound({round:i+1,lensObtained:false},rng);
        assert.equal(board.cards.filter(c=>c.type==='bomb').length,1);assert.equal(board.cards[i%3].type,'bomb');
    }
});
test('安全牌92/8獨立機率與70/25/5邊界',()=>{
    const run={round:1,lensObtained:false};
    for(const [roll,type] of [[0,'money'],[.919999,'money'],[.92,'item'],[.999999,'item']]){
        const values=[0,roll,0,0,0];const b=M.createRound(run,()=>values.shift()??0);assert.equal(b.cards[1].type,type);
    }
    for(const [roll,size] of [[0,0],[.699999,0],[.70,1],[.949999,1],[.95,2],[.999999,2]]){
        const values=[0,0,roll,.99,.5];const b=M.createRound(run,()=>values.shift()??0);assert.equal(b.cards[1].size,size);assert.equal(b.cards[2].type,'item');
    }
});
test('十二道具所有累計機率區間上下界',()=>{
    let previous=0;
    for(const item of M.Data.items){
        assert.equal(M.drawItem(false,()=>previous/100),item.id);
        assert.equal(M.drawItem(false,()=>(previous+item.weight-0.000001)/100),item.id);
        previous+=item.weight;
    }
    assert.throws(()=>M.drawItem(false,()=>1),/亂數/);
});
test('透視鏡取得後2%轉給雙倍；鍊金排除骰並按96相對權重',()=>{
    assert.equal(M.drawItem(true,()=>.239999),'double');assert.equal(M.drawItem(true,()=>.24),'magnet');
    for(let i=0;i<10000;i++){
        assert.notEqual(M.drawItem(true,()=>i/10000),'lens');
        assert.notEqual(M.drawItem(false,()=>i/10000,true),'dice');
    }
    assert.equal(M.drawItem(false,()=>(22-.000001)/96,true),'double');
    assert.equal(M.drawItem(false,()=>22/96,true),'magnet');
});
test('選牌不消耗任何亂數、只讀已保存牌面；正常回合只能選一張',()=>{
    const g=game();g.board();const original=structuredClone(g.run.board.cards);
    const result=g.step({type:'pick',index:0},()=>{throw new Error('不應重抽');});
    assert.equal(result.gained,101);assert.deepEqual(g.run.board.cards,original);assert.equal(g.run.phase,'decision');
    assert.throws(()=>g.step({type:'pick',index:1}),/不能選牌/);
});
test('雙倍與招財貓遇道具不消耗，倍率統一最後取整，磁鐵額外加固定中錢袋',()=>{
    const g=game();g.run.effects={double:1,cat:3,magnet:1};g.board();
    const item=g.step({type:'pick',index:1});assert.equal(item.gained,80);assert.equal(g.run.effects.double,1);assert.equal(g.run.effects.cat,3);assert.equal(g.run.effects.magnet,undefined);
    g.next();g.board();g.run.board.glove=true;
    const money=g.step({type:'pick',index:0});assert.equal(money.gained,Math.floor(101*2*2*130/100));assert.equal(g.run.effects.cat,2);assert.equal(g.run.effects.double,undefined);
});
test('取得道具當輪不能使用，下輪可用，每回合只允許一件主動道具',()=>{
    const g=game();const id=g.item('double',1);assert.throws(()=>g.step({type:'use',item:id}),/下回合/);
    g.safe();g.next();g.step({type:'use',item:id});
    const second=g.item('cat');assert.throws(()=>g.step({type:'use',item:second}),/最多使用一件/);
});
test('相同效果不能疊加，拒絕不消耗道具',()=>{
    const g=game();g.run.effects.cat=2;const id=g.item('cat');
    assert.throws(()=>g.step({type:'use',item:id}),/不能疊加/);assert.ok(g.run.items.some(i=>i.uid===id));
});
test('貪婪手套依序兩張，每張錢各翻倍，完整兩張才計算安全回合',()=>{
    const g=game();g.board({type:'money',size:0,amount:50},{type:'money',size:1,amount:80});g.use('glove');g.run.effects.check=3;
    assert.equal(g.step({type:'pick',index:0}).gained,100);assert.equal(g.run.phase,'picking');assert.equal(g.run.effects.check,3);
    assert.throws(()=>g.step({type:'pick',index:0}),/另一張/);
    assert.throws(()=>g.step({type:'stop'}),/安全完成/);
    assert.equal(g.step({type:'pick',index:1}).gained,160);assert.equal(g.run.money,260);assert.equal(g.run.effects.check,2);
});
test('手套第一張道具正常取得；第二張炸彈清空一切、不進商店',()=>{
    const g=game();g.run.money=500;g.board();g.use('glove');g.step({type:'pick',index:1});assert.ok(g.run.items.length);
    g.step({type:'pick',index:2});assert.equal(g.run.money,0);assert.deepEqual(g.run.items,[]);assert.deepEqual(g.run.effects,{});assert.equal(g.run.phase,'bomb');
    assert.throws(()=>g.step({type:'stop'}),/安全完成/);assert.throws(()=>g.step({type:'buy',product:'common'}),/喊停後/);
});
test('藏寶圖取得回合不算，之後三個完整安全回合+2000',()=>{
    const g=game();g.board({type:'item',item:'map'});g.step({type:'pick',index:0});assert.equal(g.run.effects.map,undefined);
    for(let left=2;left>=0;left--){g.next();const result=g.safe();assert.equal(g.run.effects.map,left);assert.equal(result.mapBonus,left===0?2000:0);}
    assert.equal(g.run.money,2303);
});
test('提前喊停放棄藏寶圖；多張不疊加，後一張等待前一張完成',()=>{
    const g=game();g.item('map');g.item('map');g.safe();g.next();assert.equal(g.run.effects.map,3);assert.equal(g.run.items.filter(i=>i.id==='map').length,1);
    g.safe();g.step({type:'stop'});assert.equal(g.run.effects.map,undefined);assert.equal(g.run.money,202);
});
test('鍊金骰與材料原子消耗，產物下輪才可用，不會產出骰或第二面透視鏡',()=>{
    const g=game();const dice=g.item('dice'),other=g.item('coupon');
    const result=g.step({type:'use',item:dice,other},()=>.999999);assert.equal(result.items.length,2);
    assert.ok(!g.run.items.some(i=>i.uid===dice||i.uid===other));assert.ok(g.run.items.every(i=>i.acquired===1));
    assert.throws(()=>g.step({type:'use',item:g.run.items[0].uid}),/最多使用一件/);
    const invalid=game(),id=invalid.item('dice');assert.throws(()=>invalid.step({type:'use',item:id,other:id}),/另一件/);assert.equal(invalid.run.items.length,1);
});
test('豪賭契約最低300、立即翻倍，下一次選牌起完成一輪才可喊停',()=>{
    const g=game(),id=g.item('contract');g.run.money=299;assert.throws(()=>g.step({type:'use',item:id}),/至少需要300/);
    g.run.money=300;g.step({type:'use',item:id});assert.equal(g.run.money,600);assert.equal(g.run.effects.contract,1);
    assert.throws(()=>g.step({type:'stop'}),/強制/);g.safe();assert.equal(g.run.effects.contract,0);g.step({type:'stop'});assert.equal(g.run.phase,'shop');
});
test('空白支票最低500；三輪中可用其他道具，第三輪獎金後才乘3',()=>{
    const g=game(),id=g.item('check');g.run.money=499;assert.throws(()=>g.step({type:'use',item:id}),/至少需要500/);
    g.run.money=500;g.step({type:'use',item:id});g.safe();assert.equal(g.run.effects.check,2);assert.throws(()=>g.step({type:'stop'}),/強制/);
    g.next();g.use('cat');g.safe();assert.equal(g.run.effects.check,1);g.next();g.run.effects.map=1;const result=g.safe();
    assert.equal(result.tripled,true);assert.equal(g.run.money,(500+101+131+131+2000)*3);g.step({type:'stop'});
});
test('契約與支票各自計數，炸彈一律清除強制效果',()=>{
    const g=game();g.run.money=500;g.use('check');g.safe();g.next();g.use('contract');g.safe();
    assert.equal(g.run.effects.check,1);assert.equal(g.run.effects.contract,0);assert.throws(()=>g.step({type:'stop'}),/強制/);
    g.next();g.board();g.step({type:'pick',index:2});assert.deepEqual(g.run.effects,{});assert.equal(g.run.money,0);
});
test('透視鏡公開真正牌面，不改亂數與只能選一張的限制',()=>{
    const g=game();g.board();const board=structuredClone(g.run.board.cards);g.use('lens');
    assert.deepEqual(M.view(g.doc).run.board.cards,board);g.step({type:'pick',index:0});assert.throws(()=>g.step({type:'pick',index:1}),/不能選牌/);
});
test('已確認交界：兩面透視鏡替代結果事前保存，手套第二件固定雙倍，不重抽',()=>{
    const values=[.99,.99,.96,.99,.96];
    const board=M.createRound({round:1,lensObtained:false},()=>values.shift());
    assert.deepEqual(board.cards.slice(0,2),[{type:'item',item:'lens',cappedItem:'double'},{type:'item',item:'lens',cappedItem:'double'}]);
    const g=game();g.run.board=board;g.use('glove');
    const noRng=()=>{throw new Error('不得重抽');};
    assert.equal(g.step({type:'pick',index:0},noRng).card.item,'lens');
    assert.equal(g.step({type:'pick',index:1},noRng).card.item,'double');
    assert.deepEqual(g.run.items.map(i=>i.id),['lens','double']);
    assert.deepEqual(g.run.board.cards.slice(0,2),board.cards.slice(0,2));
    assert.deepEqual(M.view(g.doc).run.board.cards.slice(0,2).map(c=>c.item),['lens','double']);
});
test('招財貓正好消耗三張錢牌，磁鐵遇炸彈也不免死',()=>{
    const g=game();g.use('cat');
    for(let i=0;i<3;i++){const result=g.safe();assert.equal(result.gained,131);assert.equal(g.run.effects.cat,2-i);if(i<2)g.next();}
    g.next();assert.equal(g.safe().gained,101);g.next();g.use('magnet');g.board();g.step({type:'pick',index:2});assert.equal(g.run.money,0);assert.deepEqual(g.run.effects,{});
});
test('八折按整趟購物原價累計、拆單不重置，折扣最多500',()=>{
    const g=game();g.item('coupon');g.item('coupon');g.shop(20000);
    const costs=[];for(let i=0;i<7;i++)costs.push(g.step({type:'buy',product:'common'}).cost);
    assert.deepEqual(costs,[400,400,400,400,400,500,500]);assert.equal(g.run.discountUsed,500);assert.equal(g.run.money,17000);
    assert.equal(g.run.items.filter(i=>i.id==='coupon').length,1);
});
test('喊停當回合剛取得的商店道具不會提前生效',()=>{
    const g=game();g.item('coupon',1);g.item('recycle',1);g.shop();assert.equal(g.run.discount,false);assert.equal(g.run.canRecycle,false);assert.equal(g.run.items.length,2);
});
test('回收每件100、整趟上限300，袋本身／重複UID／已用道具不可回收',()=>{
    const g=game();const bag=g.item('recycle'),extraBag=g.item('recycle');const ids=['double','cat','pass','contract'].map(id=>g.item(id));g.shop(500);
    assert.throws(()=>g.step({type:'recycle',items:[bag]}),/不能回收/);
    assert.throws(()=>g.step({type:'recycle',items:[extraBag]}),/不能回收/);
    assert.throws(()=>g.step({type:'recycle',items:[ids[0],ids[0]]}),/最多回收300/);
    g.step({type:'recycle',items:ids.slice(0,2)});g.step({type:'recycle',items:[ids[2]]});assert.equal(g.run.money,800);assert.equal(g.run.recycled,300);
    assert.throws(()=>g.step({type:'recycle',items:[ids[3]]}),/最多回收300/);
});
test('喊停後不可返回挑戰，可購買多件，離場不改既有遊戲貨幣或永久獎勵',()=>{
    const g=game();g.doc.profile.inventory.money=777;g.shop(4000);
    assert.throws(()=>g.step({type:'continue'}),/不能繼續/);g.step({type:'buy',product:'normal'});g.step({type:'buy',product:'premium'});g.step({type:'leave'});
    assert.equal(g.run.money,0);assert.equal(g.doc.profile.inventory.drawNormal,1);assert.equal(g.doc.profile.inventory.drawPremium,1);assert.equal(g.doc.profile.inventory.money,777);
    g.step({type:'start'});assert.equal(g.run.money,0);assert.equal(g.doc.profile.inventory.drawNormal,1);
});
test('賭場每輪重新發牌並等待玩家選擇，只有到此為止會進商店',()=>{
    const g=game();assert.throws(()=>g.step({type:'stop'}),/安全完成/);
    for(let i=0;i<4;i++) {g.safe();assert.equal(g.run.phase,'decision');g.next();assert.equal(g.run.phase,'picking');assert.equal(g.run.board.selected.length,0);}
    const board=structuredClone(g.run.board.cards);g.step({type:'stop'});assert.equal(g.run.phase,'shop');assert.deepEqual(g.run.board.cards,board);
});
test('新一輪可喊停，但強制挑戰或已使用手套必須完成，不能用到此為止逃過',()=>{
    const g=game();g.safe();g.next();g.run.effects.check=2;
    assert.throws(()=>g.step({type:'stop'}),/強制/);g.run.effects={};g.use('glove');
    assert.throws(()=>g.step({type:'stop'}),/安全完成/);g.board();g.run.board.glove=true;g.step({type:'pick',index:0});
    assert.throws(()=>g.step({type:'stop'}),/安全完成/);
});
test('實際前端安全牌後自動發下一輪、保留結果，炸彈與手套第一張不自動發牌',async()=>{
    const source=fs.readFileSync(path.join(__dirname,'../js/ui/treasure.js'),'utf8');
    const functions=source.slice(source.indexOf('    async function send('),source.indexOf('    function rewardModal('));
    for(const scenario of ['safe','bomb','glove']) {
        const g=game();g.board();if(scenario==='glove')g.run.board.glove=true;
        const actions=[],storage=new Map();let uuid=0;
        const context=vm.createContext({state:M.view(g.doc),busy:false,pendingRequest:null,lastResult:null,pendingKey:'test',
            sessionStorage:{setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
            $:()=>({hidden:false,append(){}}),document:{querySelector:()=>({scrollIntoView(){}})},
            crypto:{randomUUID:()=>`test-${++uuid}`},setTimeout:fn=>fn(),render(){},rewardModal(){},pendingChoice(){},showError:message=>{throw Error(message);},
            fetch:async(_,request)=>{const action=JSON.parse(request.body).action;actions.push(action);const result=g.step(action);return {ok:true,json:async()=>({state:M.view(g.doc),result})};}
        });
        vm.runInContext('function lock(value){busy=value;}'+functions,context);
        await vm.runInContext(`act({type:'pick',index:${scenario==='bomb'?2:0}})`,context);
        assert.deepEqual(actions.map(a=>a.type),scenario==='safe'?['pick','continue']:['pick']);
        assert.equal(context.state.run.phase,scenario==='bomb'?'bomb':'picking');
        assert.equal(context.lastResult.card.type,scenario==='bomb'?'bomb':'money');assert.equal(storage.size,0);
        if(scenario==='safe') {await vm.runInContext("act({type:'stop'})",context);assert.equal(context.state.run.phase,'shop');}
    }
});
test('商店回收仍按整趟上限，不額外限制只能首次購物前使用',()=>{
    const g=game();g.item('recycle');const id=g.item('double');g.shop(1000);
    g.step({type:'buy',product:'common'});g.step({type:'recycle',items:[id]});assert.equal(g.run.money,600);assert.equal(g.run.recycled,100);
});
test('指定稀有度保證同稀有度，角色池排除SPECIAL並容許重複',()=>{
    const g=game();g.shop();
    for(const product of M.Data.products.filter(p=>p.rarity)) {
        const result=g.step({type:'buy',product:product.id},()=>0);assert.equal(result.reward.rarity,product.rarity);
        assert.ok(M.pool(characters,product.rarity).every(card=>card.rarity===product.rarity));
    }
    assert.ok(M.pool(characters).every(card=>card.rarity!=='SPECIAL'));
});
test('黑市先扣款保留兩名不同同稀有度候選，重整未選前不能買或離開，只發選中一名',()=>{
    const g=game();g.item('pass');g.shop(1000);g.step({type:'buy',product:'common',pass:true},()=>0);
    assert.equal(g.run.money,500);assert.equal(g.run.pending.length,2);assert.notEqual(...g.run.pending);assert.equal(g.doc.profile.unlockedCharacters.length,1);
    const ids=structuredClone(g.run.pending);assert.equal(characters.find(c=>c.id===ids[0]).rarity,characters.find(c=>c.id===ids[1]).rarity);
    assert.throws(()=>g.step({type:'leave'}),/先選擇/);assert.throws(()=>g.step({type:'buy',product:'common'}),/先選完/);
    const chosen=ids[1],name=characters.find(c=>c.id===chosen).name;g.step({type:'choose',character:chosen});assert.equal(g.run.pending,null);assert.ok(g.doc.profile.unlockedCharacters.includes(name));
    assert.throws(()=>g.step({type:'choose',character:chosen}),/候選/);
});
test('黑市不能套用抽獎券或自選券，不會先扣款',()=>{
    const g=game();g.item('pass');g.shop(100000);const before=structuredClone(g.doc);
    for(const product of ['normal','selector'])assert.throws(()=>g.step({type:'buy',product,pass:true}),/只能用於/);
    assert.deepEqual(g.doc,before);
});
test('永久自選券購買、離場後兌換、可選已擁有、排除特殊與單次消耗',()=>{
    const g=game();g.shop(100000);g.step({type:'buy',product:'selector'});assert.equal(g.doc.profile.inventory.characterSelect,1);assert.equal(g.run.money,0);
    g.step({type:'leave'});assert.throws(()=>g.step({type:'redeem',character:characters.find(c=>c.rarity==='SPECIAL').id}),/不在自選/);
    const reward=g.step({type:'redeem',character:1});assert.equal(reward.reward.duplicate,true);assert.equal(reward.reward.exp,30);assert.equal(g.doc.profile.inventory.characterSelect,0);
    assert.throws(()=>g.step({type:'redeem',character:1}),/沒有角色自選券/);
});
test('所有稀有度重複EXP與等級門檻沿用既有商店及UserProfile',()=>{
    const source=fs.readFileSync(path.join(__dirname,'../js/ui/shop.js'),'utf8');
    const conversion=source.match(/const EXP_CONVERSION = (\{[^;]+\});/)[1];
    assert.deepEqual(M.Data.duplicateExp,JSON.parse(vm.runInNewContext('JSON.stringify('+conversion+')')));
    const profileSource=fs.readFileSync(path.join(__dirname,'../js/core/userProfile.js'),'utf8');
    const requirement=vm.runInNewContext('('+profileSource.slice(profileSource.indexOf('function getExpRequirement('),profileSource.indexOf('\n    return {',profileSource.indexOf('function getExpRequirement(')))+')');
    for(const rarity of Object.keys(M.Data.rarityNames)) {
        const card=characters.find(card=>card.rarity===rarity),profile={unlockedCharacters:[card.name],exp:11990,level:25};
        const result=M.grantCharacter(profile,card);assert.equal(result.exp,M.Data.duplicateExp[rarity]);
        let expected=25;while(profile.exp>=requirement(expected))expected++;assert.equal(profile.level,expected);
    }
});
test('持久化交易：同操作重送／重啟不重抽、不重發，過期revision拒絕',t=>{
    const directory=fs.mkdtempSync(path.join(os.tmpdir(),'neon-treasure-'));
    t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
    const id='a'.repeat(32);let calls=0;const rng=()=>{calls++;return .5;};
    const store=new Store(directory,characters,rng),start={operation:'start-0001',revision:0,action:{type:'start'}};
    const first=store.execute(id,start),count=calls;const restarted=new Store(directory,characters,rng);
    const again=restarted.execute(id,start);assert.equal(calls,count);assert.equal(again.replayed,true);assert.deepEqual(restarted.read(id).run,store.read(id).run);
    assert.throws(()=>restarted.execute(id,{operation:'start-0002',revision:0,action:{type:'start'}}),/狀態已更新/);
    const doc=restarted.read(id);doc.run.phase='shop';doc.run.money=100000;restarted.write(id,doc);
    const buy={operation:'buy-00001',revision:first.state.revision,action:{type:'buy',product:'selector'}};
    restarted.execute(id,buy);restarted.execute(id,buy);assert.equal(restarted.read(id).profile.inventory.characterSelect,1);
    assert.throws(()=>restarted.execute(id,{...buy,action:{type:'buy',product:'common'}}),/不可重用/);
    const redeem={operation:'redeem-01',revision:restarted.read(id).revision,action:{type:'redeem',character:1}};
    restarted.execute(id,redeem);restarted.execute(id,redeem);assert.equal(restarted.read(id).profile.exp,30);
});
test('交易寫入失敗不留下已扣款或未去重獎勵',t=>{
    const directory=fs.mkdtempSync(path.join(os.tmpdir(),'neon-treasure-fail-'));t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
    const store=new Store(directory,characters,()=>0),id='b'.repeat(32),g=game();g.shop();store.write(id,g.doc);
    const before=store.read(id);store.write=()=>{throw new Error('模擬磁碟失敗');};
    assert.throws(()=>store.execute(id,{operation:'failed-01',revision:before.revision,action:{type:'buy',product:'selector'}}),/磁碟失敗/);assert.deepEqual(store.read(id),before);
});
test('隔離帳戶互不污染，視圖不洩漏未選牌或去重紀錄',t=>{
    const directory=fs.mkdtempSync(path.join(os.tmpdir(),'neon-treasure-isolated-'));t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
    const store=new Store(directory,characters,()=>0),a='c'.repeat(32),b='d'.repeat(32);
    store.execute(a,{operation:'start-0001',revision:0,action:{type:'start'}});assert.equal(store.read(b).run,null);
    const view=M.view(store.read(a));assert.deepEqual(view.run.board.cards,[{type:'hidden'},{type:'hidden'},{type:'hidden'}]);assert.equal(view.receipts,undefined);
});
test('票券獎池直接重用現有候選定義，正式服務未被接入，演出不抽亂數',()=>{
    const pools=loadTicketPools(characters);assert.equal(pools.titles.length,13);assert.ok(pools.evo.every(c=>['MYTHIC','LEGENDARY'].includes(c.rarity)));
    assert.ok(!pools.general.some(c=>c.rarity==='SPECIAL'||['作弊者','開發者'].includes(c.name)));
    let html='';handle({method:'GET',headers:{}},{setHeader(){},end(value){html=value;}},new URL('http://127.0.0.1:4175/preview/treasure.html'));
    assert.doesNotMatch(html,/firebase|core\/auth|core\/userProfile/);assert.match(html,/CASINO_PREVIEW=true/);
    const ui=fs.readFileSync(path.join(__dirname,'../js/ui/treasure.js'),'utf8');assert.doesNotMatch(ui,/Math\.random|GameRandom|localStorage|AuthManager/);
});
test('本機API拒絕其他Host與跨來源寫入，避免外站操作隔離背包',()=>{
    for(const headers of [{host:'example.com',origin:'https://example.com'},{host:'127.0.0.1:4175',origin:'https://example.com'}]){
        const res={headers:{},setHeader(k,v){this.headers[k]=v;},writeHead(status){this.status=status;},end(body){this.body=JSON.parse(body);}};
        assert.equal(handle({method:'POST',headers},res,new URL('http://localhost/preview/treasure-api/action')),true);assert.equal(res.status,403);
    }
});
