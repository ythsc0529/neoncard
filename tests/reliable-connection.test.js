const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
function link(){
 const clock={now:1000},timers=new Map(),wire=[],history=[],peers={};let timerId=0;
 const schedule=(fn,ms,repeat=false)=>{const id=++timerId;timers.set(id,{fn,at:clock.now+ms,repeat:repeat?ms:0});return id;};
 class FakeDate extends Date{constructor(...args){super(...(args.length?args:[clock.now]));}static now(){return clock.now;}}
 function endpoint(name,host=false){
  let sessions=0;const handlers={},received=[],states=[],failures=[];
  const window={crypto:{randomUUID:()=>name+'-'+(++sessions)},AuthManager:{getCurrentUser:()=>({uid:name})}};
  const context=vm.createContext({window,AuthManager:window.AuthManager,Date:FakeDate,Math,console:{log(){},error(){}},localStorage:{getItem:()=>null},setTimeout:(fn,ms)=>schedule(fn,ms),clearTimeout:id=>timers.delete(id),setInterval:(fn,ms)=>schedule(fn,ms,true),clearInterval:id=>timers.delete(id),SeededRNG:class{constructor(seed){this.seed=seed;}next(){return(++this.seed%100)/100;}}});
  vm.runInContext(read('js/core/networkManager.js'),context);const net=window.NetManager;net.isHost=host;net.onDataReceived=action=>received.push(action);net.onDeliveryStateChange=state=>states.push(state);net.onDisconnected=error=>failures.push(error);
  const result={net,window,context,received,states,failures,handlers};
  result.connect=()=>{const activeHandlers={};result.handlers=activeHandlers;const conn={open:true,on:(event,fn)=>activeHandlers[event]=fn,send:packet=>{const item={from:name,to:name==='a'?'b':'a',packet:JSON.parse(JSON.stringify(packet))};history.push(item);wire.push(item);},close(){this.open=false;activeHandlers.close?.();}};net.conn=conn;net.setupConnection();return conn;};
  peers[name]=result;result.connect();return result;
 }
 function pump(drop=()=>false){let loops=0;while(wire.length){if(++loops>10000)throw Error('Unexpected delivery loop');const item=wire.shift();if(!drop(item))peers[item.to]?.handlers.data?.(item.packet);}}
 function advance(ms,drop){const end=clock.now+ms;for(;;){let next;for(const entry of timers)if(entry[1].at<=end&&(!next||entry[1].at<next[1].at))next=entry;if(!next)break;const [id,t]=next;clock.now=t.at;if(t.repeat)t.at+=t.repeat;else timers.delete(id);t.fn();pump(drop);}clock.now=end;pump(drop);}
 function jump(ms,drop){clock.now+=ms;for(const [id,t]of [...timers])if(t.at<=clock.now){if(t.repeat)t.at=clock.now+t.repeat;else timers.delete(id);t.fn();}pump(drop);}
 const a=endpoint('a',true),b=endpoint('b');pump();
 return{a,b,wire,history,timers,clock,pump,advance,jump,close(){a.net.disconnect();b.net.disconnect();}};
}
test('動作與最終狀態一起漏收時會主動重送，不依賴收件者先知道落後',()=>{
 const h=link();try{h.a.net.sendAction({type:'do_action',revision:1});h.a.net.sendAction({type:'battle_sync',snapshot:{revision:1}});h.pump(x=>x.from==='a'&&x.packet.type==='action');assert.equal(h.b.received.length,0);h.advance(3000);assert.deepEqual(h.b.received.map(x=>x.type),['do_action','battle_sync']);assert.equal(h.a.net.delivery.outbox.size,0);}finally{h.close();}
});
test('先到的狀態須等漏收動作，亂序／重複不會跳過或重播攻擊',()=>{
 const h=link();try{h.a.net.sendAction({type:'do_action',revision:1});h.a.net.sendAction({type:'battle_sync',revision:1});const first=h.wire[0];h.pump(x=>x===first);assert.equal(h.b.received.length,0);h.advance(3000);h.b.handlers.data(first.packet);assert.deepEqual(h.b.received.map(x=>x.type),['do_action','battle_sync']);assert.equal(h.a.net.delivery.outbox.size,0);}finally{h.close();}
});
test('ACK遺失只重送封包，不重播動作；回覆恢復即解除同步提示',()=>{
 const h=link();try{h.a.net.sendAction({type:'do_action'});const drop=x=>x.packet.type==='delivery_ack';h.pump(drop);h.advance(15000,drop);assert.equal(h.b.received.length,1);assert.equal(h.a.net.isRecovering,true);h.advance(3000);assert.equal(h.b.received.length,1);assert.equal(h.a.net.isRecovering,false);assert.deepEqual(h.a.states,['recovering','healthy']);}finally{h.close();}
});
test('投降訊息同樣確認收件與補送，避免對方留在未結束的對戰',()=>{
 const h=link();try{assert.equal(h.a.net.sendSurrender(),true);h.pump(()=>true);h.advance(3000);assert.deepEqual(h.b.received.map(x=>x.type),['surrender']);h.advance(10000);assert.equal(h.b.received.length,1);}finally{h.close();}
});
test('長動畫尚未結束，換角及互動選擇仍可進入遊戲佇列，避免互相等待',()=>{
 const h=link();try{const packets=[];h.b.net.onDataReceived=packet=>{packets.push(packet.type);return new Promise(()=>{});};for(const type of ['do_action','replace_required','sync_mahjong_choice','replace_death'])h.a.net.sendAction({type});h.pump();assert.deepEqual(packets,['do_action','replace_required','sync_mahjong_choice','replace_death']);assert.equal(h.a.net.delivery.outbox.size,0);}finally{h.close();}
});
test('重新連線清除舊佇列；舊連線、舊session及偽造ACK不能污染新局',()=>{
 const h=link();try{h.a.net.sendAction({type:'old'});const old=h.wire.shift().packet,oldHandler=h.b.handlers.data;h.a.net.disconnect();h.b.net.disconnect();h.a.connect();h.b.connect();h.pump();h.a.net.sendAction({type:'new'});oldHandler(old);h.b.handlers.data(old);h.a.handlers.data({type:'delivery_ack',session:old.delivery.session,from:h.b.net.delivery.session,sequence:1});assert.equal(h.a.net.delivery.outbox.size,1);h.pump();assert.deepEqual(h.b.received.map(x=>x.type),['new']);assert.equal(h.a.net.delivery.outbox.size,0);}finally{h.close();}
});
test('通道仍宣稱open但雙向完全不通，90秒後明確離開並清除重送工作',()=>{
 const h=link();h.a.net.sendAction({type:'do_action'});h.pump(()=>true);h.advance(100000,()=>true);assert.equal(h.a.failures.length,1);assert.equal(h.b.failures.length,1);assert.equal(h.a.failures[0].type,'delivery-timeout');assert.equal(h.a.net.connected,false);assert.equal(h.b.net.connected,false);assert.equal(h.a.net.delivery,null);assert.equal(h.timers.size,0);
});
test('手機背景暫停數分鐘後給新的恢復時間，不立即誤判斷線',()=>{
 const h=link();try{h.a.net.sendAction({type:'do_action'});h.pump(()=>true);h.advance(10000,()=>true);h.jump(300000,()=>true);assert.equal(h.a.failures.length,0);assert.equal(h.b.failures.length,0);h.advance(3000);assert.equal(h.b.received.length,1);assert.equal(h.a.net.delivery.outbox.size,0);}finally{h.close();}
});
test('舊版對手不支援ACK時不重送同一動作、不會因未知協定誤判斷線',()=>{
 const h=link();try{h.a.net.disconnect();h.a.connect();h.wire.length=0;h.a.handlers.data({type:'player_info',uid:'legacy',name:'舊版玩家'});const legacy=[];h.b.handlers.data=packet=>{if(packet.type==='action')legacy.push(packet.action);};for(let i=0;i<140;i++)h.a.net.sendAction({type:'legacy',i});h.pump();h.advance(100000);assert.equal(legacy.length,140);assert.equal(h.a.failures.length,0);assert.ok(h.a.net.delivery.outbox.size<=128);}finally{h.close();}
});
test('八十筆雙向動作在遺失、重複、亂序後保持完整順序及恰好一次入列',()=>{
 const h=link();try{for(let i=0;i<80;i++){h.a.net.sendAction({type:'move',i});h.b.net.sendAction({type:'move',i});}const original=h.wire.splice(0).reverse();for(const [i,item]of original.entries()){if(i%5===0)continue;h.wire.push(item);if(i%3===0)h.wire.push(item);}h.pump();h.advance(30000);for(const p of [h.a,h.b]){assert.deepEqual(p.received.map(x=>x.i),Array.from({length:80},(_,i)=>i));assert.equal(p.net.delivery.outbox.size,0);assert.equal(p.failures.length,0);}}finally{h.close();}
});
test('send拋錯不留下稍後會單方面執行的動作，且回傳失敗',()=>{
 const h=link();try{h.a.net.conn.send=()=>{throw Error('send failed');};assert.equal(h.a.net.sendAction({type:'attack'}),false);assert.equal(h.a.net.delivery.outbox.size,0);assert.equal(h.a.net.delivery.next,1);}finally{h.close();}
});

