const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
function setup() {
    let now = 0, id = 0;
    const timers = new Map(), children = [];
    const element = () => ({children:[],dataset:{},classList:{add(){}},setAttribute(){},appendChild(child){this.children.push(child);},remove(){this.removed=true;}});
    const document = {body:{appendChild(child){children.push(child);}},createElement:element};
    const c = vm.createContext({document,console,
        setTimeout(fn,ms){timers.set(++id,{fn,at:now+ms});return id;},clearTimeout(id){timers.delete(id);}});
    c.window=c; c.GameRandom=()=>{throw Error('presentation consumed gameplay RNG');};
    for (const [,src] of read('game.html').matchAll(/<script src="(js\/(?:data\/characters[^"?]*|ui\/(?:chronicleArt|sportMotorcycleArt|characterArt|comicMotion|signatureMotion|characterSignatureMotion|signatureStoryboards|rosterSwapMotion)[^"?]*)\.js)(?:\?[^"]*)?"><\/script>/g)) vm.runInContext(read(src),c);
    return {c,document,children,timers,tick(ms){
        const end=now+ms;
        for(;;){const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();}
        now=end;
    }};
}
const flush=()=>new Promise(setImmediate);
test('real swap entry waits through separate retreat and death storyboards, serializes and cleans up',async()=>{
    const {c,children,tick,timers}=setup();
    const old={id:1,name:'戰士',hp:80}, next={id:115,name:'Peter pro',hp:800};
    const before=JSON.stringify([old,next]);
    let settled=false;
    const first=c.ComicMotion.swap({outgoing:old,incoming:next,opponent:true}).then(()=>{settled=true;});
    const second=c.ComicMotion.swap({outgoing:{name:'火車',hp:0},incoming:{name:'魔眼'}});
    await flush();
    assert.equal(children.length,1);
    assert.match(children[0].className,/signature-retreat$/);
    assert.ok(children[0].innerHTML.includes(c.CharacterArt.render(118)),'use evolved form despite old instance ID');
    assert.match(children[0].innerHTML,/對手・戰術換人/);
    tick(6450-1); await flush(); assert.equal(settled,false); assert.equal(children.length,1);
    tick(1); await first; await flush();
    assert.equal(children[0].removed,true);assert.equal(children.length,2);
    assert.match(children[1].className,/signature-replacement$/);
    assert.match(children[1].innerHTML,/火車 已陣亡/);
    tick(7050); await second;
    assert.equal(children[1].removed,true);assert.equal(timers.size,0);
    assert.equal(JSON.stringify([old,next]),before);
});
test('empty death slots and name-only fallen records show the actual incoming art safely',async()=>{
    const {c,children,tick}=setup();
    const promise=c.ComicMotion.swap({outgoing:null,incoming:{name:'魔眼'}});
    await flush();assert.ok(children[0].innerHTML.includes(c.CharacterArt.render(2)));tick(7050);await promise;
    const html=c.SignatureMotion.scenes.replacement.markup({outgoing:'<script>',incoming:'吳慈母手中線'});
    assert.doesNotMatch(html,/<script>/);assert.match(html,/&lt;script&gt;/);assert.ok(html.includes(c.CharacterArt.markup({name:'吳慈母手中線'},'roster-swap-art')));
    const count=children.length;await c.ComicMotion.swap({outgoing:{name:'戰士',hp:80},incoming:null});assert.equal(children.length,count);
});
test('collection grid and details render the matching approved art for all 304 cards and preserve filtering',()=>{
    const {c,document}=setup();
    const elements=new Map();
    document.getElementById=id=>{if(!elements.has(id))elements.set(id,{children:[],innerHTML:'',textContent:'',value:'',appendChild(child){this.children.push(child);},classList:{add(){}}});return elements.get(id);};
    const html=read('characters.html');
    for(const [,src] of html.matchAll(/<script src="(js\/ui\/(?:chronicleArt|sportMotorcycleArt|characterArt)[^"?]*\.js)(?:\?[^"]*)?"><\/script>/g))vm.runInContext(read(src),c);
    vm.runInContext(html.slice(html.indexOf("let currentFilter ="),html.indexOf('// Initialize')),c);
    const cards=vm.runInContext('ALL_CHARACTERS',c);assert.equal(cards.length,304);
    for(const card of cards){
        c.renderCharacters([card]);
        assert.ok(elements.get('characterGrid').children.at(-1).innerHTML.includes(c.CharacterArt.render(card.id)),card.name);
        c.showDetail(card);assert.ok(elements.get('detailContent').innerHTML.includes(c.CharacterArt.render(card.id)),card.name);
    }
    document.getElementById('searchInput').value='重型摩托車';c.filterCharacters();assert.equal(elements.get('charCount').textContent,1);
    assert.match(elements.get('characterGrid').children.at(-1).innerHTML,/重型摩托車/);
});
