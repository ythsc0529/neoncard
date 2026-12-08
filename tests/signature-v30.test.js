const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function setup(){
    const c=vm.createContext({window:{GameRandom(){throw Error('Animation must not reroll');}},console});
    for(const f of ['chronicleArt','sportMotorcycleArt','characterArtRoster201','characterArtRoster151','characterArtRosterExtra','characterArtRosterMore','characterArtRosterNext','characterArtRoster','characterArt','signatureMotion','characterSignatureMotion','signatureStoryboardsV21','signatureStoryboardsV29'])vm.runInContext(read(`js/ui/${f}.js`),c);
    return c;
}
const kinds=['antibioticErase','cigaretteHarm','cheaterDraw','cheaterService','leannaServant','davinciMona','davinciGenius'];
test('seven replacements preserve the remaining thirteen scenes, routes, numbering and stored review identities',()=>{
    const c=setup(),m=c.window.SignatureMotion,scenes={...m.scenes};
    const routes=[m.combat,m.skillResult,m.cardRevealKind,m.event,m.preview],items=Array.from(c.window.SignatureMotionV29.registry),scenarios=items.map(i=>i.scenarios);
    vm.runInContext(read('js/ui/signatureStoryboardsV30.js'),c);
    assert.deepEqual(Array.from(c.window.SignatureMotionV30.kinds),kinds);
    for(const [kind,scene] of Object.entries(scenes))assert.equal(m.scenes[kind]===scene,!kinds.includes(kind),kind);
    assert.deepEqual([m.combat,m.skillResult,m.cardRevealKind,m.event,m.preview],routes);
    items.forEach((item,i)=>{assert.equal(c.window.SignatureMotionV29.registry[i],item);assert.equal(item.scenarios,scenarios[i]);});
    assert.equal(m.scenes.timeGamble.timeline,scenes.timeGamble.timeline);
    for(const file of ['game.html','scratch/signature-gallery.html']){
        const html=read(file);assert.ok(html.indexOf('signatureStoryboardsV30.js')>html.indexOf('signatureStoryboardsV29.js'));
        assert.match(html,/signature-storyboards-v30.css/);
    }
    assert.match(read('scratch/signature-gallery.html'),/前批重做 7 段/);
});
test('replacement films depict real resolution branches and escape character names',()=>{
    const c=setup();vm.runInContext(read('js/ui/signatureStoryboardsV30.js'),c);
    const scenes=c.window.SignatureMotion.scenes;
    for(const kind of kinds){
        const item=c.window.SignatureMotionV29.registry.find(e=>e.kind===kind);
        for(const data of [item.data,...(item.scenarios||[]).map(s=>({...item.data,...s.data}))]){
            const html=scenes[kind].markup(data);assert.match(html,new RegExp(`data-film="${kind}"`));assert.match(html,new RegExp(`data-result="${kind}"`));assert.doesNotMatch(html,/r29-|v21-stage/);
        }
        const html=scenes[kind].markup({name:'<img src=x onerror=alert(1)>',damage:17,cleared:2});assert.doesNotMatch(html,/<img src=x/);
        assert.ok((scenes[kind].duration-scenes[kind].cues.at(-1)[0])*1.5>=3500,kind);
    }
    assert.match(scenes.antibioticErase.markup({cleared:2,damage:17}),/清除 2 個狀態[\s\S]*造成 17 傷害/);
    for(const [outcome,label] of [['blocked','傷害被抵擋'],['dodged','對手閃避']])for(const kind of ['antibioticErase','cigaretteHarm','davinciMona'])assert.match(scenes[kind].markup({outcome,damage:0}),new RegExp(label));
    assert.match(scenes.antibioticErase.markup({immune:true,cleared:0}),/狀態保留/);
    assert.match(scenes.cheaterService.markup({chance:94,nextChance:100}),/94%[\s\S]*下回合死亡機率 100%/);
    assert.match(scenes.cheaterService.markup({chance:100,fatal:true}),/data-fatal="true"[\s\S]*斷線 · 突然死亡[\s\S]*HP 0/);
    assert.match(scenes.davinciMona.markup({success:false,damage:20}),/未強化 · 維持原攻擊[\s\S]*造成 20 傷害/);
    assert.equal((scenes.davinciGenius.markup({name:'火車・魔眼'}).match(/class="f30-blueprint"/g)||[]).length,2);
});
