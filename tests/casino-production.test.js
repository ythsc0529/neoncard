const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const {generateKeyPairSync}=require('node:crypto');
const {createCasinoService,dayAt}=require('../netlify/lib/casino-service.cjs');
const Mode=require('../js/core/treasureMode.js');
const moduleAt=relative=>import(pathToFileURL(path.join(__dirname,'..',relative)).href);
const characters=[{id:1,name:'戰士',rarity:'COMMON'},{id:2,name:'灰塵',rarity:'COMMON'},{id:3,name:'一般新角',rarity:'COMMON'}];
const user=()=>({displayName:'隔離測試',inventory:{money:321,drawNormal:2,drawPremium:3,drawSpecial:4,landDeed:5,passToken:6},unlockedCharacters:['戰士'],exp:0,level:0,missions:{keep:true},ranked:{points:987}});
class Atomic {
  constructor(){this.docs=new Map([['users/test-user',user()],['users/other-user',user()]]);this.queue=Promise.resolve();this.masks=[];this.reads=0;}
  transaction(work){
    const run=async()=>{
      let rows=new Map(structuredClone([...this.docs])),writes=[],masks=[];
      const tx={getAll:async paths=>{this.reads++;return paths.map(p=>rows.has(p)?structuredClone(rows.get(p)):null);},set:(p,v)=>writes.push([p,structuredClone(v)]),update:(p,v,fields)=>{const current=structuredClone(rows.get(p));for(const field of fields){const parts=field.split('.');if(parts.length===2)current[parts[0]][parts[1]]=v[parts[0]][parts[1]];else current[field]=v[field];}writes.push([p,current]);masks.push(...fields);}};
      let result=await work(tx);
      if(this.retry){const change=this.retry;this.retry=null;change(this.docs);rows=new Map(structuredClone([...this.docs]));writes=[];masks=[];result=await work(tx);}
      if(this.failBefore){this.failBefore=false;throw Error('isolated failure before commit');}
      for(const [p,v]of writes)this.docs.set(p,v);this.masks.push(...masks);
      if(this.loseReply){this.loseReply=false;throw Error('isolated reply lost after commit');}
      return result;
    };
    const pending=this.queue.then(run,run);this.queue=pending.catch(()=>{});return pending;
  }
}
function setup({clock=()=>Date.UTC(2026,11,13,3),rng=()=>.8}={}){const db=new Atomic();return {db,service:createCasinoService({db,characters,clock,rng})};}
const request=(operation,revision,action)=>({operation,revision,action});
function shop(db){const d=Mode.transition(Mode.newDocument(),{type:'start'},{characters,rng:()=>.5}).doc;delete d.profile;delete d.receipts;d.run.phase='shop';d.run.money=18000;db.docs.set('casinoRuns/test-user',d);return d.revision;}
test('daily entry is once per verified account, resets at Taipei 05:00, and reads/replays do not consume it twice',async()=>{
  let now=Date.UTC(2026,11,12,20,59,59);const {db,service}=setup({clock:()=>now});
  assert.equal((await service.read('test-user')).state.daily.remaining,1);assert.equal(db.docs.has('casinoRuns/test-user'),false);
  const first=await service.execute('test-user',request('start-0001',0,{type:'start'}));assert.equal(first.state.daily.remaining,0);
  assert.deepEqual(first.state.run.board.cards,[{type:'hidden'},{type:'hidden'},{type:'hidden'}]);
  assert.equal((await service.execute('test-user',request('start-0001',0,{type:'start'}))).replayed,true);
  await service.execute('test-user',request('leave-0001',1,{type:'leave'}));
  await assert.rejects(service.execute('test-user',request('start-0002',2,{type:'start'})),/今日已進入/);
  now+=1000;assert.equal((await service.read('test-user')).state.daily.remaining,1);
  const next=await service.execute('test-user',request('start-0002',2,{type:'start'}));assert.equal(next.state.run.id,2);assert.equal(next.state.daily.remaining,0);
  assert.equal((await service.read('other-user')).state.daily.remaining,1);
  assert.equal(dayAt(Date.UTC(2026,11,12,21))-dayAt(Date.UTC(2026,11,12,20,59,59)),1);
});
test('concurrent entry requests admit one run and preserve the committed board across repeated reads',async()=>{
  const {db,service}=setup();const results=await Promise.allSettled(['enter-001','enter-002'].map(id=>service.execute('test-user',request(id,0,{type:'start'}))));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);const board=structuredClone(db.docs.get('casinoRuns/test-user').run.board);
  await service.read('test-user');await service.read('test-user');assert.deepEqual(db.docs.get('casinoRuns/test-user').run.board,board);
});
test('existing unfinished runs survive the daily reset without rerolling or losing a shop choice',async()=>{
  let now=Date.UTC(2026,11,12,20,59,59);const {db,service}=setup({clock:()=>now});await service.execute('test-user',request('enter-001',0,{type:'start'}));
  const saved=db.docs.get('casinoRuns/test-user');saved.run.phase='shop';saved.run.pending=[1,2];const board=structuredClone(saved.run.board);
  now+=1000;const state=(await service.read('test-user')).state;assert.equal(state.daily.remaining,1);assert.deepEqual(state.run.pending,[1,2]);
  await assert.rejects(service.execute('test-user',request('enter-002',1,{type:'start'})),/請先結束/);assert.deepEqual(db.docs.get('casinoRuns/test-user').run.board,board);
});
test('ticket deduction, permanent grant and operation receipt commit together; a lost response replays once',async()=>{
  const {db,service}=setup(),revision=shop(db),before=structuredClone(db.docs.get('users/test-user'));db.loseReply=true;
  const action=request('purchase-001',revision,{type:'buy',product:'normal'});
  await assert.rejects(service.execute('test-user',action),/reply lost/);
  const replay=await service.execute('test-user',action);assert.equal(replay.replayed,true);
  assert.equal(replay.state.profile.inventory.drawNormal,before.inventory.drawNormal+1);assert.equal(replay.state.run.money,17000);
  const after=db.docs.get('users/test-user');assert.equal(after.inventory.money,321);assert.equal(after.inventory.passToken,6);assert.deepEqual(after.missions,before.missions);assert.deepEqual(after.ranked,before.ranked);
  assert.deepEqual(db.masks,['inventory.drawNormal']);
  await assert.rejects(service.execute('test-user',{...action,action:{type:'buy',product:'premium'}}),/不可重用/);
});
test('failure before commit gives neither ticket nor deduction and the same operation can safely retry',async()=>{
  const {db,service}=setup(),revision=shop(db);db.failBefore=true;
  const action=request('purchase-002',revision,{type:'buy',product:'normal'});await assert.rejects(service.execute('test-user',action),/before commit/);
  assert.equal(db.docs.get('casinoRuns/test-user').run.money,18000);assert.equal(db.docs.get('users/test-user').inventory.drawNormal,2);
  await service.execute('test-user',action);assert.equal(db.docs.get('users/test-user').inventory.drawNormal,3);
});
test('transaction retry uses one random tape and fresh player inventory, retaining an intervening character reward',async()=>{
  let calls=0;const {db,service}=setup({rng:()=>{calls++;return .4;}}),revision=shop(db);
  db.retry=docs=>{docs.get('users/test-user').unlockedCharacters.push('灰塵');docs.get('users/test-user').inventory.money=999;};
  const result=await service.execute('test-user',request('purchase-003',revision,{type:'buy',product:'common'}));
  assert.equal(calls,1);assert.equal(result.result.reward.name,'灰塵');assert.equal(result.result.reward.duplicate,true);assert.ok(result.state.profile.exp>0);
  assert.equal(db.docs.get('users/test-user').inventory.money,999);assert.deepEqual(db.docs.get('users/test-user').unlockedCharacters,['戰士','灰塵']);
});
test('selector consumption and duplicate EXP are atomic, without rewriting legacy character aliases',async()=>{
  const db=new Atomic();db.docs.get('users/test-user').inventory.characterSelect=1;db.docs.get('users/test-user').unlockedCharacters=['舊戰士'];
  const service=createCasinoService({db,characters,aliases:{舊戰士:'戰士'}});
  const action=request('selector-001',0,{type:'redeem',character:1});const chosen=await service.execute('test-user',action);
  assert.equal(chosen.result.reward.duplicate,true);assert.equal(chosen.state.profile.inventory.characterSelect,0);assert.ok(chosen.state.profile.exp>0);
  assert.deepEqual(db.docs.get('users/test-user').unlockedCharacters,['舊戰士']);assert.equal((await service.execute('test-user',action)).replayed,true);
});
test('fixtures and arbitrary revision changes cannot reach a production transaction',async()=>{
  const {db,service}=setup();await assert.rejects(service.execute('test-user',{fixture:'shop'}),/格式/);assert.equal(db.reads,0);
  await assert.rejects(service.execute('test-user',request('illegal-001',999,{type:'start'})),/狀態已更新/);assert.equal(db.docs.has('casinoRuns/test-user'),false);
});
test('production endpoint validates identity, origin, method and payload; it never returns hidden cards',async()=>{
  const {createHandler}=await moduleAt('netlify/functions/casino.mjs'),db=new Atomic();let verified=0;
  const handler=createHandler({db,characters,aliases:{},pools:{general:characters},verifyToken:async token=>{verified++;if(token!=='isolated.jwt.value')throw Error('not authenticated');return 'test-user';}});
  const url='https://uptocard.netlify.app/.netlify/functions/casino';
  assert.equal((await handler(new Request(url))).status,401);assert.equal(db.reads,0);
  assert.equal((await handler(new Request(url,{headers:{Origin:'https://untrusted.example'}}))).status,403);
  const headers={Authorization:'Bearer isolated.jwt.value',Origin:'https://uptocard.netlify.app'};
  const res=await handler(new Request(url+'?endpoint=action',{method:'POST',headers,body:JSON.stringify({...request('endpoint-001',0,{type:'start'}),uid:'other-user'})}));
  assert.equal(res.status,200);assert.match(res.headers.get('cache-control'),/no-store/);assert.equal(res.headers.get('access-control-allow-origin'),'https://uptocard.netlify.app');
  const body=await res.json();assert.deepEqual(body.state.run.board.cards,[{type:'hidden'},{type:'hidden'},{type:'hidden'}]);assert.equal(db.docs.has('casinoRuns/other-user'),false);
  assert.equal((await handler(new Request(url+'?endpoint=action',{method:'POST',headers,body:JSON.stringify({fixture:'shop'})}))).status,400);
  assert.equal((await handler(new Request(url+'?endpoint=state',{method:'POST',headers}))).status,405);assert.ok(verified>=1);
});
test('Firestore value codec preserves nested state, false, null, zero and escaped field strings',async()=>{
  const {encode,decode}=await moduleAt('netlify/lib/casino-firestore.mjs');const value={nil:null,zero:0,off:false,nested:{name:'a/b"',cards:[{type:'bomb'},{type:'money',amount:100}]}};
  assert.deepEqual(decode(encode(value)),value);assert.throws(()=>encode({bad:NaN}));
});
test('Firestore commit retries aborted work but does not hide an ambiguous failed response',async()=>{
  const {createFirestore}=await moduleAt('netlify/lib/casino-firestore.mjs');const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});let commits=0,begins=0,callbacks=0;
  const env=key=>key.endsWith('EMAIL')?'isolated@example.invalid':privateKey.export({format:'der',type:'pkcs8'}).toString('base64');
  const fetcher=async(url,opts)=>{
    if(url.includes('oauth2'))return Response.json({access_token:'isolated-access',expires_in:3600});
    if(url.endsWith(':batchGet')){begins++;const body=JSON.parse(opts.body);assert.deepEqual(body.newTransaction,{readWrite:{}});return Response.json([{transaction:'isolated-'+begins},{found:{name:body.documents[0],fields:{revision:{integerValue:'1'}}}}]);}
    if(url.endsWith(':rollback'))return Response.json({});
    if(url.endsWith(':commit')){commits++;const body=JSON.parse(opts.body);assert.equal(body.writes.length,1);return commits===1?Response.json({error:{status:'ABORTED'}},{status:409}):Response.json({commitTime:'isolated'});}
    return Response.json({fields:{revision:{integerValue:'1'}}});
  };
  const db=createFirestore({env,fetcher});await db.transaction(async tx=>{callbacks++;await tx.getAll(['casinoRuns/test-user']);tx.set('casinoRuns/test-user',{revision:2});});
  assert.equal(callbacks,2);assert.equal(commits,2);
});
test('production page contains no fixture controls, and account transport refreshes once while preserving the operation body',async()=>{
  const html=fs.readFileSync(path.join(__dirname,'../treasure.html'),'utf8');assert.doesNotMatch(html,/id="fixture"|id="loadFixture"|preview-bar|href="\/preview\//);
  const source=fs.readFileSync(path.join(__dirname,'../js/ui/casinoClient.js'),'utf8'),seen=[],tokens=[];
  const identity={uid:'test-user',getIdToken:async refresh=>{tokens.push(refresh);return 'isolated-token';}};
  const context=vm.createContext({window:{},location:{protocol:'https:',hostname:'uptocard.netlify.app',origin:'https://uptocard.netlify.app'},AuthManager:{init(){},onAuthChanged:fn=>fn(identity),getCurrentUser:()=>identity},setTimeout,clearTimeout,fetch:async(url,opts)=>{seen.push({url,opts});return {status:seen.length===1?401:200};}});
  vm.runInContext(source,context);await context.window.CasinoClient.request('action',{method:'POST',body:'same-operation'});
  assert.deepEqual(tokens,[false,true]);assert.equal(seen[0].opts.body,seen[1].opts.body);assert.match(seen[0].url,/\.netlify\/functions\/casino\?endpoint=action/);
});
test('Firestore starts and reads in one batch RPC, preserving requested order and committing atomically',async()=>{
  const {createFirestore}=await moduleAt('netlify/lib/casino-firestore.mjs');const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});const calls=[];
  const env=key=>key.endsWith('EMAIL')?'isolated@example.invalid':privateKey.export({format:'der',type:'pkcs8'}).toString('base64');
  const fetcher=async(url,opts)=>{
    if(url.includes('oauth2'))return Response.json({access_token:'test-access',expires_in:3600});
    calls.push(url.split(':').at(-1));const body=JSON.parse(opts.body);
    if(url.endsWith(':batchGet'))return Response.json([{transaction:'test-transaction'},{missing:body.documents[2]},{found:{name:body.documents[1],fields:{revision:{integerValue:'2'}}}},{found:{name:body.documents[0],fields:{revision:{integerValue:'1'}}}}]);
    assert.equal(body.transaction,'test-transaction');return Response.json({});
  };
  await createFirestore({env,fetcher}).transaction(async tx=>{assert.deepEqual(await tx.getAll(['users/test','casinoRuns/test','casinoRuns/test/receipts/once']),[{revision:1},{revision:2},null]);tx.set('casinoRuns/test',{revision:3});});
  assert.deepEqual(calls,['batchGet','commit']);
});
