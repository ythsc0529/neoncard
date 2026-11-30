const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { STORY_CHAPTERS } = require('../js/data/story.js');
const comic = require('../js/data/chronicle.js');
const art = require('../js/ui/chronicleArt.js');
const menu = require('../js/ui/chronicleMenu.js');

function readThrough(plan, reverse = false) {
    const state = comic.createState(), actions = [];
    for (let i=0;i<200;i++) {
        const next = comic.pending(plan,state);
        if(next.type==='end') return {state,actions};
        const choices=next.type==='choice'?next.group.views.filter(v=>!next.seen.includes(v.id)):[];
        const action=next.type==='next'?{type:'next'}:{type:'choose',id:choices[reverse?choices.length-1:0].id};
        assert.equal(comic.act(plan,state,action),true);
        actions.push(action);
    }
    throw new Error('Reader failed to converge');
}
test('the chapter index preserves locked, partial and completed access and resumes pending battles',()=>{
    const chapter=STORY_CHAPTERS[0];
    const fresh={unlockedNodes:{main_1_0:true},completedNodes:{}};
    const copy=JSON.stringify(fresh);
    assert.equal(menu.chapterState(chapter,fresh).nextIndex,0);
    assert.equal(menu.chapterState(STORY_CHAPTERS[1],fresh).locked,true);
    assert.equal(menu.continueTarget(STORY_CHAPTERS,fresh).chapter.id,'main_1');
    assert.equal(JSON.stringify(fresh),copy,'rendering does not write progress');
    const battle={unlockedNodes:{main_1_1:true},completedNodes:{main_1_0:true}};
    assert.equal(menu.chapterState(chapter,battle).nextIndex,1);
    assert.equal(menu.chapterState(chapter,battle).nodes[0].available,true,'completed nodes remain replayable');
    assert.equal(menu.chapterState(chapter,battle).nodes[2].available,false);
    const finished={unlockedNodes:{main_2_0:true},completedNodes:Object.fromEntries(chapter.nodes.map((_,i)=>[`main_1_${i}`,true]))};
    assert.equal(menu.chapterState(chapter,finished).complete,true);
    assert.equal(menu.chapterState(chapter,finished).nextIndex,0);
    assert.equal(menu.continueTarget(STORY_CHAPTERS,finished).chapter.id,'main_2');
});
test('the chapter index handles an empty supplement and completed series without inventing a next chapter',()=>{
    const completed={unlockedNodes:{},completedNodes:Object.fromEntries(STORY_CHAPTERS.flatMap(ch=>ch.nodes.map((_,i)=>[`${ch.id}_${i}`,true])))};
    assert.equal(menu.continueTarget([],completed),null);
    assert.equal(menu.continueTarget(STORY_CHAPTERS,{unlockedNodes:{},completedNodes:{}}),null);
    const target=menu.continueTarget(STORY_CHAPTERS,completed);
    assert.equal(target.chapter.id,'main_1');
    assert.equal(target.state.complete,true);
    assert.equal(target.state.nextIndex,0);
});

test('the reading desk restores each book independently and rejects stale chapter references',()=>{
    const progress={unlockedNodes:{main_3_0:true},completedNodes:{}};
    assert.deepEqual(menu.restoreDesk(null,STORY_CHAPTERS,progress),{tab:'main',positions:{main:'main_3',side:null}});
    const saved={tab:'side',positions:{main:'main_6',side:'missing'}};
    const before=JSON.stringify(saved);
    assert.deepEqual(menu.restoreDesk(saved,STORY_CHAPTERS,progress),{tab:'side',positions:{main:'main_6',side:null}});
    assert.equal(JSON.stringify(saved),before);
    assert.equal(menu.restoreDesk({tab:'invalid',positions:{main:'removed'}},STORY_CHAPTERS,progress).positions.main,'main_3');
    const future=[...STORY_CHAPTERS,{id:'side_1',type:'side',nodes:[]}];
    assert.deepEqual(menu.restoreDesk({tab:'side',positions:{main:'main_2',side:'side_1'}},future,progress),{tab:'side',positions:{main:'main_2',side:'side_1'}});
});

