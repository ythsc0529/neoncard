const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function client({platform='web',desktop=false,protocol='https:',provider='recaptcha-enterprise',key='public-fixture-key',sdk=true}={}){
 const calls=[];const appCheck=()=>({activate:(value,refresh)=>calls.push({type:'activate',value,refresh})});appCheck.ReCaptchaEnterpriseProvider=class{constructor(siteKey){this.siteKey=siteKey;}};
 const firebase={apps:[],initializeApp(){calls.push({type:'app'});firebase.apps.push({});},auth:()=>({}),firestore:()=>{calls.push({type:'firestore'});return{};},database:()=>({})};if(sdk)firebase.appCheck=appCheck;
 const window={NEONCARD_REPORT_CONFIG:{appCheckProvider:provider,appCheckSiteKey:key},location:{protocol},Capacitor:{getPlatform:()=>platform},DesktopBridge:{isDesktop:desktop}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/core/auth.js'),'utf8'),{window,firebase,navigator:{userAgent:''},console:{warn(){},log(){},error(){}}});
 return{api:window.AuthManager,calls};
}
test('遊戲Web登入在Firestore查核前啟動Enterprise驗證，多次初始化只啟動一次',()=>{
 const h=client();h.api.init();h.api.init();h.api.initializeAppCheck();assert.deepEqual(h.calls.map(c=>c.type),['app','activate','firestore']);assert.equal(h.calls[1].value.siteKey,'public-fixture-key');assert.equal(h.calls[1].refresh,true);
});
test('原生、Windows與自訂來源不誤套Web reCAPTCHA，保留平台登入流程',()=>{
 for(const options of [{platform:'android'},{platform:'ios'},{desktop:true},{protocol:'neoncard:'}]){const h=client(options);h.api.init();assert.equal(h.calls.some(c=>c.type==='activate'),false);assert.equal(h.calls.some(c=>c.type==='firestore'),true);}
});
test('既有v3仍相容；公開key未設定不會改動既有登入',()=>{
 const legacy=client({provider:'recaptcha-v3'});legacy.api.init();assert.equal(legacy.calls[1].value,'public-fixture-key');
 const missing=client({key:''});missing.api.init();assert.equal(missing.calls.some(c=>c.type==='activate'),false);
});
test('已設定Web驗證但SDK缺漏或provider錯誤時，不先讀Firestore',()=>{
 for(const options of [{sdk:false},{provider:'invalid'}]){const h=client(options);assert.throws(()=>h.api.init(),/安全驗證/);assert.equal(h.calls.some(c=>c.type==='firestore'),false);}
});
test('所有遊戲登入入口都先載入公開驗證設定及SDK',()=>{
 const root=path.join(__dirname,'..');let count=0;for(const name of fs.readdirSync(root).filter(name=>name.endsWith('.html'))){const html=fs.readFileSync(path.join(root,name),'utf8'),auth=html.indexOf('/core/auth.js');if(auth<0)continue;const config=html.indexOf('/data/reportingConfig.js'),sdk=html.indexOf('firebase-app-check-compat.js');assert.ok(sdk>=0&&config>sdk&&config<auth,name);assert.equal((html.match(/firebase-app-check-compat\.js/g)||[]).length,1,name);count++;}assert.ok(count>=12);
 const window={};vm.runInNewContext(fs.readFileSync(path.join(root,'js/data/reportingConfig.js'),'utf8'),{window});assert.equal(window.NEONCARD_REPORT_CONFIG.appCheckProvider,'recaptcha-enterprise');assert.ok(window.NEONCARD_REPORT_CONFIG.appCheckSiteKey);
});
