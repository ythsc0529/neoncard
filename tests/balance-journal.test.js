const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
function context(){const c=vm.createContext({window:{},document:{readyState:'complete',getElementById:()=>null}});vm.runInContext(read('js/data/balanceUpdates.js'),c);vm.runInContext(read('js/ui/balanceJournal.js'),c);return c;}
function announcement({version='2.8.22',seen=null,storageFails=false}={}){
    const c=context(),elements=new Map(),events={},stored=new Map(seen?[['neoncard:lastSeenBalanceVersion',seen]]:[]);
    const make=()=>({textContent:'',children:[],classList:{active:false,add(){this.active=true;},remove(){this.active=false;},contains(){return this.active;}},replaceChildren(){this.children=[];},append(child){this.children.push(child);},focus(){c.document.activeElement=this;}});
    c.document={getElementById:id=>{if(!elements.has(id))elements.set(id,make());return elements.get(id);},createElement:make,activeElement:make(),addEventListener:(key,fn)=>events[key]=fn};
    c.window.APP_VERSION=version;c.window.localStorage={getItem:key=>{if(storageFails)throw Error('disabled');return stored.get(key)||null;},setItem:(key,value)=>{if(storageFails)throw Error('disabled');stored.set(key,value);}};
    vm.runInContext(read('js/ui/balanceAnnouncement.js'),c);
    return {c,api:c.window.BalanceAnnouncement,elements,stored,events,el:id=>c.document.getElementById(id)};
}
test('本版181筆記錄、分類合計與角色ID一致，歷史資料包含舊名稱和逐項差異',()=>{
    const c=context(),release=c.window.BALANCE_UPDATES[0],counts=c.window.BalanceJournal.getCounts(release);
    assert.equal(release.version,'2.8.22');assert.equal(release.entries.length,181);
    assert.deepEqual(JSON.parse(JSON.stringify(counts)),{buff:84,nerf:26,adjustment:54,rename:17});
    assert.equal(new Set(release.entries.map(e=>e.id)).size,181);assert.ok(release.entries.every(e=>e.id>=1&&e.id<=304&&e.changes.length));
    assert.equal(release.entries.find(e=>e.id===220).previousName,'綠褲子');
    assert.match(release.entries.find(e=>e.id===100).changes.join(''),/必定/);
    assert.equal(release.entries.find(e=>e.id===282).category,'buff');
    assert.equal(release.entries.find(e=>e.id===166).category,'adjustment');
    assert.match(release.entries.find(e=>e.id===166).changes.join(''),/CD 0 → 1/);
});
test('搜尋可組合分類、舊角色名稱及技能，不符合條件時回傳空集合',()=>{
    const c=context(),release=c.window.BALANCE_UPDATES[0],filter=c.window.BalanceJournal.filterEntries;
    assert.deepEqual(Array.from(filter(release,'all','綠褲子'),e=>e.name),['瘋伊']);
    assert.deepEqual(Array.from(filter(release,'all','後仰'),e=>e.name),[]); // Unchanged skills need not appear in a patch journal.
    assert.ok(filter(release,'nerf','虛式').some(e=>e.id===216));
    assert.equal(filter(release,'buff','虛式').length,0);assert.equal(filter(release,'all','完全不存在的角色').length,0);
});
test('只宣告已安裝的版本；首次登入顯示本版數量與完整調整入口',()=>{
    const h=announcement();assert.equal(h.api.maybeShow(),true);
    assert.equal(h.el('balanceAnnouncementTitle').textContent,'角色大調整');assert.equal(h.el('balanceAnnouncement-buff').textContent,84);
    assert.equal(h.el('balanceAnnouncementLink').href,'balance.html?version=2.8.22');assert.equal(h.el('balanceAnnouncementHighlights').children.length,1);
    assert.equal(h.api.maybeShow(),false);assert.equal(announcement({version:'2.8.21'}).api.maybeShow(),false);
});
test('關閉與查看詳細記錄會保存已讀，重開同版本不再自動顯示且焦點能返回',()=>{
    const h=announcement(),original=h.c.document.activeElement;h.api.maybeShow();h.api.close();
    assert.equal(h.stored.get('neoncard:lastSeenBalanceVersion'),'2.8.22');assert.equal(h.c.document.activeElement,original);
    assert.equal(announcement({seen:'2.8.22'}).api.maybeShow(),false);
    const linked=announcement();linked.api.maybeShow();linked.el('balanceAnnouncementLink').onclick();assert.equal(linked.stored.get('neoncard:lastSeenBalanceVersion'),'2.8.22');
});
test('儲存功能不可用仍可關閉；Esc及Tab保留公告可操作性',()=>{
    const h=announcement({storageFails:true});assert.equal(h.api.maybeShow(),true);
    const key=k=>({key:k,preventDefault(){},shiftKey:false});h.events.keydown(key('Tab'));assert.equal(h.c.document.activeElement,h.el('balanceAnnouncementClose'));
    h.events.keydown(key('Escape'));assert.equal(h.el('versionLogModal').classList.active,false);assert.equal(h.api.maybeShow(),false);
});
test('大廳由實際版本公告，新調整頁不需要帳號或雲端讀寫',()=>{
    const home=read('index.html'),page=read('balance.html');assert.match(home,/BalanceAnnouncement\?\.maybeShow/);assert.doesNotMatch(home,/LOG_VERSION = '2\.5\.1'/);
    assert.match(home,/href="balance\.html\?version=2\.8\.22"/);assert.match(page,/balanceVersion/);assert.match(page,/balanceSearch/);assert.match(page,/balanceFilters/);
    assert.doesNotMatch(page,/firebase|AuthManager|UserProfile/);
    assert.doesNotMatch(page,/看看你的王牌|每一次調整，都有跡可循/);
    assert.doesNotMatch(read('js/data/balanceUpdates.js'),/隨便你、聖女、K／L 型戰機等角色迎來|扁佛狹「高科技」改為必定成功；角色/);
});