test('leaving a comic targets only the actual chapter with a fresh one-shot transition',()=>{
    const now=20000;
    assert.equal(menu.returnChapter({chapter:'main_6',at:19500},STORY_CHAPTERS,now).id,'main_6');
    for(const marker of [null,{}, {chapter:'removed',at:19500},{chapter:'main_1',at:10000},{chapter:'main_1',at:21000},{chapter:'main_1',at:'bad'}]) {
        assert.equal(menu.returnChapter(marker,STORY_CHAPTERS,now),null);
    }
});
test('both view orders preserve every original line exactly once in every updated passage',()=>{
    for(const chapter of STORY_CHAPTERS) {
        for(const [index,node] of chapter.nodes.entries()) {
            const plan=comic.getPlan(chapter.id,index);
            if(node.type==='battle') { assert.equal(plan,null); continue; }
            assert.ok(plan,`${chapter.id}:${index}`);
            for(const reverse of [false,true]) {
                const {state}=readThrough(plan,reverse);
                const lines=state.entries.filter(e=>e.type==='frame').flatMap(e=>e.lines);
                assert.deepEqual([...lines].sort((a,b)=>a-b),node.conversations.map((_,i)=>i));
                assert.equal(new Set(lines).size,node.conversations.length);
                for(const entry of state.entries.filter(e=>e.type==='frame')) assert.match(art.render(entry.scene),/^<svg/);
            }
        }
    }
    assert.equal(comic.getPlan('main_8',0),null);
});
test('a perspective gate requires both views and rejects invalid, repeated, or premature actions',()=>{
    const plan=comic.getPlan('main_1',0),state=comic.createState();
    assert.equal(comic.act(plan,state,{type:'choose',id:'counter'}),false);
    comic.act(plan,state,{type:'next'});
    assert.equal(comic.act(plan,state,{type:'next'}),false);
    assert.equal(comic.act(plan,state,{type:'choose',id:'unknown'}),false);
    comic.act(plan,state,{type:'choose',id:'counter'});
    comic.act(plan,state,{type:'next'});
    assert.equal(comic.pending(plan,state).type,'choice');
    assert.equal(comic.act(plan,state,{type:'choose',id:'counter'}),false);
    assert.equal(state.entries.some(e=>e.lines?.includes(6)),false);
    comic.act(plan,state,{type:'choose',id:'particles'});
    comic.act(plan,state,{type:'next'});comic.act(plan,state,{type:'next'});
    assert.equal(comic.pending(plan,state).frame.lines[0],6);
});
test('scroll reading automatically lays out a whole run but stops at both perspective gates',()=>{
    const plan=comic.getPlan('main_1',0),state=comic.createState(),actions=[];
    assert.equal(comic.flow(plan,state,actions).type,'choice');
    assert.deepEqual(state.entries.flatMap(e=>e.lines||[]),[0,1]);
    assert.equal(comic.act(plan,state,{type:'choose',id:'particles'}),true);
    actions.push({type:'choose',id:'particles'});
    assert.equal(comic.flow(plan,state,actions).type,'choice');
    assert.deepEqual(state.entries.flatMap(e=>e.lines||[]),[0,1,3,4,5]);
    assert.equal(state.entries.some(e=>e.lines?.includes(6)),false);
    assert.equal(comic.act(plan,state,{type:'choose',id:'counter'}),true);
    actions.push({type:'choose',id:'counter'});
    assert.equal(comic.flow(plan,state,actions).type,'end');
    assert.deepEqual(state.entries.flatMap(e=>e.lines||[]),[0,1,3,4,5,2,6,7,8,9,10,11]);
    const length=actions.length;
    comic.flow(plan,state,actions);
    assert.equal(actions.length,length);
    assert.deepEqual(comic.restore(plan,actions).state,state);
});
test('continuous reading preserves all passages and both chosen view orders without per-panel input',()=>{
    for(const chapter of STORY_CHAPTERS) for(const [index,node] of chapter.nodes.entries()) {
        if(node.type!=='dialogue') continue;
        const plan=comic.getPlan(chapter.id,index);
        for(const reverse of [false,true]) {
            const state=comic.createState(),actions=[];
            for(let i=0;i<10;i++) {
                const next=comic.flow(plan,state,actions);
                if(next.type==='end') break;
                const views=next.group.views.filter(v=>!next.seen.includes(v.id));
                const action={type:'choose',id:views[reverse?views.length-1:0].id};
                assert.equal(comic.act(plan,state,action),true);actions.push(action);
            }
            assert.equal(comic.pending(plan,state).type,'end');
            assert.deepEqual(state.entries,readThrough(plan,reverse).state.entries);
            assert.deepEqual(comic.restore(plan,actions).state,state);
        }
    }
});
test('bookmarks restore the selected view, partial progress, and end state; corrupt tails are discarded',()=>{
    const plan=comic.getPlan('main_2',0),{state,actions}=readThrough(plan,true);
    for(let i=0;i<=actions.length;i++) {
        const prefix=actions.slice(0,i),restored=comic.restore(plan,prefix);
        assert.deepEqual(restored.actions,prefix);
        assert.deepEqual(comic.restore(plan,[...prefix,{type:'choose',id:'bogus'},...actions]).state,restored.state);
    }
    assert.deepEqual(comic.restore(plan,actions).state,state);
    assert.deepEqual(comic.restore(plan,{bad:true}).state,comic.createState());
});
test('later plot revelations stay behind their causal events in both reading orders',()=>{
    for(const reverse of [false,true]) {
        for(const [chapterId,index,before,after] of [
            ['main_1',0,7,8],['main_2',0,11,12],['main_2',2,13,14],
            ['main_2',4,9,12],['main_3',1,6,7],['main_3',4,4,5]
        ]) {
            const lines=readThrough(comic.getPlan(chapterId,index),reverse).state.entries.flatMap(e=>e.lines||[]);
            assert.ok(lines.indexOf(before)<lines.indexOf(after));
        }
    }
});
test('story battle entry clears matchmaking context and retains the existing story game mode',()=>{
    const values=new Map([['story_current_chapter','main_2'],['isRankedMatch','true'],['botMatchName','NPC']]);
    comic.prepareBattle({setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)});
    assert.equal(values.get('gameMode'),'story');assert.equal(values.get('story_current_chapter'),'main_2');
    assert.equal(values.has('isRankedMatch'),false);assert.equal(values.has('botMatchName'),false);
});
test('story pages parse, and the later-chapter reader still publishes its inline controls',()=>{
    for(const name of ['story_menu','story_runner']) {
        const html=fs.readFileSync(`${name}.html`,'utf8');
        for(const script of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) new vm.Script(script[1]);
    }
    const runner=fs.readFileSync('story_runner.html','utf8');
    assert.match(runner,/if \(!ChronicleReader.mount\(\)\)/);
    assert.match(runner,/window.nextDialogue = nextDialogue/);
});
test('the legacy fallback still renders and advances when a passage is not adapted',()=>{
    const html=fs.readFileSync('story_runner.html','utf8');
    const inline=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('ChronicleReader.mount()'));
    const elements=new Map();
    const element=()=>({style:{},textContent:'',classList:{add(){},remove(){},contains(){return false;}},cloneNode(){return element();},parentNode:{replaceChild(){}}});
    const values=new Map([['story_current_chapter','main_5'],['story_current_node','0']]);
    const context=vm.createContext({
        window:{},ChronicleReader:{mount:()=>false},STORY_CHAPTERS,console,
        localStorage:{getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)},
        document:{body:{classList:{add(){},remove(){}}},getElementById:id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id);},addEventListener(){}},
        location:{href:'',reload(){}},setInterval:()=>1,clearInterval(){},setTimeout(){},unlockNextNode(){throw Error('not complete yet');}
    });
    vm.runInContext(inline,context);
    assert.equal(typeof context.window.nextDialogue,'function');
    context.window.nextDialogue(); // Finish the typewriter, without skipping the original line.
    assert.equal(elements.get('vnText').textContent,STORY_CHAPTERS[4].nodes[0].conversations[0].text);
    context.window.nextDialogue();context.window.nextDialogue();
    assert.equal(elements.get('vnText').textContent,STORY_CHAPTERS[4].nodes[0].conversations[1].text);
    assert.equal(context.location.href,'');
});
test('chapter four preserves its reveals, nuclear countdown, death and revival order in either street view',()=>{
    for(const reverse of [false,true]) {
        const street=readThrough(comic.getPlan('main_4',0),reverse).state.entries.flatMap(e=>e.lines||[]);
        for(const earlier of [3,4,5,6]) assert.ok(street.indexOf(earlier)<street.indexOf(7));
        for(const [node,pairs] of [
            [1,[[3,4],[9,10],[11,12],[16,17],[18,19],[19,20],[21,24]]],
            [2,[[5,6],[8,9],[12,14],[16,18],[18,21],[21,23]]],
            [4,[[2,3],[4,5],[7,8],[10,12],[13,14],[16,17],[17,18],[20,21]]]
        ]) {
            const lines=readThrough(comic.getPlan('main_4',node),reverse).state.entries.flatMap(e=>e.lines||[]);
            for(const [before,after] of pairs) assert.ok(lines.indexOf(before)<lines.indexOf(after),`node ${node}: ${before} must precede ${after}`);
        }
    }
    assert.equal(comic.getPlan('main_4',3),null,'the existing battle remains a battle');
});
test('chapter four supplies its own original portraits and scene compositions',()=>{
    const names=['草東街','李白','王世堅情','SSR卡','四維','Peter pro'];
    const portraits=names.map(name=>art.portrait(name));
    for(const svg of portraits) assert.match(svg,/^<svg/);
    assert.equal(new Set(portraits).size,names.length);
    const scenes=Object.values(comic.chapters.main_4.nodes).flatMap(plan=>plan.flatMap(step=>step.type==='frame'?[step.scene]:step.views.flatMap(v=>v.frames.map(f=>f.scene))));
    assert.ok(scenes.every(scene=>scene.startsWith('c4-')));
    assert.equal(new Set(scenes.map(scene=>art.render(scene))).size,new Set(scenes).size);
});

