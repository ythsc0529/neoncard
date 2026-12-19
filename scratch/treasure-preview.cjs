// Local-only adapter. No AuthManager, Firebase SDK, real user ID or cloud writes.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const Mode = require('../js/core/treasureMode.js');
const Local = require('../js/core/casinoLocalSession.js');
function view(doc){const output=Local.view(doc),session=Local.packet(doc);if(session)output.session=session;return output;}
const root = path.resolve(__dirname,'..');
function loadCharacters() {
    const context = vm.createContext({});
    for (const name of ['characters_part1','characters_part2','characters_part3','characters_part4','characters_part5','characters_part6','characters']) {
        vm.runInContext(fs.readFileSync(path.join(root,'js/data',name+'.js'),'utf8'),context);
    }
    return JSON.parse(vm.runInContext('JSON.stringify(ALL_CHARACTERS)',context));
}
function loadTicketPools(characters) {
    // Read the existing shop's pool definitions and exact candidate function; do not invent another pool.
    const source=fs.readFileSync(path.join(root,'js/ui/shop.js'),'utf8');
    const definitions=source.slice(source.indexOf('const STAR_POOL_CHARS'),source.indexOf('// GACHA_POOLS is now'));
    const candidateFunction=source.slice(source.indexOf('function getPoolContents('),source.indexOf('function renderPoolContents('));
    const context=vm.createContext({allCharacters:characters});
    vm.runInContext(definitions+candidateFunction,context);
    return JSON.parse(vm.runInContext('JSON.stringify(Object.fromEntries(["general","science","star","titles","evo"].map(id=>[id,getPoolContents(id)])))',context));
}
function fixture(name, characters, rng) {
    if(name==='entry')return {...Mode.newDocument(),daily:{limit:1,used:0,remaining:1,timezone:'Asia/Taipei',resetHour:5}};
    let doc=name==='items'?Local.begin(Mode.newDocument(),crypto.randomBytes(16).toString('hex'),characters).doc:Mode.transition(Mode.newDocument(),{type:'start'},{characters,rng}).doc;
    if (name === 'natural') return doc;
    const run=doc.run; run.round=5; run.money=1800;
    run.items=Mode.Data.items.map((item,index)=>({id:item.id,uid:index+1,acquired:0}));
    run.nextItem=13; run.lensObtained=true;
    const roundRng=doc.localSession?Local.random(doc.localSession.cursor):rng;
    run.board=Mode.createRound(run,roundRng);if(doc.localSession)doc.localSession.cursor=roundRng.snapshot();
    if (name === 'shop') { run.phase='decision'; doc=Mode.transition(doc,{type:'stop'},{characters,rng}).doc; doc.run.money=18000; }
    if (name === 'selector') { doc.profile.inventory.characterSelect=1; run.phase='left'; run.money=0; run.items=[]; }
    if (name === 'forced') { run.effects={check:3}; run.items=run.items.filter(item=>item.id !== 'check'); }
    if (name === 'daily') { run.phase='left';run.money=0;run.items=[];run.effects={};doc.daily={limit:1,used:1,remaining:0,timezone:'Asia/Taipei',resetHour:5}; }
    return doc;
}
class Store {
    constructor(directory, characters=loadCharacters(), rng=()=>crypto.randomInt(0,2**32)/2**32) {
        this.directory=directory; this.characters=characters; this.rng=rng;
        fs.mkdirSync(directory,{recursive:true});
    }
    file(id) { if(!/^[a-f0-9]{32}$/.test(id)) throw new Error('無效預覽識別'); return path.join(this.directory,id+'.json'); }
    read(id) { const file=this.file(id); return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):Mode.newDocument(); }
    write(id,doc) {
        const file=this.file(id), temporary=file+'.tmp';
        fs.writeFileSync(temporary,JSON.stringify(doc)); fs.renameSync(temporary,file);
    }
    execute(id,request) {
        const doc=this.read(id);
        if (request.fixture) {
            if(!['entry','natural','items','shop','selector','forced','daily'].includes(request.fixture)) throw new Error('未知隔離情境');
            const next=fixture(request.fixture,this.characters,this.rng); next.revision=doc.revision+1;
            this.write(id,next); return {state:view(next),result:{fixture:request.fixture}};
        }
        if (!request.operation || !/^[\w-]{8,100}$/.test(request.operation)) throw new Error('缺少操作識別');
        const fingerprint=JSON.stringify(request.action);
        const prior=doc.receipts[request.operation];
        if(prior) {
            if(prior.fingerprint !== fingerprint) throw new Error('操作識別不可重用於其他內容');
            return {state:view(doc),result:prior.result,replayed:true};
        }
        if(request.revision !== doc.revision) {
            const error=new Error('狀態已更新，已同步最新進度，請重新操作'); error.status=409; throw error;
        }
        const {doc:next,result}=request.action.type==='start'&&request.action.local===true?Local.begin(doc,crypto.randomBytes(16).toString('hex'),this.characters):request.action.type==='enableLocal'?Local.enable(doc,crypto.randomBytes(16).toString('hex')):request.action.type==='settleLocal'?Local.replay(doc,request.action,this.characters):Mode.transition(doc,request.action,{characters:this.characters,rng:this.rng});
        if(request.action.type==='start'&&next.daily)next.daily={...next.daily,used:1,remaining:0};
        next.receipts[request.operation]={fingerprint,result};
        // State, deduction, reward and receipt are one atomic file replacement; no await between read and commit.
        this.write(id,next); return {state:view(next),result};
    }
}
let store;
function handle(req,res,url) {
    if(url.pathname === '/preview/treasure.html') {
        res.setHeader('Content-Type','text/html; charset=utf-8'); res.setHeader('Cache-Control','no-store');
        if(url.searchParams.has('mobile')) {
            const extra=new URLSearchParams();if(url.searchParams.has('qa'))extra.set('qa','');
            if(url.searchParams.has('qa'))for(const key of ['delay','entryError']){const value=url.searchParams.get(key);if(value)extra.set(key,String(Math.max(0,Math.min(5000,Number(value)||0))));}
            if(url.searchParams.has('qa')) {
                res.end('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>390px / 賭場開發驗證</title><style>body{margin:0;background:#d3d3cd;display:grid;justify-items:center}iframe{width:min(390px,100vw);height:100dvh;border:0}</style></head><body><iframe src="/preview/treasure.html?'+extra.toString().replaceAll('&','&amp;')+'" title="獨立驗證背包"></iframe></body></html>');
                return true;
            }
            res.end('<!doctype html><html lang="zh-Hant"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>390px / 賭場</title><style>body{margin:0;background:#d3d3cd;display:grid;justify-items:center}iframe{width:min(390px,100vw);height:100dvh;border:0}</style></head><body><iframe src="/preview/treasure.html" title="390px 賭場試玩"></iframe></body></html>');
        } else {
            const bar='<div class="preview-bar"><b>本機隔離試玩</b><span>獎勵只存測試背包</span><details><summary>驗收情境</summary><div class="fixture-controls"><label>切換會重置測試背包<select id="fixture"><option value="entry">進場資格・尚未開始</option><option value="natural">自然機率・從頭開始</option><option value="items">十二道具・第5回合</option><option value="forced">空白支票・強制挑戰</option><option value="shop">商店・18,000尋寶金</option><option value="selector">永久自選券・兌換</option><option value="daily">正式介面・今日次數已用完</option></select></label><button id="loadFixture">載入情境</button></div></details></div>';
            const html=fs.readFileSync(path.join(root,'treasure.html'),'utf8').replace('<head>','<head><base href="/"><script>window.CASINO_PREVIEW=true;</script>').replace('<body>','<body>'+bar).replaceAll('href="index.html"','href="/preview/index.html"').replace(/<script src="(?:https:\/\/www\.gstatic\.com\/firebasejs\/[^\"]+|\/?js\/core\/auth\.js[^\"]*)"><\/script>/g,'');
            res.end(html);
        }
        return true;
    }
    if(!url.pathname.startsWith('/preview/treasure-api/')) return false;
    res.setHeader('Cache-Control','no-store'); res.setHeader('Content-Type','application/json; charset=utf-8');
    const host=req.headers.host;
    if(!['127.0.0.1:4175','localhost:4175'].includes(host) || (req.method !== 'GET' && req.headers.origin !== 'http://'+host)) {
        res.writeHead(403); res.end(JSON.stringify({error:'僅供同來源本機隔離預覽'})); return true;
    }
    store ||= new Store(path.join(root,'artifacts','treasure-preview','accounts'));
    const delay=url.searchParams.has('qa')?Math.max(0,Math.min(5000,Number(url.searchParams.get('delay'))||0)):0;
    const reply=(data,status=200)=>{res.statusCode=status;const body=JSON.stringify(data);if(delay)setTimeout(()=>res.end(body),delay);else res.end(body);};
    const cookieName=url.searchParams.has('qa')?'neonTreasurePreviewQA':'neonTreasurePreview';
    let id=req.headers.cookie?.match(new RegExp('(?:^|;\\s*)'+cookieName+'=([a-f0-9]{32})(?:;|$)'))?.[1];
    if(!id) id=crypto.randomBytes(16).toString('hex');
    res.setHeader('Set-Cookie',`${cookieName}=${id}; Path=/preview/; Max-Age=31536000; HttpOnly; SameSite=Strict`);
    const fail=error=>reply({error:error.message,state:view(store.read(id))},error.status||400);
    if(url.pathname === '/preview/treasure-api/state' && req.method === 'GET') {
        if(url.searchParams.has('qa')&&url.searchParams.get('entryError')==='1')reply({error:'隔離情境：進場確認暫時無法連線。'},503);
        else reply({state:view(store.read(id))});return true;
    }
    if(url.pathname === '/preview/treasure-api/pools' && req.method === 'GET') {
        res.end(JSON.stringify(loadTicketPools(store.characters))); return true;
    }
    if(url.pathname !== '/preview/treasure-api/action' || req.method !== 'POST') { res.writeHead(404); res.end('{}'); return true; }
    let body='', tooLarge=false;
    req.on('data',chunk=>{body+=chunk; if(body.length>16000){tooLarge=true;}});
    req.on('end',()=>{
        try { if(tooLarge) throw new Error('請求過大'); reply(store.execute(id,JSON.parse(body))); } catch(error) { fail(error); }
    });
    return true;
}
module.exports={Store,loadCharacters,loadTicketPools,fixture,handle};
