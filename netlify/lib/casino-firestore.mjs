import {createPrivateKey,sign} from 'node:crypto';
const PROJECT='neoncard-c4e2c',ROOT=`projects/${PROJECT}/databases/(default)/documents`;
export function encode(value){
  if(value===null)return {nullValue:null};
  if(Array.isArray(value))return {arrayValue:{values:value.map(encode)}};
  if(typeof value==='object')return {mapValue:{fields:Object.fromEntries(Object.entries(value).map(([key,val])=>[key,encode(val)]))}};
  if(typeof value==='boolean')return {booleanValue:value};
  if(typeof value==='number'){if(!Number.isFinite(value))throw Error('Invalid numeric data');return Number.isInteger(value)?{integerValue:String(value)}:{doubleValue:value};}
  if(typeof value==='string')return {stringValue:value};
  throw Error('Invalid document data');
}
export function decode(value){
  if('mapValue'in value)return Object.fromEntries(Object.entries(value.mapValue.fields||{}).map(([key,val])=>[key,decode(val)]));
  if('arrayValue'in value)return (value.arrayValue.values||[]).map(decode);
  if('integerValue'in value)return Number(value.integerValue);
  if('nullValue'in value)return null;
  return value.stringValue??value.booleanValue??value.doubleValue??value.timestampValue;
}
export function createFirestore({env=key=>Netlify.env.get(key),fetcher=fetch,clock=Date.now}={}){
  let cachedToken,validUntil=0;
  async function accessToken(){
    if(cachedToken&&clock()<validUntil)return cachedToken;
    const email=env('CASINO_FIREBASE_CLIENT_EMAIL'),encoded=env('CASINO_FIREBASE_KEY_PKCS8');
    if(!email||!encoded)throw Error('Casino service unavailable');
    const now=Math.floor(clock()/1000),b64=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
    const head=b64({alg:'RS256',typ:'JWT'}),body=b64({iss:email,scope:'https://www.googleapis.com/auth/datastore',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
    const unsigned=head+'.'+body,key=createPrivateKey({key:Buffer.from(encoded,'base64'),format:'der',type:'pkcs8'});
    const assertion=unsigned+'.'+sign('RSA-SHA256',Buffer.from(unsigned),key).toString('base64url');
    const response=await fetcher('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error('Casino service unavailable');
    const data=await response.json();if(!data.access_token)throw Error('Casino service unavailable');
    cachedToken=data.access_token;validUntil=clock()+Math.max(0,Math.min(Number(data.expires_in)||300,3300)-60)*1000;return cachedToken;
  }
  async function rpc(suffix,body,method='POST'){
    const token=await accessToken();
    const response=await fetcher('https://firestore.googleapis.com/v1/'+ROOT+suffix,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
    const data=await response.json().catch(()=>({}));
    if(response.status===404)return null;
    if(!response.ok)throw Object.assign(Error('Casino transaction unavailable'),{code:data.error?.status});
    return data;
  }
  async function transaction(work){
    for(let attempt=0;attempt<5;attempt++){
      let transactionId;const writes=[];
      const tx={
        async getAll(paths){
          const documents=paths.map(path=>ROOT+'/'+path);
          // Start and read in one RPC. Keep Firestore's transaction and atomic commit semantics.
          const rows=await rpc(':batchGet',{documents,...(transactionId?{transaction:transactionId}:{newTransaction:{readWrite:{}}})});
          if(!Array.isArray(rows))throw Error('Invalid transaction response');
          const found=new Map();
          for(const row of rows){
            if(row.transaction){if(transactionId&&transactionId!==row.transaction)throw Error('Invalid transaction response');transactionId=row.transaction;}
            const name=row.found?.name||row.missing;
            if(name){if(!documents.includes(name)||found.has(name))throw Error('Invalid transaction response');found.set(name,row.found?decode({mapValue:{fields:row.found.fields||{}}}):null);}
          }
          if(!transactionId||documents.some(name=>!found.has(name)))throw Error('Incomplete transaction response');
          return documents.map(name=>found.get(name));
        },
        set(path,data){writes.push({update:{name:ROOT+'/'+path,fields:encode(data).mapValue.fields}});},
        update(path,data,fieldPaths){writes.push({update:{name:ROOT+'/'+path,fields:encode(data).mapValue.fields},updateMask:{fieldPaths},currentDocument:{exists:true}});}
      };
      try {const result=await work(tx);if(!transactionId)throw Error('Transaction read required');await rpc(':commit',{transaction:transactionId,writes});return result;}
      catch(error){if(transactionId)await rpc(':rollback',{transaction:transactionId}).catch(()=>{});if(error.code!=='ABORTED'||attempt===4)throw error;await new Promise(resolve=>setTimeout(resolve,100*(attempt+1)));}
    }
  }
  return {transaction};
}