test('連線恢復提示暫停回合倒數，恢復後接續剩餘秒數而非重設60秒',()=>{
 const h=link(),html=read('game.html'),p=h.a,nodes=new Map();
 try{
  const node=id=>{if(!nodes.has(id))nodes.set(id,{hidden:true,style:{},textContent:''});return nodes.get(id);};
  Object.assign(p.context,{GameState:{mode:'online',phase:'battle',turnCount:1,currentPlayer:1},NetManager:p.net,document:{getElementById:node},getLocalPlayerKey:()=> 'player1',updateUI:()=>vm.runInContext('startTurnTimer()',p.context),fallbackAutoPlay(){throw Error('不應在同步等待時代打');}});
  const helpers=html.slice(html.indexOf('let turnTimerInterval ='),html.indexOf('function fallbackAutoPlay()'));
  const hook=html.slice(html.indexOf('NetManager.onDeliveryStateChange = state => {'),html.indexOf('NetManager.onDisconnected = reason => {'));
  vm.runInContext('let isProcessing=false;\n'+helpers+'\n'+hook+'\nstartTurnTimer();',p.context);
  h.advance(10000);assert.equal(Number(node('turnTimerSecs').textContent),50);
  p.net.sendAction({type:'pause-test'});const drop=x=>x.packet.type==='delivery_ack';h.pump(drop);h.advance(3000,drop);
  assert.equal(p.net.isRecovering,true);assert.equal(node('connectionRecoveryBanner').hidden,false);const remaining=vm.runInContext('suspendedTurnTimer.remaining',p.context);assert.equal(remaining,47000);
  h.advance(15000,drop);assert.equal(vm.runInContext('suspendedTurnTimer.remaining',p.context),remaining);assert.equal(vm.runInContext('turnTimerInterval',p.context),null);
  h.advance(3000);assert.equal(node('connectionRecoveryBanner').hidden,true);assert.equal(Number(node('turnTimerSecs').textContent),47);
 }finally{h.close();}
});

