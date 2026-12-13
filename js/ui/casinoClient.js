/* Firebase login transport; the loopback preview always keeps its separate adapter. */
(function(global){
  'use strict';
  const preview=global.CASINO_PREVIEW===true;
  let identity,loading;
  function ready(){
    if(preview)return Promise.resolve(null);
    if(!loading)loading=new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('登入狀態載入逾時，請重新載入。')),15000);
      try {
        AuthManager.init();
        AuthManager.onAuthChanged(user=>{clearTimeout(timeout);if(!user){reject(Error('請先返回主頁登入，再進入賭場。'));return;}if(!identity){identity=user;resolve(user);}},()=>{clearTimeout(timeout);reject(Error('登入狀態載入失敗，請重新載入。'));});
      }catch{clearTimeout(timeout);reject(Error('登入服務載入失敗，請重新載入。'));}
    });
    return loading;
  }
  async function request(endpoint,options={}){
    if(preview){const qa=new URLSearchParams(location.search).has('qa');return fetch('/preview/treasure-api/'+endpoint+(qa?'?qa':''),options);}
    const user=await ready();
    if(AuthManager.getCurrentUser()?.uid!==user.uid)throw Error('帳號已變更，請重新進入賭場。');
    const base=/^https?:$/.test(location.protocol)&&!location.hostname.endsWith('.local')?location.origin:'https://uptocard.netlify.app';
    const send=async refresh=>fetch(base+'/.netlify/functions/casino?endpoint='+endpoint,{...options,cache:'no-store',headers:{...options.headers,Authorization:'Bearer '+await user.getIdToken(refresh)}});
    const response=await send(false);return response.status===401?send(true):response;
  }
  global.CasinoClient={preview,ready,request,get uid(){return identity?.uid;}};
})(window);
