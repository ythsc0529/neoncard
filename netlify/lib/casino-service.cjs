'use strict';
const {createHash,randomInt,randomBytes}=require('node:crypto');
const Mode=require('../../js/core/treasureMode.js');
const Local=require('../../js/core/casinoLocalSession.js');
const {isRestricted}=require('./account-restrictions.cjs');
const DAY=86400000;
// Existing free-gacha day resets at 05:00. Use a server-owned Taipei clock for every platform.
const dayAt=time=>Math.floor((time+3*3600000)/DAY);
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
const fail=(message,status,state)=>Object.assign(new Error(message),{status,state});
function createCasinoService({db,characters,aliases={},clock=Date.now,rng=()=>randomInt(0,2**32)/2**32,seed=()=>randomBytes(16).toString('hex')}){
  function profile(raw,uid){
    if(!raw||!Array.isArray(raw.unlockedCharacters)||!raw.inventory)throw fail('請先完成玩家資料設定。',409);
    return {uid,displayName:raw.displayName||'',inventory:{...raw.inventory,characterSelect:raw.inventory.characterSelect||0},unlockedCharacters:[...new Set(raw.unlockedCharacters.map(name=>aliases[name]||name))],exp:raw.exp||0,level:raw.level||0};
  }
  function state(saved,raw,uid){return {...Mode.newDocument(),...saved,profile:profile(raw,uid),receipts:{}};}
  function view(doc,now){
    const output=Local.view(doc),today=dayAt(now),used=doc.lastEntryDay===today?1:0;
    delete output.lastEntryDay;
    const session=Local.packet(doc);if(session)output.session=session;
    output.daily={limit:1,used,remaining:1-used,resetsAt:(today+1)*DAY-3*3600000,timezone:'Asia/Taipei',resetHour:5};
    return output;
  }
  function paths(uid){if(typeof uid!=='string'||!uid||uid.length>128||uid.includes('/')||uid.includes('\0'))throw fail('登入識別無效。',401);return {user:'users/'+uid,run:'casinoRuns/'+uid};}
  async function read(uid){
    const refs=paths(uid),now=clock();
    return db.transaction(async tx=>{const [raw,saved,restriction]=await tx.getAll([refs.user,refs.run,'accountRestrictions/'+uid]);if(isRestricted(restriction,now))throw fail('帳號目前停權，請返回大廳查看處分原因。',403);return {state:view(state(saved,raw,uid),now)};});
  }
  async function execute(uid,request){
    const refs=paths(uid);
    if(!request||request.fixture||!request.action||typeof request.action!=='object'||Array.isArray(request.action)||typeof request.operation!=='string'||!/^[\w-]{8,100}$/.test(request.operation)||!Number.isSafeInteger(request.revision))throw fail('操作格式無效。',400);
    const fingerprint=createHash('sha256').update(JSON.stringify(canonical(request.action))).digest('hex');
    const receipt=refs.run+'/receipts/'+request.operation,now=clock(),tape=[];let cursor=0,sessionSeed;
    return db.transaction(async tx=>{
      cursor=0;
      const [raw,saved,prior,restriction]=await tx.getAll([refs.user,refs.run,receipt,'accountRestrictions/'+uid]);
      if(isRestricted(restriction,now))throw fail('帳號目前停權，請返回大廳查看處分原因。',403);
      const before=state(saved,raw,uid);
      if(prior){if(prior.fingerprint!==fingerprint)throw fail('操作識別不可重用於其他內容。',409,view(before,now));return {state:view(before,now),result:prior.result,replayed:true};}
      if(request.revision!==before.revision)throw fail('狀態已更新，請依最新畫面重新操作。',409,view(before,now));
      if(request.action.type==='start'&&before.lastEntryDay===dayAt(now))throw fail('今日已進入賭場，台灣時間明日05:00重置。',409,view(before,now));
      const draw=()=>{if(cursor===tape.length)tape.push(rng());return tape[cursor++];};
      let next,result;
      try {
        if(request.action.type==='start'&&request.action.local===true)({doc:next,result}=Local.begin(before,sessionSeed||=(seed()),characters));
        else if(request.action.type==='enableLocal')({doc:next,result}=Local.enable(before,sessionSeed||=(seed())));
        else if(request.action.type==='settleLocal')({doc:next,result}=Local.replay(before,request.action,characters));
        else {
          if(before.localSession?.status==='playing'&&request.action.type!=='redeem')throw Error('請先同步本機牌局，再進行商店操作');
          ({doc:next,result}=Mode.transition(before,request.action,{characters,rng:draw}));
          if(request.action.type==='start')delete next.localSession;
        }
      }
      catch(error){throw fail(error.message,400,view(before,now));}
      if(request.action.type==='start')next.lastEntryDay=dayAt(now);
      const privateState={...next};delete privateState.profile;delete privateState.receipts;
      tx.set(refs.run,privateState);
      const patch={},fields=[];
      for(const key of ['drawNormal','drawPremium','drawSpecial','characterSelect']){
        if((next.profile.inventory[key]||0)!==(before.profile.inventory[key]||0)){
          patch.inventory||={};patch.inventory[key]=next.profile.inventory[key]||0;fields.push('inventory.'+key);
        }
      }
      const additions=next.profile.unlockedCharacters.filter(name=>!before.profile.unlockedCharacters.includes(name));
      if(additions.length){patch.unlockedCharacters=[...raw.unlockedCharacters,...additions];fields.push('unlockedCharacters');}
      for(const key of ['exp','level'])if(next.profile[key]!==before.profile[key]){patch[key]=next.profile[key];fields.push(key);}
      if(fields.length)tx.update(refs.user,patch,fields);
      tx.set(receipt,{fingerprint,result,createdAt:now});
      return {state:view(next,now),result};
    });
  }
  return {read,execute};
}
module.exports={createCasinoService,dayAt};
