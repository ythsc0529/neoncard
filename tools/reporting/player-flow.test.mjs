import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,setDoc} from 'firebase/firestore';
const require=createRequire(import.meta.url),game=require('firebase-game/compat/app').default,admin=require('firebase/compat/app').default;
require('firebase-game/compat/auth');require('firebase-game/compat/firestore');require('firebase/compat/auth');require('firebase/compat/firestore');
const read=file=>fs.readFileSync(new URL('../../'+file,import.meta.url),'utf8');
const config={apiKey:'demo-key',projectId:'demo-neoncard-player-flow',authDomain:'demo-neoncard-player-flow.firebaseapp.com'};
const normalize=value=>Array.isArray(value)?Array.from(value,normalize):value?.constructor?.name==='Object'?Object.fromEntries(Object.entries(value).map(([key,item])=>[key,normalize(item)])):value;
function databaseBridge(db){return{useEmulator(){},collection:db.collection.bind(db),runTransaction:callback=>db.runTransaction(tx=>callback({get:ref=>tx.get(ref),set:(ref,data)=>tx.set(ref,normalize(data)),update:(ref,data)=>tx.update(ref,normalize(data))}))};}
function noticeClient(auth,db){const nodes=new Map(),node=key=>{if(!nodes.has(key))nodes.set(key,{style:{},hidden:false,textContent:''});return nodes.get(key);};const dialog={open:false,style:{},setAttribute(){},querySelector:node,querySelectorAll:()=>[],showModal(){this.open=true;},close(){this.open=false;}};const window={AuthManager:{getCurrentUser:()=>auth.currentUser,getDb:()=>db}};vm.runInNewContext(read('js/core/accountModeration.js'),{window,document:{createElement:()=>dialog,body:{append(){}}},Date});return{api:window.AccountModeration,dialog,nodes};}
test('實際9.23玩家SDK→五種檢舉→11.10後台→暫停/永久/解除→玩家下次登入通知',async()=>{
 const env=await initializeTestEnvironment({projectId:config.projectId,firestore:{host:'127.0.0.1',port:8085,rules:read('firebase/reporting.rules')}}),apps=[],suffix=crypto.randomBytes(5).toString('hex');
 const seed=async(path,data)=>env.withSecurityRulesDisabled(ctx=>setDoc(doc(ctx.firestore(),path),data));
 function appFor(sdk,name){const app=sdk.initializeApp(config,name+'-'+suffix);apps.push(app);const auth=app.auth(),db=app.firestore();auth.useEmulator('http://127.0.0.1:9098',{disableWarnings:true});db.useEmulator('127.0.0.1',8085);return{app,auth,db};}
 async function player(name){const result=appFor(game,name);const payload=Buffer.from(JSON.stringify({sub:name+'-'+suffix,email:name+'-'+suffix+'@example.invalid'})).toString('base64url');await result.auth.signInWithCredential(game.auth.GoogleAuthProvider.credential('eyJhbGciOiJub25lIn0.'+payload+'.'));return result;}
 try{
  await env.clearFirestore();const target=await player('target');await seed('users/'+target.auth.currentUser.uid,{displayName:'調查對象'});await seed('reportNpcRegistry/NPC_阿哲',{registryVersion:1,source:'fixture'});
  const manager=appFor(admin,'moderator'),password=crypto.randomBytes(16).toString('hex');await manager.auth.createUserWithEmailAndPassword('flow_'+suffix+'@admin.neoncard.invalid',password);await seed('reportAdmins/'+manager.auth.currentUser.uid,{enabled:true,displayName:'隔離審查員'});
  const authFactory=Object.assign(()=>manager.auth,{Auth:admin.auth.Auth,EmailAuthProvider:admin.auth.EmailAuthProvider});const firestoreFactory=Object.assign(()=>databaseBridge(manager.db),{FieldValue:admin.firestore.FieldValue,FieldPath:admin.firestore.FieldPath});const adminWindow={NEONCARD_ADMIN_CONFIG:{firebase:config,emulator:true}};
  vm.runInNewContext(fs.readFileSync(new URL('../../admin-site/store.js',import.meta.url),'utf8'),{window:adminWindow,firebase:{initializeApp(){},auth:authFactory,firestore:firestoreFactory},location:{hostname:'127.0.0.1'},Date,fetch});adminWindow.AdminStore.init();const store=adminWindow.AdminStore;
  const cases=[];
  for(const [index,[mode,npc]]of [['ranked',false],['ranked',true],['casual',false],['casual',true],['friend',false]].entries()){
   const reporter=await player('reporter'+index),bridge=databaseBridge(reporter.db);let loseAcknowledgement=index===4;
   const window={crypto:crypto.webcrypto,navigator:{onLine:true},firebase:{firestore:{FieldValue:game.firestore.FieldValue}},AuthManager:{getCurrentUser:()=>reporter.auth.currentUser,getDb:()=>({...bridge,runTransaction:async callback=>{const result=await bridge.runTransaction(callback);if(loseAcknowledgement){loseAcknowledgement=false;throw Object.assign(Error('lost acknowledgement'),{code:'unavailable'});}return result;}})},NPC_PROFILES:{阿哲:{}},NEONCARD_REPORT_VERSION:'2.8.28'};
   vm.runInNewContext(read('js/core/reporting.js'),{window,Uint8Array,Date});const api=window.PlayerReporting;api.begin({mode,opponentId:npc?'NPC_阿哲':target.auth.currentUser.uid,opponentName:npc?'阿哲':'對手當時名稱',reporterName:'檢舉人當時名稱'});const snapshot=api.snapshot();
   if(index===0){window.navigator.onLine=false;await assert.rejects(api.submit(snapshot,'afk'),/離線/);window.navigator.onLine=true;}
   if(index===4)await assert.rejects(api.submit(snapshot,'afk','網路重試測試'),/lost acknowledgement/);
   const [receipt,duplicate]=await Promise.all([api.submit(snapshot,'afk','對局說明'),api.submit(snapshot,'afk','連點')]);assert.equal(receipt.caseId,duplicate.caseId);
   const row=await store.get(receipt.caseId);assert.equal(row.mode,mode);assert.equal(row.opponentType,npc?'npc':'human');assert.equal(row.reporterUid,reporter.auth.currentUser.uid);assert.equal(row.reporterName,'檢舉人當時名稱');assert.equal(row.status,'pending');assert.equal(row.participation,'client_claim_only');cases.push(row);
   await assert.rejects(reporter.db.collection('reports').limit(1).get({source:'server'}));
  }
  assert.equal((await store.page({queue:'pending'})).rows.length,5);assert.equal((await store.counts()).pending,5);assert.equal((await store.counts(target.auth.currentUser.uid)).total,3);
  const human=cases[0],notice=noticeClient(target.auth,target.db);const changes=(status,reason)=>({status,internalNote:'內部調查備註',resolution:reason,closeReason:reason});
  await store.save(human.id,0,changes('upheld','暫時處分測試'),{kind:'temporary',reason:'暫時處分測試',durationSeconds:60});assert.equal(await notice.api.check(target.auth.currentUser),false);assert.equal(notice.nodes.get('[data-continue]').hidden,true);assert.equal(notice.nodes.get('[data-reason]').textContent,'原因：暫時處分測試');
  await assert.rejects(target.db.collection('users').doc(target.auth.currentUser.uid).get({source:'server'}));const privateNotice=(await target.db.collection('accountNotices').doc(target.auth.currentUser.uid).get({source:'server'})).data();assert.deepEqual(Object.keys(privateNotice).sort(),['durationSeconds','issuedAt','kind','reason','version']);
  await store.save(human.id,1,changes('upheld','永久處分測試'),{kind:'permanent',reason:'永久處分測試',durationSeconds:0});assert.equal(await notice.api.check(target.auth.currentUser),false);assert.match(notice.nodes.get('h2').textContent,/永久停權/);
  await store.save(human.id,2,changes('dismissed','確認無違規測試'),{kind:'clear',reason:'確認無違規測試',durationSeconds:0});assert.equal(await notice.api.check(target.auth.currentUser),true);assert.equal(notice.nodes.get('[data-continue]').hidden,false);assert.match(notice.nodes.get('h2').textContent,/已解除/);assert.equal((await store.events(human.id)).rows.length,3);
  const npc=cases[1];await assert.rejects(store.save(npc.id,0,changes('upheld','不能套帳號停權'),{kind:'permanent',reason:'不能套帳號停權',durationSeconds:0}));assert.equal((await store.get(npc.id)).status,'pending');
 }finally{await env.clearFirestore();for(const app of apps.reverse())await app.delete();await env.cleanup();}
});
