const test=require('node:test');
const assert=require('node:assert/strict');
const map=require('../js/ui/chronicleMap.js');
const fs=require('node:fs');
const vm=require('node:vm');

test('atlas reveals only reached regions, including completed-only progress, without changing progress',()=>{
    const progress={unlockedNodes:{main_1_0:true},completedNodes:{}};
    const before=JSON.stringify(progress);
    const first=map.render(progress,'waste');
    assert.deepEqual(map.visibleRegions(progress).map(r=>r.id),['waste']);
    assert.match(first,/破碎程式碼荒原/);
    for(const name of ['手搖飲流域','至高數據塔','草東街','山海','資源回收筒']) assert.ok(!first.includes(name),name);
    assert.equal(JSON.stringify(progress),before);
    progress.completedNodes.main_2_0=true;
    assert.deepEqual(map.visibleRegions(progress).map(r=>r.id),['waste','valley']);
    assert.match(map.render(progress),/手搖飲流域/);
});

test('chapter positions reflect ground, tower and system floor perspectives',()=>{
    assert.equal(map.context('main_1',0),'waste');
    assert.equal(map.context('main_2',4),'valley');
    assert.equal(map.context('main_3',0),'tower');
    assert.equal(map.context('main_3',4),'valley');
    assert.equal(map.context('main_4',0),'street');
    assert.equal(map.context('main_4',4),'tower');
    for(const chapter of ['main_5','main_6','main_7']) assert.equal(map.context(chapter,0),'recycle');
});

test('all reached places have keyboard-operable map targets and no future story reveals',()=>{
    const progress={unlockedNodes:Object.fromEntries(map.regions.map(r=>[r.chapter+'_0',true]))};
    const svg=map.render(progress,'recycle');
    assert.equal((svg.match(/role="button" tabindex="0"/g)||[]).length,5);
    assert.equal((svg.match(/aria-pressed="true"/g)||[]).length,1);
    assert.match(svg,/目前章節/);
    assert.ok(!svg.includes('備取'));
    assert.ok(!svg.includes('核爆'));
    assert.ok(!svg.includes('第八章'));
    assert.match(svg,/class="atlas-future-fog"/,'future expansion stays fogged even after all current chapters');
    assert.ok(svg.includes(`viewBox="0 0 ${map.world.width} ${map.world.height}"`));
});

test('road junctions stay on land and only explicit bridge segments cross the river',()=>{
    const {roadNodes,roadEdges,roadShape,waterDistance}=map.geography;
    for(const [id,[x,y]] of Object.entries(roadNodes))assert.ok(waterDistance({x,y})>45,`${id} must be well clear of the riverbank`);
    for(const edge of roadEdges) {
        const distances=roadShape(edge).samples.map(waterDistance);
        if(edge.bridge) {
            assert.ok(distances[0]>45&&distances.at(-1)>45,'both bridge approaches sit on dry land');
            assert.ok(Math.min(...distances)<3,'bridge spans the actual river center');
        } else assert.ok(Math.min(...distances)>30,`${edge.from} → ${edge.to} may not run through water`);
    }
});

test('the planned road graph links all existing regions with bridges between distinct dry approaches',()=>{
    const {roadEdges}=map.geography,seen=new Set(['wasteGate']);
    for(let pass=0;pass<roadEdges.length;pass++)for(const edge of roadEdges)if(seen.has(edge.from)||seen.has(edge.to)){seen.add(edge.from);seen.add(edge.to);}
    for(const id of ['wasteGate','valleyHub','streetGate','towerGate','recycleWest','recycleEast'])assert.ok(seen.has(id),id);
    assert.equal(roadEdges.filter(edge=>edge.bridge).length,2);
    assert.ok(roadEdges.some(edge=>edge.kind==='main'));
    assert.ok(roadEdges.some(edge=>edge.kind==='minor'));
});

test('camera pans to both world edges, centers an overview and preserves the point beneath zoom',()=>{
    const original=map.centerCamera({x:900,y:600},1,390,440);
    const copy={...original};
    assert.deepEqual(map.panCamera(original,10000,10000,390,440),{x:0,y:0,zoom:1});
    assert.deepEqual(map.panCamera(original,-10000,-10000,390,440),{x:390-map.world.width,y:440-map.world.height,zoom:1});
    const pointer={x:115,y:200};
    const enlarged=map.zoomCamera(original,1.7,pointer,390,440);
    assert.ok(Math.abs((pointer.x-original.x)/original.zoom-(pointer.x-enlarged.x)/enlarged.zoom)<.001);
    assert.ok(Math.abs((pointer.y-original.y)/original.zoom-(pointer.y-enlarged.y)/enlarged.zoom)<.001);
    assert.deepEqual(original,copy,'camera operations do not mutate the previous gesture baseline');
    const overview=map.centerCamera({x:map.world.width/2,y:map.world.height/2},0,390,440);
    assert.equal(overview.zoom,390/map.world.width);
    assert.equal(overview.x,0);
    assert.ok(Math.abs(overview.y-(440-map.world.height*overview.zoom)/2)<.001);
    assert.equal(map.zoomCamera(original,99,pointer,390,440).zoom,map.world.maxZoom);
});

