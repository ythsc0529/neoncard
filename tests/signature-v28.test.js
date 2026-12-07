const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const base=['signatureMotion','characterSignatureMotion','signatureStoryboardsV21','signatureStoryboardsV27'];
test('the five films replace only their scenes and retain gameplay routes, review identities and RNG',()=>{
    const c=vm.createContext({window:{GameRandom(){throw Error('artwork must not roll');}}});
    for(const f of base)vm.runInContext(read(`js/ui/${f}.js`),c);
    const m=c.window.SignatureMotion,before={...m.scenes},routes=[m.combat,m.skillResult,m.cardRevealKind,m.event,m.evolution];
    const ids=c.window.SignatureMotionV27.registry.map(i=>i.kind);
    vm.runInContext(read('js/ui/signatureStoryboardsV28.js'),c);
    const kinds=Array.from(c.window.SignatureMotionV28.kinds),films=[];
    assert.equal(kinds.length,5);
    for(const kind of Object.keys(before))assert.equal(m.scenes[kind]===before[kind],!kinds.includes(kind),kind);
    assert.deepEqual([m.combat,m.skillResult,m.cardRevealKind,m.event,m.evolution],routes);
    assert.deepEqual(c.window.SignatureMotionV27.registry.map(i=>i.kind),ids);
    for(const kind of kinds){
        const scene=m.scenes[kind],html=scene.markup({name:'土星',source:'來源',target:'取得者',skill:'真實技能',damage:137,count:4,nextDamage:160});
        films.push(html.match(/data-film="([^"]+)"/)[1]);
        assert.doesNotMatch(html,/v21-stage|v21-result|n27-stage|n27-art/);
        assert.match(html,new RegExp(`data-result="${kind}"`));
        assert.deepEqual(Array.from(scene.cues,entry=>entry[1]),[1,2,5,6,3]);
        assert.ok((scene.duration-scene.cues.at(-1)[0])*1.5>=3500);
        assert.doesNotMatch(scene.markup({name:'<script>',source:'<script>',target:'<script>',skill:'<script>'}),/<script>/);
    }
    assert.equal(new Set(films).size,5);
    assert.match(m.scenes.blastDouble.markup({outcome:'blocked',damage:0}),/data-outcome="blocked"[\s\S]*傷害被抵擋/);
    assert.match(m.scenes.blastDouble.markup({outcome:'dodged',damage:0}),/data-outcome="dodged"[\s\S]*對手閃避/);
    for(const file of ['game.html','scratch/signature-gallery.html']){
        const html=read(file);assert.match(html,/signature-storyboards-v28.css/);
        assert.ok(html.indexOf('signatureStoryboardsV28.js')>html.indexOf('signatureStoryboardsV27.js'));
    }
});
test('all six cuts run in order, retain the reveal and clean up before the next queued film',async()=>{
    let now=0,nextId=0;const timers=new Map(),events=[],active=new Set();
    const c=vm.createContext({window:{},document:{
        createElement(){
            const layer={dataset:{},setAttribute(){},classList:{add(phase){events.push({type:'phase',phase,at:now});}},
                remove(){active.delete(layer);events.push({type:'end',at:now});}};
            return layer;
        },
        body:{appendChild(layer){assert.equal(active.size,0,'films must not overlap');active.add(layer);events.push({type:'start',at:now});}}
    },setTimeout(fn,delay){const id=++nextId;timers.set(id,{fn,at:now+delay});return id;},clearTimeout(id){timers.delete(id);}});
    for(const f of [...base,'signatureStoryboardsV28'])vm.runInContext(read(`js/ui/${f}.js`),c);
    const m=c.window.SignatureMotion;
    let complete=false;
    const pending=Promise.all([m.preview('bicycleMotor',{name:'重型摩托車'}),m.preview('momentCopy',{skill:'真實技能'})]).then(()=>{complete=true;});
    for(let step=0;step<100&&!complete;step++){
        await Promise.resolve();await Promise.resolve();
        const timer=Array.from(timers.entries()).sort((a,b)=>a[1].at-b[1].at)[0];
        if(timer){timers.delete(timer[0]);now=timer[1].at;timer[1].fn();}
    }
    await pending;assert.equal(complete,true);assert.equal(active.size,0);assert.equal(timers.size,0);
    assert.deepEqual(events.filter(i=>i.type==='phase').map(i=>i.phase),['phase-1','phase-2','phase-5','phase-6','phase-3','phase-4','phase-1','phase-2','phase-5','phase-6','phase-3','phase-4']);
    const ends=events.filter(i=>i.type==='end'),reveals=events.filter(i=>i.phase==='phase-3');
    for(let i=0;i<2;i++)assert.ok(ends[i].at-reveals[i].at>=3500);
    assert.equal(events.filter(i=>i.type==='start')[1].at,ends[0].at);
});
