const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto').webcrypto;
const read=file=>fs.readFileSync(require('node:path').join(__dirname,'..',file),'utf8');
function reporting(){
  const records=new Map(),writes=[];let release,fail=false,held=false;
  const db={collection:collection=>({doc:id=>({path:collection+'/'+id,get:async options=>{assert.equal(options.source,'server');return snap(collection+'/'+id);}})}),runTransaction:async callback=>{
    await callback({get:async ref=>snap(ref.path),set:(ref,value)=>writes.push([ref.path,value])});
    if(held)await new Promise(resolve=>release=resolve);
    if(fail){writes.length=0;throw Object.assign(new Error('network failed'),{code:'unavailable'});}
    for(const [key,value]of writes.splice(0))records.set(key,value);
  }};
  function snap(key){return{exists:records.has(key),data:()=>records.get(key)}}
  const window={crypto,navigator:{onLine:true},AuthManager:{getCurrentUser:()=>({uid:'test-user',displayName:'玩家'}),getDb:()=>db},firebase:{firestore:{FieldValue:{serverTimestamp:()=>({serverTimestamp:true})}}},NPC_PROFILES:{'阿哲':{}}};
  const ctx=vm.createContext({window,Uint8Array,console});vm.runInContext(read('js/core/reporting.js'),ctx);
  return{api:window.PlayerReporting,window,records,writes,hold:()=>held=true,release:()=>release(),fail:value=>fail=value};
}
test('每個模式的新局、重賽、重新整理取代整份對手快照',()=>{
  const h=reporting();let previous;
  for(const mode of ['ranked','casual','friend','ranked','casual']){
    const current=h.api.begin({mode,opponentId:'NPC_阿哲',opponentName:'阿哲'});assert.notEqual(current.matchId,previous);previous=current.matchId;
    h.api.begin({mode});assert.equal(h.api.snapshot().opponentId,'');h.api.identify('human-b','真人');assert.equal(h.api.snapshot().opponentId,'human-b');
    h.api.clear();assert.equal(h.api.snapshot(),null);
  }
});
test('真人、排位NPC、休閒NPC的送出共用真實交易與最小收據',async()=>{
  for(const [mode,target]of [['ranked','human-b'],['ranked','NPC_阿哲'],['casual','NPC_阿哲'],['casual','human-b'],['friend','human-b']]){
    const h=reporting();h.records.set('users/human-b',{});h.api.begin({mode,opponentId:target,opponentName:'<img onerror=alert(1)>',reporterName:'快照玩家'});
    const result=await h.api.submit(h.api.snapshot(),'other','<script>literal</script>');
    const report=h.records.get('reports/'+result.caseId);assert.equal(report.opponentType,target.startsWith('NPC_')?'npc':'human');assert.equal(report.participation,'client_claim_only');assert.equal(report.reporterName,'快照玩家');
    assert.equal(report.description,'<script>literal</script>');assert.deepEqual(Object.keys(h.records.get('reportReceipts/'+result.caseId)).sort(),['caseId','receivedAt','reporterUid']);
  }
});
test('連點共用同一次進行中交易；未取得伺服器確認前不回傳成功',async()=>{
  const h=reporting();h.hold();h.api.begin({mode:'casual',opponentId:'unknown',opponentName:'對手'});const snapshot=h.api.snapshot();
  let done=0;const a=h.api.submit(snapshot,'other').then(()=>done++),b=h.api.submit(snapshot,'other').then(()=>done++);
  await new Promise(resolve=>setImmediate(resolve));assert.equal(done,0);assert.equal(h.writes.length,3);h.release();await Promise.all([a,b]);assert.equal(done,2);assert.equal(h.records.size,3);
  await h.api.submit(snapshot,'cheating','重新開啟表單');assert.equal(h.records.size,3);
});
test('離線不排隊、未登入拒絕、失敗後同一ID可重試、不明目標不推定真人',async()=>{
  const h=reporting();h.api.begin({mode:'friend',opponentId:'missing',opponentName:'對手'});const snapshot=h.api.snapshot();
  h.window.navigator.onLine=false;await assert.rejects(h.api.submit(snapshot,'afk'),/離線/);assert.equal(h.records.size,0);
  h.window.navigator.onLine=true;h.fail(true);await assert.rejects(h.api.submit(snapshot,'afk'));assert.equal(h.records.size,0);
  h.fail(false);const result=await h.api.submit(snapshot,'afk');assert.equal(h.records.get('reports/'+result.caseId).opponentType,'unknown');
  h.window.AuthManager.getCurrentUser=()=>null;await assert.rejects(h.api.submit(snapshot,'afk'),/登入/);
  h.window.AuthManager.getCurrentUser=()=>({uid:'test-user'});await assert.rejects(h.api.submit(snapshot,'other','x'.repeat(501)),/500/);
});

