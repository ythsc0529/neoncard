const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {isRestricted}=require('../netlify/lib/account-restrictions.cjs');
test('所有共用Firebase登入頁皆先載入處分檢查，涵蓋絕對路徑的賭場入口',()=>{
  const root=require('node:path').resolve(__dirname,'..');let checked=0;
  for(const file of fs.readdirSync(root).filter(name=>name.endsWith('.html'))){const source=fs.readFileSync(require('node:path').join(root,file),'utf8'),auth=source.indexOf('/core/auth.js');if(auth<0)continue;assert.ok(source.indexOf('/core/accountModeration.js')>=0&&source.indexOf('/core/accountModeration.js')<auth,file);checked++;}
  assert.ok(checked>=12);
});
test('伺服器到期邊界、永久停權與異常處置資料均正確限制',()=>{
  const now=Date.now();assert.equal(isRestricted(null,now),false);assert.equal(isRestricted({kind:'cleared'},now),false);
  assert.equal(isRestricted({kind:'permanent'},now),true);assert.equal(isRestricted({kind:'temporary',issuedAt:new Date(now-60000).toISOString(),durationSeconds:60},now),false);
  assert.equal(isRestricted({kind:'temporary',issuedAt:new Date(now-59999).toISOString(),durationSeconds:60},now),true);
  assert.equal(isRestricted({kind:'temporary',issuedAt:'bad',durationSeconds:60},now),true);
});
test('既有中繼服務拒絕停權帳號，查核失敗不洩漏中繼憑證',async()=>{
  const {createTurnHandler}=await import('../netlify/functions/turn-credentials.mjs');
  const env=key=>({EXPRESSTURN_USERNAME:'private-fixture',EXPRESSTURN_PASSWORD:'private-fixture'})[key];
  const request=()=>new Request('https://example.test',{method:'POST',headers:{Authorization:'Bearer fake.token'}});
  for(const [checkAccess,status]of [[async()=>false,403],[async()=>{throw Error('private-fixture')},503]]){
    const result=await createTurnHandler({env,verifyToken:async()=> 'uid',checkAccess})(request());assert.equal(result.status,status);assert.doesNotMatch(await result.text(),/private-fixture|iceServers/);
  }
});
test('既有賭場服務即使憑證有效，停權後不能讀取或執行發獎',async()=>{
  const {createCasinoService}=require('../netlify/lib/casino-service.cjs');let writes=0;
  const service=createCasinoService({characters:[],db:{transaction:async work=>work({getAll:async paths=>paths.map(path=>path.startsWith('accountRestrictions/')?{kind:'permanent'}:null),set(){writes++},update(){writes++}})}});
  await assert.rejects(service.read('user'),error=>error.status===403);
  await assert.rejects(service.execute('user',{operation:'valid-operation',revision:0,action:{type:'start'}}),error=>error.status===403);assert.equal(writes,0);
});
function client(notice,serverDenied=false,offline=false){
  const nodes=new Map();const node=key=>{if(!nodes.has(key))nodes.set(key,{style:{},hidden:false,textContent:'',onclick:null});return nodes.get(key)};
  const dialog={style:{},setAttribute(){},innerHTML:'',querySelector:node,querySelectorAll:()=>[],open:false,showModal(){this.open=true},close(){this.open=false}};
  const user={uid:'player'};let currentUser=user;const root={AuthManager:{getCurrentUser:()=>currentUser,getDb:()=>({collection:name=>({doc:()=>({get:async options=>{assert.equal(options.source,'server');if(offline)throw Error('offline');if(name==='accountNotices')return{exists:!!notice,data:()=>notice};if(serverDenied)throw{code:'permission-denied'};return{exists:false};}})})})}};
  vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../js/core/accountModeration.js'),'utf8'),{window:root,document:{createElement:()=>dialog,body:{append(){}}},location:{reload(){}},Date});
  return{api:root.AccountModeration,dialog,nodes,user,root,setUser:value=>currentUser=value};
}
test('玩家登入顯示原因與期限；手機時間已過期仍以伺服器拒絕為準',async()=>{
  const h=client({kind:'temporary',issuedAt:{toMillis:()=>1},durationSeconds:60,reason:'<script>literal</script>'},true);assert.equal(await h.api.check(h.user),false);
  assert.equal(h.dialog.open,true);assert.match(h.nodes.get('h2').textContent,/暫時停權/);assert.equal(h.nodes.get('[data-continue]').hidden,true);assert.match(h.nodes.get('[data-reason]').textContent,/<script>literal/);
  let prevented=false;h.dialog.oncancel({preventDefault(){prevented=true}});assert.equal(prevented,true);
});
test('玩家永久停權不可略過；到期、解除及未處分帳號可繼續；斷線拒絕放行',async()=>{
  for(const [notice,denied,offline,expected]of [[{kind:'permanent',reason:'原因'},false,false,false],[{kind:'cleared',reason:'更正處分'},false,false,true],[{kind:'temporary',reason:'到期',issuedAt:{toMillis:()=>1},durationSeconds:60},false,false,true],[null,false,false,true],[null,false,true,false]]){
    const h=client(notice,denied,offline);assert.equal(await h.api.check(h.user),expected);if(!expected)assert.equal(h.nodes.get('[data-continue]').hidden,true);
  }
});

test('切換帳號會關閉上一人的停權提示，不讓舊通知阻擋新帳號',async()=>{
  const h=client({kind:'permanent',reason:'舊帳號處分'});assert.equal(await h.api.check(h.user),false);assert.equal(h.dialog.open,true);
  const next={uid:'next-player'};h.setUser(next);h.root.AuthManager.getDb=()=>({collection:()=>({doc:()=>({get:async()=>({exists:false})})})});
  assert.equal(await h.api.check(next),true);assert.equal(h.dialog.open,false);
});

test('登出後重新登入同UID不沿用舊請求，舊回應不會清除新登入的去重紀錄',async()=>{
  const h=client(null),releases=[];let reads=0;
  h.root.AuthManager.getDb=()=>({collection:()=>({doc:()=>({get:()=>{reads++;return new Promise(resolve=>releases.push(()=>resolve({exists:false})));}})})});
  const old=h.api.check(h.user);h.setUser(null);await h.api.check(null);h.setUser(h.user);
  const current=h.api.check(h.user);assert.equal(reads,2);releases[0]();assert.equal(await old,false);
  const same=h.api.check(h.user);assert.equal(reads,2);releases[1]();assert.equal(await current,true);assert.equal(await same,true);assert.equal(h.dialog.open,false);
});
