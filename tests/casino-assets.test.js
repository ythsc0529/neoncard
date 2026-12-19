'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'treasure.html'),'utf8');
const source=fs.readFileSync(path.join(root,'js/ui/treasure.js'),'utf8');
const bases=['neoncard://studio/games/neoncard/treasure.html','https://uptocard.netlify.app/treasure.html','https://neoncard.local/treasure.html'];
function packagedAsset(reference,base) {
    const url=new URL(reference,base),directory=new URL('.',base);
    assert.equal(url.origin,directory.origin);
    assert.ok(url.pathname.startsWith(directory.pathname),`${reference} escapes the game directory at ${base}`);
    const relative=decodeURIComponent(url.pathname.slice(directory.pathname.length));
    assert.ok(fs.statSync(path.join(root,relative)).isFile(),`${relative} must be packaged`);
}
test('casino styles and scripts resolve inside the desktop game directory and on web/Android',()=>{
    const resources=[...html.matchAll(/<(?:link|script)\b[^>]*(?:href|src)="([^"]+)"/g)].map(match=>match[1]).filter(ref=>!ref.startsWith('https://'));
    assert.ok(resources.length>30);
    for(const base of bases)for(const ref of resources)packagedAsset(ref,base);
});
test('rendered casino shop and backpack ticket images stay inside the game directory',()=>{
    const node=()=>({children:[],append(...children){this.children.push(...children);},replaceChildren(){this.children=[];}});
    const nodes=Object.fromEntries(['shopArea','shopStatus','recycleArea','products','bagRows'].map(id=>[id,node()]));
    const D=require('../js/data/treasureData.js');
    const state={run:{phase:'shop',items:[],quotes:Object.fromEntries(D.products.map(p=>[p.id,{cost:p.price}])),money:18000},profile:{inventory:{},unlockedCharacters:[],level:0,exp:0}};
    const context=vm.createContext({D,state,preview:false,$:id=>nodes[id],fmt:String,document:{createElement:node},button:node,showModal(){}});
    const definitions=source.slice(source.indexOf('    const names='),source.indexOf('    const itemName='));
    const shop=source.slice(source.indexOf('    function renderShop()'),source.indexOf('    function renderTarget()'));
    const backpack=source.slice(source.indexOf('    function backpack()'),source.indexOf("    $('closeModal')"));
    vm.runInContext(definitions+shop+backpack+'renderShop();backpack();',context);
    for(const area of ['products','bagRows']) {
        const images=nodes[area].children.flatMap(child=>[...(child.innerHTML||'').matchAll(/<img\b[^>]*src="([^"]+)"/g)].map(match=>match[1]));
        assert.equal(images.length,3);
        for(const base of bases)for(const ref of images)packagedAsset(ref,base);
    }
});
test('isolated casino preview resolves relative assets and removes production auth',()=>{
    const {handle}=require('../scratch/treasure-preview.cjs');let preview;
    handle({method:'GET',headers:{}},{setHeader(){},end(value){preview=value;}},new URL('http://127.0.0.1:4175/preview/treasure.html'));
    assert.match(preview,/<base href="\/">/);
    assert.doesNotMatch(preview,/firebasejs|src="\/?js\/core\/auth\.js/);
    assert.match(preview,/CASINO_PREVIEW=true/);
    const base=new URL(preview.match(/<base href="([^"]+)">/)[1],'http://127.0.0.1:4175/preview/treasure.html');
    for(const ref of [...preview.matchAll(/<(?:link|script)\b[^>]*(?:href|src)="([^"]+)"/g)].map(match=>match[1]))packagedAsset(ref,base);
});