function gestures() {
    class Element {
        constructor(){this.listeners={};this.style={};this.dataset={};this.open=false;this.captured=new Set();this.clientWidth=390;this.clientHeight=440;this.clientLeft=0;this.clientTop=0;this.classList={add(){},remove(){}};}
        addEventListener(name,callback){(this.listeners[name]||=[]).push(callback);}
        setAttribute(){}
        closest(selector){return selector==='[data-region]'&&this.dataset.region?this:selector==='[data-story-map]'&&this.dataset.chapter?this:null;}
        focus(){}
        contains(target){return target===this;}
        getBoundingClientRect(){return {left:0,top:0};}
        setPointerCapture(id){this.captured.add(id);}
        hasPointerCapture(id){return this.captured.has(id);}
        releasePointerCapture(id){this.captured.delete(id);}
        showModal(){this.open=true;}
    }
    const dialog=new Element(),viewport=new Element(),canvas=new Element(),info=new Element(),doc=new Element();
    const nodes={'.atlas-canvas':canvas,'.atlas-viewport':viewport,'.atlas-info':info,'.atlas-locations':new Element(),'output':new Element(),'[data-map-minus]':new Element(),'[data-map-plus]':new Element(),'#atlasContext':new Element()};
    dialog.querySelector=selector=>nodes[selector];dialog.querySelectorAll=()=>[];
    doc.getElementById=()=>null;doc.createElement=()=>dialog;doc.body={appendChild(){}};doc.documentElement={style:{}};
    const win={scrollX:0,scrollY:0,scrollTo(){}};
    const sandbox={window:win,document:doc,getStoryProgress:()=>({unlockedNodes:{main_1_0:true,main_2_0:true}})};
    vm.runInNewContext(fs.readFileSync(require.resolve('../js/ui/chronicleMap.js'),'utf8'),sandbox);
    win.ChronicleMap.mount();
    const trigger=new Element();trigger.dataset={chapter:'main_1',node:'0'};
    const region=new Element();region.dataset.region='valley';
    function fire(element,type,values={}) {
        const event={type,button:0,target:region,preventDefault(){},stopPropagation(){},...values};
        for(const callback of element.listeners[type]||[]) callback(event);
    }
    fire(doc,'click',{target:trigger});
    const position=()=>{const [x,y,zoom]=canvas.style.transform.match(/-?[\d.]+/g).map(Number);return {x,y,zoom};};
    return {fire,viewport,dialog,info,nodes,position};
}

test('mouse and touch drags move the map, never turn into a location tap, and cancellation recovers',()=>{
    const h=gestures(),start=h.position();let nativePrevented=false;
    h.fire(h.viewport,'pointerdown',{pointerId:1,clientX:200,clientY:250,preventDefault(){nativePrevented=true;}});
    assert.equal(nativePrevented,true,'the browser must not focus or drag the underlying SVG during map panning');
    h.fire(h.viewport,'pointermove',{pointerId:1,clientX:100,clientY:170});
    h.fire(h.viewport,'pointerup',{pointerId:1,clientX:100,clientY:170});
    assert.equal(h.position().x,start.x-100);assert.equal(h.position().y,start.y-80);
    assert.equal(h.info.open,false,'dragging across a place does not open its description');
    h.fire(h.viewport,'pointerdown',{pointerId:2,clientX:100,clientY:150});
    h.fire(h.viewport,'pointercancel',{pointerId:2,clientX:100,clientY:150});
    h.fire(h.viewport,'pointerdown',{pointerId:3,clientX:100,clientY:150});
    h.fire(h.viewport,'pointerup',{pointerId:3,clientX:100,clientY:150});
    assert.equal(h.info.open,true,'a later stationary tap still opens its place');
    assert.match(h.info.innerHTML,/手搖飲流域/);
});

test('pinch zoom can continue as one-finger panning without a phantom tap',()=>{
    const h=gestures(),start=h.position();
    h.fire(h.viewport,'pointerdown',{pointerId:1,clientX:100,clientY:200});
    h.fire(h.viewport,'pointerdown',{pointerId:2,clientX:200,clientY:200});
    h.fire(h.viewport,'pointermove',{pointerId:2,clientX:250,clientY:200});
    assert.ok(Math.abs(h.position().zoom-start.zoom*1.5)<.001);
    h.fire(h.viewport,'pointerup',{pointerId:2,clientX:250,clientY:200});
    const pinched=h.position();
    h.fire(h.viewport,'pointermove',{pointerId:1,clientX:70,clientY:170});
    h.fire(h.viewport,'pointerup',{pointerId:1,clientX:70,clientY:170});
    assert.equal(h.position().x,pinched.x-30);assert.equal(h.position().y,pinched.y-30);
    assert.equal(h.info.open,false);
});

test('wheel zoom and keyboard navigation remain within bounds and reset to current location',()=>{
    const h=gestures(),start=h.position();let prevented=false;
    h.fire(h.viewport,'wheel',{deltaY:-100,clientX:195,clientY:220,preventDefault(){prevented=true;}});
    assert.equal(prevented,true);assert.ok(h.position().zoom>start.zoom);
    const zoomed=h.position();
    h.fire(h.dialog,'keydown',{key:'ArrowRight',target:h.viewport});
    assert.equal(h.position().x,zoomed.x-70);
    h.fire(h.dialog,'keydown',{key:'0',target:h.viewport});
    assert.ok(h.position().zoom<start.zoom);
    h.fire(h.dialog,'keydown',{key:'Home',target:h.viewport});
    assert.deepEqual(h.position(),start);
});
