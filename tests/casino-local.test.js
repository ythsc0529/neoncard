const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Mode=require('../js/core/treasureMode.js'),Local=require('../js/core/casinoLocalSession.js');
const {createCasinoService}=require('../netlify/lib/casino-service.cjs');
const {create}=require('../js/ui/casinoLocal.js');
const characters=[{id:1,name:'戰士',rarity:'COMMON'},{id:2,name:'灰塵',rarity:'COMMON'}];
const clone=value=>structuredClone(value),seed='0123456789abcdef0123456789abcdef';
class Database{
    constructor(){this.rows=new Map([['users/local-user',{inventory:{money:777,drawNormal:1,drawPremium:0,drawSpecial:0,characterSelect:1},unlockedCharacters:['戰士'],exp:0,level:0}]]);this.queue=Promise.resolve();}
    transaction(fn){const work=async()=>{const rows=new Map(clone([...this.rows])),tx={getAll:async paths=>paths.map(p=>clone(rows.get(p)||null)),set:(p,v)=>rows.set(p,clone(v)),update:(p,v,fields)=>{const before=rows.get(p);for(const f of fields){const [key,sub]=f.split('.');if(sub)before[key][sub]=v[key][sub];else before[key]=v[key];}}};const result=await fn(tx);this.rows=rows;return result;};const pending=this.queue.then(work,work);this.queue=pending.catch(()=>{});return pending;}
}
class MemoryStore{
    constructor(){this.rows=new Map();this.queue=Promise.resolve();}
    change(uid,fn){const work=()=>{const result=fn(clone(this.rows.get(uid)||null));if(this.fail){this.fail=false;throw Error('isolated storage failure');}if(result.record)this.rows.set(uid,clone(result.record));else this.rows.delete(uid);return clone(result.value);};const pending=this.queue.then(work,work);this.queue=pending.catch(()=>{});return pending;}
}
function setup(){
    const db=new Database(),store=new MemoryStore(),service=createCasinoService({db,characters,seed:()=>seed,rng:()=>.9}),calls=[];
    let serial=0,offline=false,lose=false;
    const send=async(endpoint,options={})=>{
        const request=options.body?JSON.parse(options.body):null;calls.push({endpoint,request});
        if(offline)throw Error('isolated network unavailable');
        try{const data=endpoint==='state'?await service.read('local-user'):await service.execute('local-user',request);if(lose){lose=false;throw Error('isolated lost response');}return Response.json(data);}catch(error){if(!error.status)throw error;return Response.json({error:error.message,state:error.state},{status:error.status});}
    };
    const make=()=>create({send,store,uid:'local-user',characters,uuid:()=>`cloud-${String(++serial).padStart(4,'0')}`});
    let client=make(),operation=0;
    const get=async()=>{const response=await client.request('state');assert.equal(response.status,200);return (await response.json()).state;};
    const act=async(action,revision,op=`local-${String(++operation).padStart(4,'0')}`)=>{const response=await client.request('action',{method:'POST',body:JSON.stringify({action,revision,operation:op})});if(!response.ok)throw Error((await response.json()).error);return response.json();};
    const safe=()=>store.rows.get('local-user').doc.run.board.cards.findIndex(c=>c.type==='money');
    return {db,store,service,calls,get,act,safe,make,offline:v=>{offline=v;},loseNext:()=>{lose=true;},reload:()=>{client=make();},record:()=>clone(store.rows.get('local-user'))};
}
test('本機選牌／下一輪／道具不呼叫雲端；只有入場與結束同步，結果先持久保存',async()=>{
    const s=setup();let state=await s.get();state=(await s.act({type:'start'},state.revision)).state;
    const before=s.calls.length;s.offline(true);
    for(let i=0;i<5;i++){
        const board=s.record().doc.run.board.cards,index=board.findIndex(c=>c.type==='money')>=0?board.findIndex(c=>c.type==='money'):board.findIndex(c=>c.type!=='bomb');
        const picked=await s.act({type:'pick',index},state.revision);state=picked.state;
        assert.equal(s.record().doc.revision,state.revision);assert.equal(s.record().doc.run.money,state.run.money);
        state=(await s.act({type:'continue'},state.revision)).state;
    }
    assert.equal(s.calls.length,before);assert.equal(state.run.round,6);
    s.offline(false);const stopped=await s.act({type:'stop'},state.revision);
    assert.equal(stopped.state.run.phase,'shop');assert.equal(s.calls.filter(c=>c.request?.action.type==='settleLocal').length,1);
    assert.equal(s.db.rows.get('casinoRuns/local-user').run.money,stopped.state.run.money);
    assert.equal(s.db.rows.get('users/local-user').inventory.money,777);
});
test('重新開啟沿用本機牌面、亂數進度與記錄，重送不重新抽牌',async()=>{
    const s=setup();let state=await s.get();state=(await s.act({type:'start'},state.revision)).state;
    const before=s.record(),action={type:'pick',index:before.doc.run.board.cards.findIndex(c=>c.type!=='bomb')};
    const result=await s.act(action,state.revision,'same-pick-001');const saved=s.record();s.reload();const restored=await s.get();
    assert.equal(restored.run.money,result.state.run.money);assert.deepEqual(s.record().cursor,saved.cursor);assert.deepEqual(s.record().doc.run.board,saved.doc.run.board);
    const replay=await s.act(action,state.revision,'same-pick-001');assert.equal(replay.replayed,true);assert.deepEqual(s.record().log,saved.log);
    await assert.rejects(s.act({...action,index:(action.index+1)%3},state.revision,'same-pick-001'),/不可重用/);
});
test('IndexedDB提交失敗不領獎；兩個頁面競爭同一revision只有一次成功',async()=>{
    const s=setup();let state=await s.get();state=(await s.act({type:'start'},state.revision)).state;
    const before=s.record(),index=before.doc.run.board.cards.findIndex(c=>c.type!=='bomb');s.store.fail=true;
    await assert.rejects(s.act({type:'pick',index},state.revision),/storage failure/);assert.deepEqual(s.record(),before);
    const results=await Promise.allSettled([s.act({type:'pick',index},state.revision),s.act({type:'pick',index},state.revision)]);
    assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(s.record().log.length,1);
});
test('喊停斷線與回覆遺失可重試同筆同步；永久獎勵仍由後端發放且去重',async()=>{
    const s=setup();let state=await s.get();state=(await s.act({type:'start'},state.revision)).state;
    for(let i=0;i<8;i++){const cards=s.record().doc.run.board.cards,index=cards.findIndex(c=>c.type==='money')>=0?cards.findIndex(c=>c.type==='money'):cards.findIndex(c=>c.type!=='bomb');state=(await s.act({type:'pick',index},state.revision)).state;state=(await s.act({type:'continue'},state.revision)).state;}
    s.loseNext();await assert.rejects(s.act({type:'stop'},state.revision,'stop-once-001'),/lost response/);
    const replay=await s.act({type:'stop'},state.revision,'stop-once-001');assert.equal(replay.state.run.phase,'shop');assert.equal(replay.replayed,true);
    const chunkIds=s.calls.filter(c=>c.request?.action.type==='settleLocal').map(c=>c.request.operation);assert.equal(chunkIds.length,2);assert.equal(chunkIds[0],chunkIds[1]);
    const buy=await s.act({type:'buy',product:'common'},replay.state.revision,'buy-once-001');const count=s.db.rows.get('users/local-user').unlockedCharacters.length,exp=s.db.rows.get('users/local-user').exp;
    const duplicate=await s.act({type:'buy',product:'common'},replay.state.revision,'buy-once-001');assert.equal(duplicate.replayed,true);assert.equal(duplicate.state.run.money,buy.state.run.money);assert.equal(s.db.rows.get('users/local-user').unlockedCharacters.length,count);assert.equal(s.db.rows.get('users/local-user').exp,exp);
});
test('長趟分段上傳，沒有回合數上限；雲端驗算不採信偽造金額、亂數或永久獎勵',async()=>{
    const s=setup();let state=await s.get();state=(await s.act({type:'start'},state.revision)).state;
    for(let i=0;i<40;i++){const board=s.record().doc.run.board.cards;state=(await s.act({type:'pick',index:board.findIndex(c=>c.type!=='bomb')},state.revision)).state;state=(await s.act({type:'continue'},state.revision)).state;}
    const earned=s.record().doc.run.money;s.store.rows.get('local-user').doc.run.money=1000000;
    const end=await s.act({type:'stop'},state.revision);assert.equal(end.state.run.money,earned);
    const chunks=s.calls.filter(c=>c.request?.action.type==='settleLocal');assert.deepEqual(chunks.map(c=>c.request.action.actions.length),[64,17]);
    const before=clone(s.db.rows.get('users/local-user'));await assert.rejects(s.service.execute('local-user',{operation:'forgery-001',revision:end.state.revision,action:{type:'settleLocal',session:end.state.run.id,offset:81,actions:[{type:'buy',product:'selector'}],final:true}}),/識別無效/);assert.deepEqual(s.db.rows.get('users/local-user'),before);
});
test('炸彈當下立即回覆、離線也歸零；恢復網路後同步結束且不能再領商店獎勵',async()=>{
    const s=setup();let state=await s.get();state=(await s.act({type:'start'},state.revision)).state;s.offline(true);
    const index=s.record().doc.run.board.cards.findIndex(c=>c.type==='bomb');const bomb=await s.act({type:'pick',index},state.revision);
    assert.equal(bomb.state.run.phase,'bomb');assert.equal(bomb.state.run.money,0);
    await new Promise(r=>setImmediate(r));s.offline(false);s.reload();state=await s.get();assert.equal(state.run.phase,'bomb');assert.equal(state.daily.remaining,0);assert.equal(s.db.rows.get('casinoRuns/local-user').localSession.status,'settled');
    await assert.rejects(s.act({type:'buy',product:'normal'},state.revision),/喊停後才能/);
});
test('遊玩途中使用永久自選券先同步，再由後端消耗；後續牌局保留',async()=>{
    const s=setup();let state=await s.get();state=(await s.act({type:'start'},state.revision)).state;
    const cards=s.record().doc.run.board.cards;state=(await s.act({type:'pick',index:cards.findIndex(c=>c.type!=='bomb')},state.revision)).state;state=(await s.act({type:'continue'},state.revision)).state;
    const before=clone(state.run);const redemption=await s.act({type:'redeem',character:2},state.revision);
    assert.deepEqual(redemption.state.run,before);assert.equal(redemption.state.profile.inventory.characterSelect,0);assert.ok(redemption.state.profile.unlockedCharacters.includes('灰塵'));
    const next=s.record().doc.run.board.cards;await s.act({type:'pick',index:next.findIndex(c=>c.type!=='bomb')},redemption.state.revision);
});
test('Node與瀏覽器共用同一結算與亂數；非法記錄不能混入購物或跳過強制挑戰',()=>{
    const c=vm.createContext({structuredClone});for(const file of ['js/data/treasureData.js','js/core/treasureMode.js','js/core/casinoLocalSession.js'])vm.runInContext(fs.readFileSync(file,'utf8'),c);
    const node=Local.begin(Mode.newDocument(),seed,characters),browser=vm.runInContext(`CasinoLocalSession.begin(TreasureMode.newDocument(),'${seed}',[])`,c);assert.deepEqual(JSON.parse(JSON.stringify(browser)),JSON.parse(JSON.stringify(node)));
    assert.throws(()=>Local.replay(node.doc,{session:node.doc.run.id,offset:0,actions:[{type:'buy',product:'selector'}],final:true},characters),/商店後端/);
    node.doc.run.effects.check=3;assert.throws(()=>Local.replay(node.doc,{session:node.doc.run.id,offset:0,actions:[{type:'stop'}],final:true},characters),/強制挑戰/);
});
test('舊版未完成牌局在進場檢查時切換本機，保留原牌面與次數',async()=>{
    const s=setup();await s.service.execute('local-user',{operation:'old-start-001',revision:0,action:{type:'start'}});
    const before=clone(s.db.rows.get('casinoRuns/local-user').run.board);let state=await s.get();
    assert.deepEqual(s.record().doc.run.board,before);assert.equal(state.daily.remaining,0);assert.equal(s.calls.filter(c=>c.request?.action.type==='enableLocal').length,1);
    const requests=s.calls.length;state=(await s.act({type:'pick',index:before.cards.findIndex(c=>c.type!=='bomb')},state.revision)).state;assert.equal(s.calls.length,requests);assert.ok(state.run.money>=0);
});
test('主動錢袋／招財貓／磁鐵在本機生效且不連線，後端依相同順序驗算',async()=>{
    const s=setup();let state=await s.get();state=(await s.act({type:'start'},state.revision)).state;
    const items=['double','cat','magnet'].map((id,i)=>({id,uid:50+i,acquired:0}));
    s.db.rows.get('casinoRuns/local-user').run.items=clone(items);s.db.rows.get('casinoRuns/local-user').run.nextItem=53;s.store.rows.get('local-user').doc.run.items=clone(items);s.store.rows.get('local-user').doc.run.nextItem=53;
    const requests=s.calls.length;
    for(const item of items){
        state=(await s.act({type:'use',item:item.uid},state.revision)).state;
        const cards=s.record().doc.run.board.cards,index=cards.findIndex(c=>c.type==='money');assert.ok(index>=0);
        const picked=await s.act({type:'pick',index},state.revision);state=picked.state;
        if(item.id==='double')assert.equal(picked.result.gained,cards[index].amount*2);
        if(item.id==='cat')assert.equal(picked.result.gained,Math.floor(cards[index].amount*1.3));
        if(item.id==='magnet')assert.equal(picked.result.gained,Math.floor(cards[index].amount*1.3)+Mode.Data.amount(3)[1]);
        state=(await s.act({type:'continue'},state.revision)).state;
    }
    assert.equal(s.calls.length,requests);const earned=state.run.money;state=(await s.act({type:'stop'},state.revision)).state;assert.equal(state.run.money,earned);
});
test('同步進行中另一頁重試同一喊停，兩個回覆都保留同一結算金額',async()=>{
    const s=setup();let state=await s.get();state=(await s.act({type:'start'},state.revision)).state;
    const cards=s.record().doc.run.board.cards;state=(await s.act({type:'pick',index:cards.findIndex(c=>c.type!=='bomb')},state.revision)).state;
    const other=s.make(),request={operation:'both-stop-001',revision:state.revision,action:{type:'stop'}};
    const [a,b]=await Promise.all([s.act(request.action,state.revision,request.operation),other.request('action',{method:'POST',body:JSON.stringify(request)}).then(r=>r.json())]);
    assert.equal(a.state.run.money,b.state.run.money);assert.equal(a.state.run.phase,'shop');assert.equal(b.state.run.phase,'shop');assert.equal(s.db.rows.get('casinoRuns/local-user').localSession.offset,2);
});
