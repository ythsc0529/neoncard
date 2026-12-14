/* Firebase login transport; the loopback preview always keeps its separate adapter. */
(function(global){
  'use strict';
  const preview=global.CASINO_PREVIEW===true;
  let identity,loading,local;
  function ready(){
    if(preview)return Promise.resolve(null);
    if(!loading)loading=new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('登入狀態載入逾時，請重新載入。')),15000);
      try {
        AuthManager.init();
        AuthManager.onAuthChanged(user=>{clearTimeout(timeout);if(!user){reject(Error('請先返回主頁登入，再進入賭場。'));return;}if(!identity){identity=user;resolve(user);}},()=>{clearTimeout(timeout);reject(Error('登入狀態載入失敗，請重新載入。'));});
      }catch{clearTimeout(timeout);reject(Error('登入服務載入失敗，請重新載入。'));}
    });
    return loading.catch(error=>{loading=undefined;throw error;});
  }
  async function request(endpoint,options={}){
    const qa=preview&&new URLSearchParams(location.search).has('qa'),user=await ready();
    if(!preview&&AuthManager.getCurrentUser()?.uid!==user.uid)throw Error('帳號已變更，請重新進入賭場。');
    const base=/^https?:$/.test(location.protocol)&&!location.hostname.endsWith('.local')?location.origin:'https://uptocard.netlify.app';
    const network=async(endpoint,options={})=>{
      if(preview){
        const query=new URLSearchParams();if(qa)query.set('qa','');
        for(const key of ['delay','entryError']){const value=new URLSearchParams(location.search).get(key);if(qa&&value)query.set(key,value);}
        if(qa){document.documentElement.dataset.previewRequests=String(Number(document.documentElement.dataset.previewRequests||0)+1);document.documentElement.dataset.previewLastRequest=endpoint==='action'?JSON.parse(options.body||'{}').action?.type||'fixture':endpoint;}
        return fetch('/preview/treasure-api/'+endpoint+(query.size?'?'+query:''),options);
      }
      const send=async refresh=>fetch(base+'/.netlify/functions/casino?endpoint='+endpoint,{...options,cache:'no-store',headers:{...options.headers,Authorization:'Bearer '+await user.getIdToken(refresh)}});
      const response=await send(false);return response.status===401?send(true):response;
    };
    if(typeof global.CasinoLocalTransport==='undefined')return network(endpoint,options);
    local||=global.CasinoLocalTransport.create({send:network,uid:preview?(qa?'preview-qa':'preview-main'):user.uid,characters:ALL_CHARACTERS,store:global.CasinoLocalTransport.createIndexedStore(preview?'neoncard-casino-preview-local-v1':undefined)});
    return local.request(endpoint,options);
  }
  global.CasinoClient={preview,ready,request,get uid(){return identity?.uid;}};
})(window);
