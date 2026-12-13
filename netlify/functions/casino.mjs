import {firebaseVerifier} from './turn-credentials.mjs';
import {createFirestore} from '../lib/casino-firestore.mjs';
import serviceModule from '../lib/casino-service.cjs';
import data from '../generated/casino-data.mjs';
const ORIGINS=new Set(['https://uptocard.netlify.app','https://neoncard.local','http://neoncard.local','neoncard://studio','capacitor://localhost']);
export function createHandler({verifyToken=firebaseVerifier(),db=createFirestore(),characters=data.characters,aliases=data.aliases,pools=data.pools,clock=Date.now,rng}={}){
  const service=serviceModule.createCasinoService({db,characters,aliases,clock,...(rng?{rng}:{})});
  return async request=>{
    const origin=request.headers.get('origin'),headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private',Vary:'Origin'};
    // Same established origins as the existing TURN API, including the released native/desktop clients.
    if(origin&&ORIGINS.has(origin))Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type'});
    const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers});
    if(origin&&!ORIGINS.has(origin))return reply(403,{error:'此來源無法使用賭場。'});
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
    const endpoint=new URL(request.url).searchParams.get('endpoint')||'state';
    if(!['state','action','pools'].includes(endpoint))return reply(404,{error:'找不到此服務。'});
    if(request.method!==(endpoint==='action'?'POST':'GET'))return reply(405,{error:'請求方法不符。'});
    const match=/^Bearer ([A-Za-z0-9_.-]+)$/.exec(request.headers.get('authorization')||'');
    if(!match)return reply(401,{error:'請先登入霓虹牌。'});
    let uid;
    try {uid=await verifyToken(match[1]);}catch(error){return reply(error.code==='verification-unavailable'?503:401,{error:error.code==='verification-unavailable'?'登入驗證暫時無法連線，請重試。':'登入已失效，請重新登入。'});}
    try {
      if(endpoint==='pools')return reply(200,pools);
      if(endpoint==='state')return reply(200,await service.read(uid));
      const body=await request.text();if(body.length>16000)return reply(413,{error:'操作內容過大。'});
      let action;try{action=JSON.parse(body);}catch{return reply(400,{error:'操作格式無效。'});}
      return reply(200,await service.execute(uid,action));
    }catch(error){return reply(error.status||503,{error:error.status?error.message:'賭場服務暫時無法連線，請重試同一筆操作。',...(error.state?{state:error.state}:{})});}
  };
}
export default createHandler();
