const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const Mode=require('../js/core/treasureMode.js');
const {loadCharacters}=require('../scratch/treasure-preview.cjs');
const characters=loadCharacters();
function setup(extras={}){
    const context=vm.createContext({window:{CharacterArt:{markup:card=>`<figure>${card.name||''}</figure>`}},...extras});
    vm.runInContext(read('js/ui/signatureMotion.js'),context);vm.runInContext(read('js/ui/casinoMotion.js'),context);vm.runInContext(read('js/ui/casinoStoryboardsV2.js'),context);vm.runInContext(read('js/ui/casinoStoryboardsV3.js'),context);return context;
}
const json=x=>JSON.parse(JSON.stringify(x));
test('thirteen distinct films, real character and item data, no RNG, complete beats and readable result hold',()=>{
    const c=setup(),api=c.window.CasinoMotion,scenes=c.window.SignatureMotion.scenes;
    assert.equal(api.registry.length,13);const films=new Set();
    for(const item of api.registry){
        const scene=scenes[item.kind],html=scene.markup(item.data);films.add(html.match(/data-film="([^"]+)"/)[1]);
        assert.ok(['入場','蓄勢','主動作','揭示','退場'].every(beat=>item.description.includes(beat)));
        assert.ok((scene.duration-scene.cues.at(-1)[0])*1.5-300>=3000,'settled result remains visible at least 3 seconds');
        assert.deepEqual(json(scene.cues.filter(cue=>cue[1]!==8).map(cue=>cue[1])),[1,2,5,6,3,7]);
        assert.doesNotMatch(html,/undefined|NaN/);
    }
    assert.equal(films.size,13);assert.doesNotMatch(read('js/ui/casinoMotion.js')+read('js/ui/casinoStoryboardsV2.js')+read('js/ui/casinoStoryboardsV3.js'),/Math\.random|GameRandom|drawRandom|updateInventory|grantCharacter/);
    assert.match(scenes.casinoRecruit.markup({character:{name:'真正角色'},duplicate:true,exp:280,rarity:'神話'}),/真正角色[\s\S]*280 EXP/);
    assert.doesNotMatch(scenes.casinoContract.markup({before:300,after:600,source:'<script>'}),/<script>/);
});
test('redesign replaces exactly the requested eight films, preserving all event routes, catalog identities and the other five scenes',()=>{
    const c=vm.createContext({window:{CharacterArt:{markup:card=>`<figure>${card.name||''}</figure>`}}});
    for(const name of ['signatureMotion','casinoMotion'])vm.runInContext(read('js/ui/'+name+'.js'),c);
    const api=c.window.CasinoMotion,registry=api.registry,items=[...registry],old={...c.window.SignatureMotion.scenes},events=api.events,play=api.playEvents;
    vm.runInContext(read('js/ui/casinoStoryboardsV2.js'),c);
    assert.deepEqual(json(c.window.CasinoMotionV2.kinds),['casinoDouble','casinoCoupon','casinoRecycle','casinoCat','casinoLens','casinoPass','casinoCheck','casinoRecruit']);
    assert.equal(api.events,events);assert.equal(api.playEvents,play);assert.equal(api.registry,registry);
    for(let i=0;i<registry.length;i++){
        const item=registry[i];assert.equal(item,items[i]);
        if(c.window.CasinoMotionV2.kinds.includes(item.kind)){
            assert.notEqual(c.window.SignatureMotion.scenes[item.kind],old[item.kind]);
            assert.match(c.window.SignatureMotion.scenes[item.kind].markup(item.data),/data-film="casino-v2-/);
        }else assert.equal(c.window.SignatureMotion.scenes[item.kind],old[item.kind]);
    }
    for(const file of ['treasure.html','scratch/signature-gallery.html'])assert.ok(read(file).indexOf('casinoStoryboardsV2.js')>read(file).indexOf('casinoMotion.js'));
});
test('replacement films distinguish undertaking from payment and preserve real values, material count, faces and candidate order',()=>{
    const scenes=setup().window.SignatureMotion.scenes;
    const check=scenes.casinoCheck.markup({stage:'activate',before:500,after:1500});
    assert.match(check,/再安全挑戰 3 輪/);assert.doesNotMatch(check,/500 → 1,500|金錢 ×3，已計入/);
    assert.match(scenes.casinoCheck.markup({stage:'complete',before:3601,after:10803}),/3,601 → 10,803/);
    assert.match(scenes.casinoCoupon.markup({stage:'discount',original:7000,cost:6900,discountUsed:500}),/實付[\s\S]*6,900[\s\S]*折抵 100/);
    const recycled=scenes.casinoRecycle.markup({stage:'recycle',amount:200,materialIds:['lens','check'],materials:['透視鏡','空白支票']});
    assert.equal((recycled.match(/class="cv2-r-food cv2-r-food/g)||[]).length,2);assert.match(recycled,/透視鏡、空白支票/);
    const pass=scenes.casinoPass.markup({characters:[{name:'乙'},{name:'甲'}],rarity:'神話'});assert.ok(pass.indexOf('乙')<pass.indexOf('甲'));
    const recruit=scenes.casinoRecruit.markup({character:{name:'真名'},duplicate:true,exp:315});assert.match(recruit,/真名[\s\S]*315 EXP/);assert.doesNotMatch(recruit,/新角色加入/);
    const lens=scenes.casinoLens.markup({cards:[{type:'item',item:'check',label:'空白支票'},{type:'money',label:'大錢袋 3,000'},{type:'bomb',label:'炸彈'}]});
    assert.ok(lens.indexOf('空白支票')<lens.indexOf('大錢袋'));assert.ok(lens.indexOf('大錢袋')<lens.indexOf('炸彈'));
});
test('current redesign changes only coupon and cat scene objects, preserving registry identities and real event routing',()=>{
    const c=vm.createContext({window:{CharacterArt:{markup:()=>''}}});
    for(const name of ['signatureMotion','casinoMotion','casinoStoryboardsV2'])vm.runInContext(read('js/ui/'+name+'.js'),c);
    const api=c.window.CasinoMotion,items=[...api.registry],old={...c.window.SignatureMotion.scenes},events=api.events,play=api.playEvents;
    vm.runInContext(read('js/ui/casinoStoryboardsV3.js'),c);
    assert.deepEqual(json(c.window.CasinoMotionV3.kinds),['casinoCoupon','casinoCat']);
    assert.deepEqual(json(c.window.CasinoMotionV3.reviewKinds),['casinoDouble','casinoCoupon','casinoCat']);
    assert.equal(api.events,events);assert.equal(api.playEvents,play);
    for(let i=0;i<items.length;i++){
        assert.equal(api.registry[i],items[i]);
        if(c.window.CasinoMotionV3.kinds.includes(items[i].kind))assert.notEqual(c.window.SignatureMotion.scenes[items[i].kind],old[items[i].kind]);
        else assert.equal(c.window.SignatureMotion.scenes[items[i].kind],old[items[i].kind]);
    }
    for(const file of ['treasure.html','scratch/signature-gallery.html'])assert.ok(read(file).indexOf('casinoStoryboardsV3.js')>read(file).indexOf('casinoStoryboardsV2.js'));
});
test('bag bursts deterministically from its own mouth; new films retain capped savings and actual money-card counts',()=>{
    const c=setup(),scenes=c.window.SignatureMotion.scenes;
    const data={stage:'gain',amount:1560},first=scenes.casinoDouble.markup(data),second=scenes.casinoDouble.markup(data);
    assert.equal(first,second);assert.match(first,/cv2-d-pump/);assert.match(first,/cv2-d-bag/);assert.match(first,/\+1,560/);
    assert.equal((first.match(/class="cv2-d-spray"/g)||[]).length,72);
    assert.equal((first.match(/translate\(455 205\)/g)||[]).length,72);
    assert.equal((first.match(/class="cv2-d-settled"/g)||[]).length,48);
    const coupon=scenes.casinoCoupon.markup({stage:'discount',original:7000,cost:6900,discountUsed:500});
    assert.match(coupon,/6,900/);assert.match(coupon,/折抵 100/);assert.match(coupon,/累計折抵 500 \/ 500/);
    assert.doesNotMatch(scenes.casinoCoupon.markup({stage:'activate',discountUsed:0}),/原價|折抵 NaN|實付/);
    for(const remaining of [0,1,2,3]){
        const html=scenes.casinoCat.markup({stage:'gain',amount:1300,remaining});
        assert.equal((html.match(/class="cv3-c-order is-waiting"/g)||[]).length,remaining);
        assert.equal((html.match(/class="cv3-c-order is-done"/g)||[]).length,3-remaining);
        assert.match(html,new RegExp('剩 '+remaining+' 張錢牌'));assert.match(html,/\+1,300/);
    }
    const active=scenes.casinoCat.markup({stage:'activate'});assert.match(active,/接下來 3 張錢牌/);assert.doesNotMatch(active,/本張實得/);
});
test('every active item uses its own committed event; lens and alchemy carry exact faces/material/outputs',()=>{
    const c=setup(),api=c.window.CasinoMotion;let doc=Mode.transition(Mode.newDocument(),{type:'start'},{characters,rng:()=>.5}).doc;
    doc.run.round=5;doc.run.money=1000;doc.run.lensObtained=true;
    doc.run.items=Mode.Data.items.map((item,i)=>({uid:i+1,id:item.id,acquired:0}));doc.run.nextItem=13;
    for(const item of Mode.Data.items.filter(item=>item.kind==='active')){
        const before=structuredClone(doc),action={type:'use',item:before.run.items.find(i=>i.id===item.id).uid,other:1};
        const {doc:after,result}=Mode.transition(before,action,{characters,rng:()=>.8});
        const events=api.events(Mode.view(before),Mode.view(after),action,result,characters);
        assert.equal(events.length,1);assert.equal(events[0].kind,'casino'+item.id[0].toUpperCase()+item.id.slice(1));
        if(item.id==='lens')assert.deepEqual(json(events[0].data.cards.map(card=>card.type)),after.run.board.cards.map(card=>card.type));
        if(item.id==='dice'){assert.equal(events[0].data.material,'double');assert.deepEqual(json(events[0].data.items.map(i=>i.id)),result.items);}
        if(item.id==='contract'){assert.equal(events[0].data.before,1000);assert.equal(events[0].data.after,2000);}
    }
});
test('passive map, cash effects and check completion only animate when their real transition occurs',()=>{
    const api=setup().window.CasinoMotion,before={run:{money:500,items:[],effects:{double:1,cat:2,magnet:1,map:1,check:1}}},after={run:{money:9000,effects:{cat:1}}};
    const events=api.events(before,after,{type:'pick'},{card:{type:'money'},gained:1000,magnet:400,mapBonus:2000,tripled:true},characters);
    assert.deepEqual(json(events.map(e=>e.kind)),['casinoDouble','casinoMagnet','casinoCat','casinoMap','casinoCheck']);
    assert.equal(events.at(-1).data.before,3000);assert.equal(events.at(-1).data.after,9000);
    assert.equal(api.events(before,after,{type:'pick'},{card:{type:'bomb'}},characters).length,0);
    assert.equal(api.events({run:{effects:{}}},{run:{effects:{map:3}}},{type:'continue'},{},characters)[0].kind,'casinoMap');
    assert.equal(api.events({run:{effects:{map:2}}},{run:{effects:{map:2}}},{type:'continue'},{},characters).length,0);
});
test('shop effects show exact discount, recycled materials and two actual candidates without granting both',()=>{
    const api=setup().window.CasinoMotion;
    const before={run:{money:2000,discountUsed:300,items:[{uid:1,id:'double'},{uid:2,id:'check'}],effects:{}}};
    const after={run:{money:1700,discountUsed:500,discount:true,canRecycle:true,effects:{}}};
    const stop=api.events(before,after,{type:'stop'},{},characters);assert.deepEqual(json(stop.map(e=>e.kind)),['casinoCoupon','casinoRecycle']);
    const recycled=api.events(before,after,{type:'recycle',items:[2]},{recycled:100},characters)[0];assert.deepEqual(json(recycled.data.materialIds),['check']);assert.deepEqual(json(recycled.data.materials),['空白支票']);
    const bought=api.events(before,after,{type:'buy'},{cost:300,pending:[1,23]},characters);assert.equal(bought[0].data.original,500);assert.equal(bought[0].data.cost,300);
    assert.equal(bought[1].kind,'casinoPass');assert.deepEqual(json(bought[1].data.characters.map(c=>c.id)),[1,23]);
    const chosen=api.events(before,after,{type:'choose'},{reward:{name:'戰士',rarity:'COMMON',duplicate:true,exp:30}},characters);assert.equal(chosen[0].data.character.id,1);assert.equal(chosen[0].data.exp,30);
});
test('full queue plays all films in order, locks the UI, restores prior inert state, and cleans every timer',async()=>{
    let now=0,id=0;const timers=new Map(),layers=new Set(),events=[],controls=[{inert:false},{inert:true}];
    const c=setup({document:{querySelectorAll:()=>controls,createElement:()=>({dataset:{},setAttribute(){},classList:{add(phase){events.push({phase,at:now});}},remove(){layers.delete(this);events.push({end:now});}}),body:{appendChild(layer){assert.equal(layers.size,0);layers.add(layer);events.push({start:now});}}},setTimeout(fn,delay){const key=++id;timers.set(key,{fn,at:now+delay});return key;},clearTimeout(key){timers.delete(key);}});
    const api=c.window.CasinoMotion;let done=false;
    const pending=api.playEvents(api.registry.map(item=>({kind:item.kind,data:item.data}))).then(()=>{done=true;});
    assert.equal(controls[0].inert,true);
    for(let step=0;step<200&&!done;step++){
        for(let i=0;i<5;i++)await Promise.resolve();
        const timer=[...timers.entries()].sort((a,b)=>a[1].at-b[1].at)[0];if(timer){timers.delete(timer[0]);now=timer[1].at;timer[1].fn();}
    }
    await pending;assert.equal(layers.size,0);assert.equal(timers.size,0);assert.deepEqual(controls.map(c=>c.inert),[false,true]);
    assert.equal(events.filter(e=>e.start!==undefined).length,13);
    const ready=events.filter(e=>e.phase==='phase-7'),exit=events.filter(e=>e.phase==='phase-4');
    for(let i=0;i<13;i++)assert.ok(exit[i].at-ready[i].at>=3000);
});
test('UI waits for the committed animation before reward modal, black-market choices or next round',async()=>{
    const source=read('js/ui/treasure.js'),functions=source.slice(source.indexOf('    async function send('),source.indexOf('    function rewardModal('));
    const trace=[];let finish;
    const c=vm.createContext({state:{revision:1,run:{phase:'picking'}},busy:false,pendingRequest:null,lastResult:null,pendingKey:'isolated',ALL_CHARACTERS:characters,
        sessionStorage:{setItem(){},removeItem(){}},$:()=>({hidden:false,append(){}}),document:{querySelector:()=>({scrollIntoView(){}})},crypto:{randomUUID:()=> 'operation'},setTimeout:fn=>fn(),render(){},showError(){},rewardModal(){trace.push('reward');},pendingChoice(){trace.push('choose');},
        CasinoMotion:{events:()=>[{}],playEvents:()=>new Promise(resolve=>{trace.push('film');finish=resolve;})},
        fetch:async()=>({ok:true,json:async()=>({state:{revision:2,run:{phase:'shop',pending:[1,23]}},result:{reward:{name:'戰士'}}})})});
    vm.runInContext('function lock(value){busy=value;}'+functions,c);const pending=vm.runInContext("act({type:'buy',product:'common'})",c);
    for(let i=0;i<8;i++)await Promise.resolve();assert.deepEqual(trace,['film']);assert.equal(c.busy,true);finish();await pending;assert.deepEqual(trace,['film','reward','choose']);assert.equal(c.busy,false);
});
test('black-market candidate order stays identical between the movie and the selection list',()=>{
    const source=read('js/ui/treasure.js');let options;
    const c=vm.createContext({state:{run:{pending:[23,1]}},ALL_CHARACTERS:characters,showRoster:value=>{options=value;}});
    vm.runInContext(source.slice(source.indexOf('    function pendingChoice('),source.indexOf('    async function showTicketPools(')),c);
    vm.runInContext('pendingChoice()',c);assert.deepEqual(Array.from(options.characters,c=>c.id),[23,1]);
});
test('replayed requests do not replay films; film failure preserves committed rewards and unlocks the UI',async()=>{
    const source=read('js/ui/treasure.js'),functions=source.slice(source.indexOf('    async function send('),source.indexOf('    function rewardModal('));
    for(const replayed of [true,false]){
        const trace=[],storage=new Map();
        const c=vm.createContext({state:{revision:1},busy:false,pendingRequest:null,lastResult:null,pendingKey:'preview',ALL_CHARACTERS:characters,
            sessionStorage:{setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},$:()=>({hidden:false,append(){}}),document:{querySelector:()=>({scrollIntoView(){}})},crypto:{randomUUID:()=> 'same-operation'},setTimeout:fn=>fn(),render(){},showError(){trace.push('film error');},rewardModal(){trace.push('reward');},pendingChoice(){},
            CasinoMotion:{events:()=>[{}],playEvents:async()=>{trace.push('film');throw Error('test film failure');}},
            fetch:async()=>({ok:true,json:async()=>({replayed,state:{revision:2,run:{phase:'shop'}},result:{reward:{name:'戰士'}}})})});
        vm.runInContext('function lock(value){busy=value;}'+functions,c);await vm.runInContext("act({type:'buy'})",c);
        assert.deepEqual(trace,replayed?['reward']:['film','film error','reward']);assert.equal(c.state.revision,2);assert.equal(c.busy,false);assert.equal(c.pendingRequest,null);assert.equal(storage.size,0);
    }
});
