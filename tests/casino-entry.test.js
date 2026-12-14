const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Mode=require('../js/core/treasureMode.js');
const source=fs.readFileSync(require('node:path').join(__dirname,'../js/ui/treasure.js'),'utf8');
function setup(fetcher){
    const ids=['entryModal','entryTitle','entryDescription','entrySpinner','entryButton','error','backpack','leave','outcome','cards'];
    const nodes=Object.fromEntries(ids.map(id=>[id,{textContent:'',hidden:false,disabled:false,dataset:{},open:id==='entryModal',children:[],showModal(){this.open=true;},close(){this.open=false;},append(){},hasAttribute(key){return key==='data-prior-disabled'&&Object.hasOwn(this.dataset,'priorDisabled');}}]));
    nodes.cards.children=Array.from({length:3},()=>({disabled:false,dataset:{},classList:{add(){}},setAttribute(){},hasAttribute(key){return key==='data-prior-disabled'&&Object.hasOwn(this.dataset,'priorDisabled');}}));
    const trace=[],storage=new Map();let serial=0;
    const c=vm.createContext({state:null,busy:false,pendingRequest:null,lastResult:null,pendingKey:'test-entry',preview:true,ALL_CHARACTERS:[],
        $:id=>nodes[id],sessionStorage:{getItem:key=>storage.get(key),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
        document:{querySelectorAll:()=>[nodes.entryButton,...nodes.cards.children],querySelector:()=>({scrollIntoView(){}})},
        CasinoClient:{request:fetcher},crypto:{randomUUID:()=>`entry-${++serial}`},setTimeout:fn=>fn(),render(){},backpack:()=>trace.push('backpack'),pendingChoice:()=>trace.push('choice'),rewardModal(){},showError:msg=>{nodes.error.textContent=msg;}});
    const entry=source.slice(source.indexOf('    function entryStatus('),source.indexOf('    function showModal('));
    const send=source.slice(source.indexOf('    async function send('),source.indexOf('    function rewardModal('));
    vm.runInContext(entry+send,c);return {nodes,c,trace,check:()=>vm.runInContext('checkEntry()',c)};
}
const fresh=()=>({...Mode.newDocument(),daily:{remaining:1}});
test('進場檢查用可見視窗阻擋開始，確認後由同一按鈕進場，沒有第二次確認',async()=>{
    let finish,starts=0;const s=setup(async(endpoint,options)=>{
        if(endpoint==='state')return new Promise(resolve=>{finish=()=>resolve(Response.json({state:fresh()}));});
        starts++;const action=JSON.parse(options.body).action;assert.equal(action.type,'start');return Response.json({state:Mode.view(Mode.transition(fresh(),action,{rng:()=>.5,characters:[]}).doc),result:{}});
    });
    const pending=s.check();assert.equal(s.nodes.entryModal.open,true);assert.equal(s.nodes.entrySpinner.hidden,false);assert.equal(s.nodes.entryButton.disabled,true);assert.equal(starts,0);
    finish();await pending;assert.match(s.nodes.entryTitle.textContent,/可以進場/);assert.equal(s.nodes.entryButton.disabled,false);assert.equal(starts,0);
    await s.nodes.entryButton.onclick();assert.equal(starts,1);assert.equal(s.nodes.entryModal.open,false);assert.equal(s.c.state.run.phase,'picking');
});
test('次數用完仍能查看永久背包，不會送出新進場；未完牌局一鍵恢復',async()=>{
    for(const phase of ['used','picking','shop']){
        const state=fresh();state.daily.remaining=0;
        if(phase!=='used'){state.run=Mode.transition(state,{type:'start'},{rng:()=>.5,characters:[]}).doc.run;state.run.phase=phase;}
        let actions=0;const s=setup(async endpoint=>{if(endpoint!=='state')actions++;return Response.json({state});});await s.check();
        if(phase==='used')assert.match(s.nodes.entryTitle.textContent,/次數已用完/);
        await s.nodes.entryButton.onclick();assert.equal(actions,0);assert.equal(s.nodes.entryModal.open,false);
        if(phase==='used')assert.deepEqual(s.trace,['backpack']);
    }
});
test('檢查失敗可在視窗重試，恢復後才允許進入',async()=>{
    let reads=0;const s=setup(async()=>++reads===1?Response.json({error:'隔離斷線'},{status:503}):Response.json({state:fresh()}));
    await s.check();assert.match(s.nodes.entryTitle.textContent,/無法確認/);assert.equal(s.nodes.entryDescription.textContent,'隔離斷線');assert.equal(s.nodes.entryModal.open,true);
    await s.nodes.entryButton.onclick();assert.match(s.nodes.entryTitle.textContent,/可以進場/);assert.equal(reads,2);
});
