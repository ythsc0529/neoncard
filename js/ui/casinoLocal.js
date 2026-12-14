/* IndexedDB commits precede presentation. No cloud request is made for ordinary local play. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('../core/casinoLocalSession.js'));
    else root.CasinoLocalTransport=factory(root.CasinoLocalSession);
})(typeof globalThis!=='undefined'?globalThis:this,function(Local){
    'use strict';
    const copy=value=>structuredClone(value);
    const fingerprint=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
    function createIndexedStore(name='neoncard-casino-local-v1'){
        let connection;
        function open(){
            if(!connection)connection=new Promise((resolve,reject)=>{
                if(typeof indexedDB==='undefined'){reject(Error('此裝置無法保存本機牌局，請使用可儲存資料的瀏覽器。'));return;}
                const request=indexedDB.open(name,1);
                request.onupgradeneeded=()=>request.result.createObjectStore('runs');
                request.onsuccess=()=>{request.result.onversionchange=()=>{request.result.close();connection=null;};resolve(request.result);};
                request.onerror=request.onblocked=()=>reject(Error('本機儲存暫時無法開啟，請關閉其他賭場頁面後重試。'));
            }).catch(error=>{connection=null;throw error;});
            return connection;
        }
        return {async change(uid,fn){
            const db=await open();return new Promise((resolve,reject)=>{
                const tx=db.transaction('runs','readwrite'),store=tx.objectStore('runs'),request=store.get(uid);let value,failure;
                request.onsuccess=()=>{try{const result=fn(request.result||null);value=result.value;if(result.record)store.put(result.record,uid);else store.delete(uid);}catch(error){failure=error;tx.abort();}};
                tx.oncomplete=()=>resolve(value);
                tx.onerror=tx.onabort=()=>reject(failure||Error('本機牌局尚未保存，請確認裝置空間後重試。'));
            });
        }};
    }
    function create({send,store,uid,characters=[],uuid=()=>crypto.randomUUID()}){
        let flight;
        const read=()=>store.change(uid,record=>({record,value:copy(record)}));
        const view=record=>({...Local.view(record.doc),daily:record.daily});
        const json=(state,result={},extra={})=>Response.json({state,result,...extra});
        async function accept(data){
            const state=data.state,session=state?.session;if(!state)return data;
            const next=await store.change(uid,record=>{
                if(!session)return {record:null,value:null};
                if(session.status==='settled'){
                    if(record?.id===session.id){record.closed=true;record.doc=copy(state);delete record.doc.session;record.daily=state.daily;record.cloudRevision=state.revision;record.log=[];record.chunk=null;record.finishing=false;}
                    return {record:record?.id===session.id?record:null,value:null};
                }
                if(!record||record.id!==session.id||session.offset>record.baseOffset+record.log.length){
                    record={id:session.id,doc:copy(session.document),cursor:copy(session.cursor),baseOffset:session.offset,cloudRevision:state.revision,log:[],receipts:{},daily:state.daily,finishing:false,chunk:null};
                }else if(session.offset>=record.baseOffset&&state.revision>=record.cloudRevision){
                    const acknowledged=session.offset-record.baseOffset;
                    record.log.splice(0,acknowledged);record.baseOffset=session.offset;record.cloudRevision=state.revision;
                    record.doc.revision=state.revision+record.log.length;record.doc.profile=copy(state.profile);
                    if(record.chunk&&session.offset>=record.chunk.offset+record.chunk.actions.length)record.chunk=null;
                }
                record.daily=state.daily;return {record,value:copy(record)};
            });
            const output={...data,state:next?view(next):{...state}};delete output.state.session;return output;
        }
        async function flush(final){
            if(flight){const result=await flight,current=await read();if(!current||current.closed)return result;}
            const task=(async()=>{
                let latest;
                for(;;){
                    const chunk=await store.change(uid,record=>{
                        if(!record||record.closed||!record.log.length)return {record,value:null};
                        if(!record.chunk){const actions=record.log.slice(0,64);record.chunk={operation:uuid(),revision:record.cloudRevision,offset:record.baseOffset,actions,final:!!(final&&actions.length===record.log.length)};}
                        return {record,value:{...copy(record.chunk),session:record.id}};
                    });
                    if(!chunk)return latest;
                    const response=await send('action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({operation:chunk.operation,revision:chunk.revision,action:{type:'settleLocal',session:chunk.session,offset:chunk.offset,actions:chunk.actions,final:chunk.final}})});
                    const data=await response.json();
                    if(!response.ok)throw Error(data.error||'本趟結算尚未確認，請重試；不會重複領獎。');
                    latest=data;
                    await store.change(uid,record=>{
                        if(!record||record.id!==chunk.session)return {record,value:null};
                        const offset=data.state.session?.offset;
                        if(Number.isSafeInteger(offset)&&offset>=record.baseOffset&&data.state.revision>=record.cloudRevision){
                            const acknowledged=offset-record.baseOffset;
                            if(acknowledged>record.log.length)throw Error('另一個裝置已更新牌局，請重新確認。');
                            record.log.splice(0,acknowledged);record.baseOffset=offset;record.cloudRevision=data.state.revision;
                            record.doc.revision=data.state.revision+record.log.length;record.doc.profile=copy(data.state.profile);
                            if(record.chunk&&record.chunk.offset+record.chunk.actions.length<=offset)record.chunk=null;
                        }
                        if(data.state.session?.status==='settled'){record.closed=true;record.finishing=false;record.doc=copy(data.state);delete record.doc.session;record.daily=data.state.daily;record.log=[];record.chunk=null;}
                        return {record,value:null};
                    });
                    if(chunk.final)return latest;
                }
            })();
            flight=task;
            try{return await task;}finally{if(flight===task)flight=null;}
        }
        async function cloud(endpoint,options){
            const response=await send(endpoint,options);
            if(!response.ok)return response;
            return Response.json(await accept(await response.json()));
        }
        async function request(endpoint,options={}){
            if(endpoint==='state'){
                await read(); // Check storage availability before consuming entry on the server.
                const response=await cloud(endpoint,options);if(!response.ok)return response;
                let data=await response.json(),record=await read();
                if(!record&&['picking','decision'].includes(data.state?.run?.phase)){
                    const converted=await cloud('action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({operation:uuid(),revision:data.state.revision,action:{type:'enableLocal'}})});
                    if(!converted.ok)return converted;data=await converted.json();record=await read();
                }
                if(record&&(record.finishing||record.chunk)){
                    const result=await flush(record.finishing);if(result)return Response.json(await accept(result));
                }
                return Response.json(data);
            }
            if(endpoint!=='action')return send(endpoint,options);
            const request=JSON.parse(options.body||'{}'),action=request.action;
            if(request.fixture){await store.change(uid,()=>({record:null,value:null}));return cloud(endpoint,options);}
            if(action?.type==='start')return cloud(endpoint,{...options,body:JSON.stringify({...request,action:{...action,local:true}})});
            let record=await read();
            if(!record)return cloud(endpoint,options);
            if(record.closed){
                const prior=Object.hasOwn(record.receipts,request.operation)?record.receipts[request.operation]:null;
                if(prior){if(prior.signature!==fingerprint(action))throw Error('操作識別不可重用於其他內容');return json(view(record),prior.result,{replayed:true});}
                return cloud(endpoint,options);
            }
            if(['pick','continue','use','stop','leave'].includes(action?.type)){
                const result=await store.change(uid,record=>{
                    if(!record)throw Error('牌局狀態已更新，請重新確認。');
                    if(typeof request.operation!=='string'||!/^\w[\w-]{7,99}$/.test(request.operation)||!Number.isSafeInteger(request.revision))throw Error('操作格式無效');
                    const signature=fingerprint(action),prior=Object.hasOwn(record.receipts,request.operation)?record.receipts[request.operation]:null;
                    if(prior){if(prior.signature!==signature)throw Error('操作識別不可重用於其他內容');return {record,value:{state:view(record),result:prior.result,replayed:true,finishing:record.finishing}};}
                    if(record.finishing||record.chunk)throw Error('本趟正在同步，請稍候再操作。');
                    if(request.revision!==record.doc.revision)throw Error('另一頁已更新牌局，請重新確認。');
                    const step=Local.apply(record.doc,record.cursor,action,characters);
                    record.doc=step.doc;record.cursor=step.cursor;record.log.push(copy(action));Object.defineProperty(record.receipts,request.operation,{value:{signature,result:step.result},enumerable:true,writable:true,configurable:true});
                    record.finishing=Local.terminal(record.doc.run.phase);
                    return {record,value:{state:view(record),result:step.result,finishing:record.finishing}};
                });
                if(result.finishing){
                    if(action.type==='stop'){
                        const settled=await flush(true);if(settled)return json((await accept(settled)).state,result.result,{replayed:!!result.replayed});
                        const refreshed=await cloud('state');const latest=await refreshed.json();return json(latest.state,result.result,{replayed:!!result.replayed});
                    }
                    void flush(true).catch(()=>{}); // Bomb/abandon renders immediately; resume retries the saved terminal log.
                }
                return json(result.state,result.result,{replayed:!!result.replayed});
            }
            // Permanent selector redemption during play first checkpoints the local log.
            const synced=await flush(record.finishing);record=await read();
            const revision=record?.cloudRevision??synced?.state.revision??request.revision;
            return cloud(endpoint,{...options,body:JSON.stringify({...request,revision})});
        }
        return {request};
    }
    return {create,createIndexedStore};
});