test('chapters five to seven keep deaths, fixed results, defenses and final draws in causal order',()=>{
    const dependencies=[
        ['main_5',1,[[2,4],[3,4],[4,5],[5,6],[7,8],[10,11],[12,13],[15,16]]],
        ['main_5',2,[[5,6],[7,8],[10,11],[11,12]]],
        ['main_5',3,[[5,6],[8,9],[11,12],[14,15],[17,18],[20,21],[22,23],[24,25],[25,26]]],
        ['main_5',5,[[0,1],[1,2],[2,3],[3,4]]],
        ['main_6',0,[[2,3],[4,6],[7,8]]],
        ['main_6',2,[[2,3],[4,5],[6,7],[9,10],[12,13],[14,15]]],
        ['main_6',3,[[2,3],[5,7],[9,10],[12,13],[13,14],[14,15],[16,17],[17,18]]],
        ['main_6',5,[[2,4],[3,4],[4,5],[5,6],[7,8],[8,9]]],
        ['main_7',1,[[2,3],[4,5],[7,8],[8,9],[10,11],[11,12],[13,14],[14,15]]],
        ['main_7',3,[[0,1],[3,4],[7,8],[8,9],[10,11],[13,14],[14,15]]],
        ['main_7',4,[[2,3],[4,5],[7,8],[7,9],[8,10],[9,10],[11,12],[13,14],[15,16],[18,19],[19,20]]],
        ['main_7',6,[[0,1],[1,2],[2,3],[4,5]]]
    ];
    for(const reverse of [false,true]) for(const [id,node,pairs] of dependencies) {
        const lines=readThrough(comic.getPlan(id,node),reverse).state.entries.flatMap(e=>e.lines||[]);
        for(const [before,after] of pairs) assert.ok(lines.indexOf(before)<lines.indexOf(after),`${id}:${node} ${before} before ${after}`);
    }
});

