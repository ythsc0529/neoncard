const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function setup(){
    const c=vm.createContext({window:{GameRandom(){throw Error('No visual RNG');}},console});
    for(const f of ['chronicleArt','sportMotorcycleArt','characterArtRoster201','characterArtRoster151','characterArtRosterExtra','characterArtRosterMore','characterArtRosterNext','characterArtRoster','characterArt','signatureMotion','characterSignatureMotion','signatureStoryboardsV21','signatureStoryboardsV29','signatureStoryboardsV30'])vm.runInContext(read(`js/ui/${f}.js`),c);
    return c;
}
test('three redesigned shorts preserve all other scenes, actual routes, gallery identities and gambling timeline',()=>{
    const c=setup(),m=c.window.SignatureMotion,scenes={...m.scenes},routes=[m.combat,m.skillResult,m.cardRevealKind,m.preview,m.event];
    const items=Array.from(c.window.SignatureMotionV29.registry),data=items.map(i=>i.data),scenarios=items.map(i=>i.scenarios);
    vm.runInContext(read('js/ui/signatureStoryboardsV31.js'),c);
    const kinds=['cigaretteHarm','cheaterDraw','davinciMona'];assert.deepEqual(Array.from(c.window.SignatureMotionV31.kinds),kinds);
    for(const [kind,scene] of Object.entries(scenes))assert.equal(m.scenes[kind]===scene,!kinds.includes(kind),kind);
    assert.deepEqual([m.combat,m.skillResult,m.cardRevealKind,m.preview,m.event],routes);assert.equal(m.scenes.timeGamble.timeline,scenes.timeGamble.timeline);
    items.forEach((item,i)=>{assert.equal(c.window.SignatureMotionV29.registry[i],item);assert.equal(item.data,data[i]);assert.equal(item.scenarios,scenarios[i]);});
    const servant=m.scenes.leannaServant.markup({name:'艾倫'});assert.doesNotMatch(servant,/從影中，回到主人身旁/);assert.match(servant,/艾倫[\s\S]*應召而來 · 加入備戰區/);
    for(const file of ['game.html','scratch/signature-gallery.html']){const html=read(file);assert.ok(html.indexOf('signatureStoryboardsV31.js')>html.indexOf('signatureStoryboardsV30.js'));assert.match(html,/signature-storyboards-v31.css/);}
    assert.match(read('scratch/signature-gallery.html'),/本次更新 4 段/);
});
test('new stories preserve final damage, actual card, 60 percent branches and complete reading time without rerolls',()=>{
    const c=setup();vm.runInContext(read('js/ui/signatureStoryboardsV31.js'),c);const m=c.window.SignatureMotion;
    for(const kind of c.window.SignatureMotionV31.kinds){
        const item=c.window.SignatureMotionV29.registry.find(i=>i.kind===kind),scene=m.scenes[kind];
        for(const data of [item.data,...(item.scenarios||[]).map(s=>({...item.data,...s.data}))]){
            const html=scene.markup(data);assert.match(html,new RegExp(`data-film="${kind}"`));assert.match(html,new RegExp(`data-result="${kind}"`));assert.doesNotMatch(html,/f30-|r29-|生命紙帶|牌背暗門|s31-canvas-whip/);
        }
        assert.doesNotMatch(scene.markup({name:'<script>alert(1)</script>',target:'<script>',damage:'<img>'}),/<script>|<img>/);
        assert.ok((scene.duration-scene.cues.at(-1)[0])*1.5>=4000,kind);
        for(const beat of ['入場','蓄勢','主動作','揭示','退場'])assert.ok(item.description.includes(beat));
    }
    for(const kind of ['cigaretteHarm','davinciMona']){
        assert.match(m.scenes[kind].markup({damage:17}),/造成 17 傷害/);
        assert.match(m.scenes[kind].markup({outcome:'blocked',damage:0}),/傷害被抵擋/);
        assert.match(m.scenes[kind].markup({outcome:'dodged',damage:0}),/對手閃避/);
    }
    assert.match(m.scenes.cigaretteHarm.markup({enemyMaxHp:500,percent:20,baseDamage:100,damage:18}),/造成 18 傷害[\s\S]*500 × 20%[\s\S]*基礎 100/);
    assert.match(m.scenes.cheaterDraw.markup({name:'吳慈母手中線'}),/吳慈母手中線/);
    const normal=m.scenes.davinciMona.markup({success:false,damage:20}),enhanced=m.scenes.davinciMona.markup({success:true,damage:30});
    assert.doesNotMatch(normal,/s31-mona-arm-b/);assert.match(normal,/未強化 · 原攻擊[\s\S]*造成 20 傷害/);assert.match(enhanced,/s31-mona-arm-b/);
});
