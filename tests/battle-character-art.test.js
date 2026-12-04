const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
function setup(){
 const context=vm.createContext({});context.window=context;
 for(const [,file] of read('game.html').matchAll(/<script src="(js\/(?:data\/characters[^"?]*|ui\/(?:chronicleArt|sportMotorcycleArt|characterArt)[^"?]*)\.js)(?:\?[^"]*)?"><\/script>/g))vm.runInContext(read(file),context);
 const source=read('game.html');
 vm.runInContext(source.slice(source.indexOf('function escapeBattleHtml'),source.indexOf('function openBattleCardDetails')),context);
 vm.runInContext(source.slice(source.indexOf('function renderCardInfo(card)'),source.indexOf('let friendGuestReady =')),context);
 context.getRarityName=value=>value;
 return context;
}
test('all battle choices reuse the matching approved SVG without consuming gameplay RNG',()=>{
 const ctx=setup();ctx.GameRandom=()=>{throw Error('unexpected roll');};
 const characters=vm.runInContext('ALL_CHARACTERS',ctx);
 assert.equal(characters.length,304);
 for(const card of characters){
  const svg=ctx.CharacterArt.render(card.id);
  assert.ok(ctx.renderCardInfo(card).includes(svg),card.name);
 }
 const ranged=characters.find(card=>typeof card.hp==='object');
 assert.doesNotMatch(ctx.renderCardInfo(ranged),/\[object Object\]/);
});
test('transformed instances use their new form even when the original instance ID remains',()=>{
 const ctx=setup();const cards=vm.runInContext('ALL_CHARACTERS',ctx);
 const peter=cards.find(card=>card.name==='Peter');const evolved=cards.find(card=>card.name==='Peter pro');
 assert.ok(ctx.CharacterArt.markup({...peter,name:evolved.name}).includes(ctx.CharacterArt.render(evolved.id)));
 assert.equal(ctx.CharacterArt.markup({...peter,name:'<未收錄>'}), '');
 assert.equal(ctx.CharacterArt.markup(null), '');
 assert.match(ctx.CharacterArt.markup(peter,'" onclick="bad'),/class="battle-character-art &quot; onclick=&quot;bad"/);
});