test('送出檢舉共用登入時的App Check，不重複初始化Web驗證',async()=>{
 const h=reporting();let starts=0;h.window.AuthManager.initializeAppCheck=()=>{starts++;};h.window.NEONCARD_REPORT_CONFIG={appCheckProvider:'recaptcha-enterprise',appCheckSiteKey:'public-fixture'};
 h.api.begin({mode:'casual',opponentId:'unknown',opponentName:'對手'});await h.api.submit(h.api.snapshot(),'other');assert.equal(starts,1);
});
function settlement(mode='friend'){
  const intervals=new Map(),timeouts=[],nodes=new Map(),storage=new Map();let closed,opened=0;
  const node=()=>({classList:{add(){},remove(){}},style:{},textContent:'',innerHTML:'',disabled:false});
  const window={PlayerReporting:{snapshot:()=>({matchId:'current',opponentName:'對手'}),clear(){}},ReportDialog:{open:(_,cb)=>{opened++;closed=cb}}};
  const ctx=vm.createContext({window,localStorage:{getItem:key=>storage.get(key),removeItem:key=>storage.delete(key)},sessionStorage:{setItem:(k,v)=>storage.set(k,v)},location:{href:'game.html'},NetManager:{sendAction(){}},GameState:{mode:'online',player1:{name:'我方'},player2:{name:'對手'}},document:{getElementById:id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)}},setTimeout:fn=>{timeouts.push(fn);return fn},clearTimeout:()=>{},setInterval:fn=>{intervals.set(fn,fn);return fn},clearInterval:id=>intervals.delete(id)});
  ctx.requestAnimationFrame=()=>{};
  vm.runInContext(read('js/ui/settlement.js'),ctx);const api=window.GameSettlement;
  api.show('我方',{mode,iWon:true});for(let i=0;i<3;i++)api._nextStep();timeouts.splice(0).forEach(fn=>fn());
  return{api,ctx,nodes,window,intervals,tick:()=>[...intervals.values()].forEach(fn=>fn()),close:()=>closed(),get opened(){return opened}};
}
test('真人、NPC排位、休閒與好友結算皆有相同檢舉按鈕',()=>{
  for(const mode of ['ranked','ranked_bot','casual','friend']){
    const h=settlement(mode);assert.match(h.nodes.get('settlementBody').innerHTML,/GameSettlement\._report\(\)/);h.api._report();assert.equal(h.opened,1);
  }
});
test('好友自動退出、對手離開及重賽倒數不會中斷檢舉；關閉後繼續',()=>{
  for(const route of ['auto','left','rematch']){
    const h=settlement();if(route==='left')h.api.onOpponentLeft();if(route==='rematch')h.api._startRematchCountdown();
    h.api._report();for(let i=0;i<40;i++)h.tick();assert.equal(h.ctx.location.href,'game.html');
    h.api._exitToLobby();assert.equal(h.ctx.location.href,'game.html');
    h.close();if(route!=='rematch'){for(let i=0;i<40;i++)h.tick();assert.equal(h.ctx.location.href,'index.html');}
  }
});
test('填寫時收到遠端重賽通知延後到關閉；新結算不沿用舊倒數',()=>{
  const h=settlement();let navigated=0;h.api._report();assert.equal(h.api.deferNavigation(()=>navigated++),true);assert.equal(navigated,0);h.close();assert.equal(navigated,1);
  h.api.show('勝者',{mode:'casual'});assert.equal(h.intervals.size,0);assert.equal(h.api.deferNavigation(()=>{}),false);
});
test('真正的連線握手交換唯一對局ID，對手UID每次連線清空並重新辨認',()=>{
  function peer(host){
    const h=reporting(),handlers={},sent=[];h.api.begin({mode:'friend',reporterName:host?'房主':'來賓'});
    const ctx=vm.createContext({window:h.window,AuthManager:h.window.AuthManager,localStorage:{getItem:()=>null},SeededRNG:class{constructor(seed){this.seed=seed}next(){return .5}},console:{log(){}},setTimeout:()=>{},clearTimeout(){}});
    vm.runInContext(read('js/core/networkManager.js'),ctx);const net=h.window.NetManager;
    net.isHost=host;net.opponentUid='stale-uid';net.conn={open:true,on:(event,callback)=>handlers[event]=callback,send:packet=>sent.push(packet)};net.setupConnection();
    return {h,net,receive:packet=>handlers.data(packet),sent};
  }
  const host=peer(true),guest=peer(false);assert.equal(host.net.opponentUid,null);assert.equal(guest.net.opponentUid,null);
  host.receive({type:'player_info',uid:'guest-uid',name:'來賓'});guest.receive({type:'player_info',uid:'host-uid',name:'房主'});
  guest.receive(host.sent.find(packet=>packet.type==='seed'));
  assert.equal(host.h.api.snapshot().matchId,guest.h.api.snapshot().matchId);assert.equal(guest.h.api.snapshot().opponentId,'host-uid');assert.equal(host.h.api.snapshot().opponentId,'guest-uid');
});
test('實際遊戲初始化涵蓋五種匹配路徑，切換到手動人機會清除殘留NPC',()=>{
  const html=read('game.html'),start=html.indexOf("const mode = localStorage.getItem('gameMode') || 'classic';",html.indexOf('async function initGame()')),end=html.indexOf('// Set ranked match disconnect penalty flag',start);
  const cases=[['online','pvp',true,true,false,'ranked',''],['pve','pve',true,false,true,'ranked','NPC_阿哲'],['online','pvp',true,false,false,'casual',''],['pve','pve',true,false,false,'casual','NPC_阿哲'],['online','pvp',false,false,false,'friend',''],['classic','pve',false,false,true,null,null]];
  for(const [gameMode,gameType,competitive,ranked,botRanked,expected,target]of cases){
    const h=reporting();h.api.begin({mode:'ranked',opponentId:'NPC_舊對手'});
    const values={gameMode,gameType,fromCompetitiveMode:String(competitive),isRankedMatch:String(ranked),isBotRankedMatch:String(botRanked),botMatchName:'阿哲'};
    vm.runInNewContext(html.slice(start,end),{PlayerReporting:h.api,localStorage:{getItem:key=>values[key]}});
    const snapshot=h.api.snapshot();if(!expected){assert.equal(snapshot,null);continue;}assert.equal(snapshot.mode,expected);assert.equal(snapshot.opponentId,target);
  }
});
