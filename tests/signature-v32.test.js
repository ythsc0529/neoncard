const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function setup(){
    const c=vm.createContext({window:{GameRandom(){throw Error('No animation reroll');}},console});
    for(const f of ['chronicleArt','sportMotorcycleArt','characterArtRoster201','characterArtRoster151','characterArtRosterExtra','characterArtRosterMore','characterArtRosterNext','characterArtRoster','characterArt','signatureMotion','characterSignatureMotion','signatureStoryboardsV21','signatureStoryboardsV29','signatureStoryboardsV30','signatureStoryboardsV31'])vm.runInContext(read(`js/ui/${f}.js`),c);
    return c;
}
test('the user-directed lung story only replaces cigarette, preserving all routes, card identities and prior accepted work',()=>{
    const c=setup(),m=c.window.SignatureMotion,scenes={...m.scenes},routes=[m.combat,m.skillResult,m.cardRevealKind,m.preview,m.event];
    const items=Array.from(c.window.SignatureMotionV29.registry),data=items.map(i=>i.data),scenarios=items.map(i=>i.scenarios);
    vm.runInContext(read('js/ui/signatureStoryboardsV32.js'),c);
    for(const [kind,scene] of Object.entries(scenes))assert.equal(m.scenes[kind]===scene,kind!=='cigaretteHarm',kind);
    assert.deepEqual([m.combat,m.skillResult,m.cardRevealKind,m.preview,m.event],routes);assert.equal(m.scenes.timeGamble.timeline,scenes.timeGamble.timeline);
    items.forEach((item,i)=>{assert.equal(c.window.SignatureMotionV29.registry[i],item);assert.equal(item.data,data[i]);assert.equal(item.scenarios,scenarios[i]);});
    assert.doesNotMatch(m.scenes.leannaServant.markup({name:'艾倫'}),/從影中，回到主人身旁/);
    for(const file of ['game.html','scratch/signature-gallery.html']){const html=read(file);assert.ok(html.indexOf('signatureStoryboardsV32.js')>html.indexOf('signatureStoryboardsV31.js'));assert.match(html,/signature-storyboards-v32.css/);}
});
test('the lung story shows the real target and damage with distinct clean-lung outcomes and no added effects or RNG',()=>{
    const c=setup();vm.runInContext(read('js/ui/signatureStoryboardsV32.js'),c);const scene=c.window.SignatureMotion.scenes.cigaretteHarm;
    const html=scene.markup({target:'吳慈母手中線',damage:18,enemyMaxHp:500,percent:20,baseDamage:100});
    assert.match(html,/吳慈母手中線[\s\S]*煙霧進入肺部[\s\S]*造成 18 傷害[\s\S]*500 × 20%[\s\S]*基礎 100/);
    assert.match(scene.markup({outcome:'blocked',damage:0}),/data-outcome="blocked"[\s\S]*煙霧遭到阻隔[\s\S]*傷害被抵擋/);
    assert.match(scene.markup({outcome:'dodged',damage:0}),/data-outcome="dodged"[\s\S]*未吸入[\s\S]*對手閃避/);
    assert.doesNotMatch(scene.markup({target:'<script>',damage:'<img>'}),/<script>|<img>/);
    assert.doesNotMatch(html,/s31-|f30-|r29-|煙手|生命紙帶/);
    assert.ok((scene.duration-scene.cues.at(-1)[0])*1.5>=4000);
    const description=c.window.SignatureMotionV29.registry.find(i=>i.kind==='cigaretteHarm').description;
    for(const beat of ['入場','蓄勢','主動作','揭示','退場'])assert.ok(description.includes(beat));
});
