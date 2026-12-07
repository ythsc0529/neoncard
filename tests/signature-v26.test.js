const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

test('the two reshoots preserve all other scene objects, gameplay routes, catalog order and RNG',()=>{
    const c=vm.createContext({window:{GameRandom(){throw Error('artwork must not roll gameplay RNG');}}});
    for(const file of ['signatureMotion','characterSignatureMotion','signatureStoryboardsV21','signatureStoryboardsV25']) vm.runInContext(read(`js/ui/${file}.js`),c);
    const motion=c.window.SignatureMotion;
    const before={...motion.scenes};
    const catalog=c.window.SignatureMotionV25.registry;
    const kinds=catalog.map(item=>item.kind);
    const skillResult=motion.skillResult,combat=motion.combat,reveal=motion.cardRevealKind,evolution=motion.evolution;
    vm.runInContext(read('js/ui/signatureStoryboardsV26.js'),c);
    for(const kind of Object.keys(before)) assert.equal(motion.scenes[kind]===before[kind],!['wuDomain','wuHollow'].includes(kind),kind);
    assert.deepEqual(catalog.map(item=>item.kind),kinds);
    assert.equal(motion.skillResult,skillResult);assert.equal(motion.combat,combat);
    assert.equal(motion.cardRevealKind,reveal);assert.equal(motion.evolution,evolution);
    for(const kind of ['wuDomain','wuHollow']){
        const scene=motion.scenes[kind];
        const html=scene.markup({damage:137,turns:2});
        assert.match(catalog.find(item=>item.kind===kind).description,/入場：.*蓄勢：.*主動作：.*揭示：.*退場：/);
        assert.ok(scene.duration-scene.cues.at(-1)[0]>=2400);
        assert.doesNotMatch(html,/q25-domain-frame|q25-hollow-orbit|q25-hollow-trench/);
        assert.doesNotMatch(scene.markup({result:'<script>bad</script>'}),/<script>/);
        if(kind==='wuHollow') assert.match(html,/直接扣除 137 HP/);
        else assert.match(html,/免疫保護 2 回合/);
    }
    for(const file of ['game.html','scratch/signature-gallery.html']) {
        assert.match(read(file),/signature-storyboards-v26.css/);
        assert.ok(read(file).indexOf('signatureStoryboardsV26.js')>read(file).indexOf('signatureStoryboardsV25.js'));
    }
});
