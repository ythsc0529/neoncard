/* Shared deterministic replay. Local play is intentionally not a trusted anti-cheat environment. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./treasureMode.js'));
    else root.CasinoLocalSession=factory(root.TreasureMode);
})(typeof globalThis!=='undefined'?globalThis:this,function(Mode){
    'use strict';
    const allowed=new Set(['pick','continue','use','stop','leave']);
    const terminal=phase=>['shop','bomb','left'].includes(phase);
    function random(cursor){
        if(!Array.isArray(cursor)||cursor.length!==4||!cursor.every(n=>Number.isInteger(n)&&n>=0&&n<=0xffffffff))throw Error('牌局亂數狀態無效');
        let [a,b,c,d]=cursor;
        const next=()=>{a>>>=0;b>>>=0;c>>>=0;d>>>=0;const t=((a+b)|0)+d|0;d=d+1|0;a=b^(b>>>9);b=c+(c<<3)|0;c=(c<<21)|(c>>>11);c=c+t|0;return(t>>>0)/4294967296;};
        next.snapshot=()=>[a>>>0,b>>>0,c>>>0,d>>>0];return next;
    }
    function begin(doc,seed,characters){
        if(!/^[a-f0-9]{32}$/.test(seed))throw Error('牌局種子無效');
        const rng=random(seed.match(/.{8}/g).map(word=>parseInt(word,16)));
        const next=Mode.transition(doc,{type:'start'},{characters,rng}).doc;
        next.localSession={version:1,id:next.run.id,cursor:rng.snapshot(),offset:0,status:'playing'};
        return {doc:next,result:{}};
    }
    function enable(doc,seed){
        if(!doc.run||!['picking','decision'].includes(doc.run.phase)||doc.localSession)throw Error('目前牌局不能切換本機模式');
        if(!/^[a-f0-9]{32}$/.test(seed))throw Error('牌局種子無效');
        const next=structuredClone(doc);next.revision++;
        // Retain all already-generated cards and effects. Only future rounds use this cursor.
        next.localSession={version:1,id:next.run.id,cursor:seed.match(/.{8}/g).map(word=>parseInt(word,16)),offset:0,status:'playing'};
        return {doc:next,result:{}};
    }
    function apply(doc,cursor,action,characters){
        if(!action||!allowed.has(action.type))throw Error('這項操作必須由商店後端結算');
        const rng=random(cursor),result=Mode.transition(doc,action,{characters,rng});
        return {...result,cursor:rng.snapshot()};
    }
    function replay(doc,request,characters){
        const session=doc.localSession;
        if(!session||session.status==='settled'||session.id!==request.session)throw Error('本機牌局識別無效');
        if(!Number.isSafeInteger(request.offset)||request.offset!==session.offset)throw Error('同步進度已更新，請重試同一筆操作');
        if(!Array.isArray(request.actions)||!request.actions.length||request.actions.length>64||typeof request.final!=='boolean')throw Error('同步紀錄格式無效');
        let next=doc,cursor=session.cursor,result;
        for(const action of request.actions){const step=apply(next,cursor,action,characters);next=step.doc;cursor=step.cursor;result=step.result;}
        if(request.final!==terminal(next.run.phase))throw Error(request.final?'請先結束本趟再進行結算':'結束紀錄必須完成結算');
        next.localSession={...session,cursor,offset:session.offset+request.actions.length,status:request.final?'settled':'playing'};
        return {doc:next,result};
    }
    function packet(doc){
        const session=doc.localSession;if(!session)return undefined;
        const output={version:session.version,id:session.id,offset:session.offset,status:session.status};
        if(session.status!=='settled'){
            const {localSession,lastEntryDay,...document}=structuredClone(doc);document.receipts={};
            Object.assign(output,{cursor:[...session.cursor],document});
        }
        return output;
    }
    function view(doc){const output=Mode.view(doc);delete output.localSession;return output;}
    return {begin,enable,apply,replay,packet,view,terminal,random};
});