test('new perspectives stop before the next revelation and restore either chosen order',()=>{
    for(const [id,node,reveal] of [['main_5',1,5],['main_6',5,6],['main_7',4,14]]) {
        for(const reverse of [false,true]) {
            const plan=comic.getPlan(id,node),state=comic.createState(),actions=[];
            let next=comic.flow(plan,state,actions);
            for(let i=0;i<2;i++) {
                assert.equal(next.type,'choice');
                assert.equal(state.entries.some(e=>e.lines?.includes(reveal)),false);
                const views=next.group.views.filter(v=>!next.seen.includes(v.id));
                const action={type:'choose',id:views[reverse?views.length-1:0].id};
                comic.act(plan,state,action);actions.push(action);next=comic.flow(plan,state,actions);
                assert.deepEqual(comic.restore(plan,actions).state,state);
            }
            assert.equal(next.type,'end');
            assert.ok(state.entries.some(e=>e.lines?.includes(reveal)));
        }
    }
});

test('new cast has distinct original silhouettes and late Peter portraits preserve the earlier phase',()=>{
    const names=['承擔','周瑜','UR卡','卡德','赫特','伊魯帕恩','戰士','售貨員','魔眼','K型戰機'];
    const portraits=names.map(name=>art.portrait(name));
    for(const svg of portraits) assert.match(svg,/^<svg/);
    assert.equal(new Set(portraits).size,names.length);
    const original=art.portrait('Peter pro');
    assert.notEqual(art.portrait('Peter pro','right','abyss'),original);
    assert.equal(art.portrait('Peter pro'),original);
    for(const ch of Object.values(comic.chapters).slice(4)) {
        const scenes=Object.values(ch.nodes).flatMap(p=>p.flatMap(f=>f.type==='frame'?[f.scene]:f.views.flatMap(v=>v.frames.map(f=>f.scene))));
        assert.equal(new Set(scenes.map(s=>art.render(s))).size,new Set(scenes).size);
    }
});