test('實際doAction與遠端處理器：A已動、B完全漏收，補送後雙方同回合且可讓B接著出手',async()=>{
 const h=link(),html=read('game.html');
 try{
  for(const p of [h.a,h.b]){
   const state={mode:'online',type:'pvp',phase:'battle',winner:null,currentPlayer:1,turnCount:1,firstPlayer:1,didSwapOrDie:{},battleLog:[],player1:{name:'甲',allCards:[],battleCard:{hp:100},standbyCards:[]},player2:{name:'乙',allCards:[],battleCard:{hp:100},standbyCards:[]},checkWin:()=>false,async endTurn(){this.currentPlayer=this.currentPlayer===1?2:1;this.turnCount++;},addLog(){}};
   let attacks=0;Object.assign(p.context,{GameState:state,NetManager:p.net,document:{getElementById:()=>({style:{},classList:{remove(){},add(){},contains(){return false;}}}),querySelectorAll:()=>[]},getLocalPlayerKey:()=>p===h.a?'player1':'player2',getLocalPlayerNumber:()=>p===h.a?1:2,updateUI(){},updateBattleLog(){},BattleSystem:{async normalAttack(_a,b){attacks++;b.hp-=20;p.window.GameRNG.next();}},Animations:{victory(){}},GameSettlement:{}});p.window.isDisguisedBot=()=>false;
   const helpers=html.slice(html.indexOf('let turnTimerInterval ='),html.indexOf('function fallbackAutoPlay()'));
   const remote=html.slice(html.indexOf('async function handleRemoteAction(action)'),html.indexOf('window.showMahjongSelectionModal ='));
   const action=html.slice(html.indexOf('async function doAction('),html.indexOf('// --- NPC AI Logic ---'));
   const receiver=html.slice(html.indexOf('NetManager.onDataReceived = (action) => {'),html.indexOf('NetManager.onPeerStateChange = async'));
   vm.runInContext(read('js/core/onlineBattleSync.js')+'\nlet isProcessing=false;\n'+helpers+'\ninitialBattleSynced=true;\n'+remote+'\n'+action+'\n'+receiver,p.context);p.state=state;p.attackCount=()=>attacks;
  }
  await vm.runInContext("doAction('attack')",h.a.context);h.pump(x=>x.from==='a'&&x.packet.type==='action');assert.equal(h.a.state.currentPlayer,2);assert.equal(h.b.state.currentPlayer,1);
  h.advance(3000);await vm.runInContext('remoteActionQueue',h.b.context);h.pump();assert.equal(h.a.state.currentPlayer,2);assert.equal(h.b.state.currentPlayer,2);assert.equal(h.a.state.player2.battleCard.hp,80);assert.equal(h.b.state.player2.battleCard.hp,80);
  assert.equal(h.a.attackCount(),1);assert.equal(h.b.attackCount(),1);
  await vm.runInContext("doAction('attack')",h.b.context);h.pump();await vm.runInContext('remoteActionQueue',h.a.context);h.pump();
  assert.equal(h.a.state.currentPlayer,1);assert.equal(h.b.state.currentPlayer,1);assert.equal(h.a.state.player1.battleCard.hp,80);assert.equal(h.b.state.player1.battleCard.hp,80);assert.equal(h.a.state.turnCount,3);assert.equal(h.b.state.turnCount,3);assert.equal(h.a.window.GameRNG.seed,h.b.window.GameRNG.seed);
 }finally{h.close();}
});
