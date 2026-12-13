/* Casino films: independent compositions, shared queue and low-level ink primitives only. */
(function(global){
    'use strict';
    const m=global.SignatureMotion;if(!m)return;
    const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const num=v=>Number(v||0).toLocaleString('en-US');
    const p=(d,fill='none',cl='')=>`<path class="${cl}" d="${d}" fill="${fill}"/>`;
    const g=(cl,body)=>`<g class="${cl}">${body}</g>`;
    const at=(x,y,s,body)=>`<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
    const circle=(x,y,r,fill='#f3c644')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
    const text=(x,y,value,cl='cm-text')=>`<text class="${cl}" x="${x}" y="${y}" text-anchor="middle">${e(value)}</text>`;
    const svg=(cl,body)=>`<svg class="cm-canvas ${cl}" viewBox="0 0 600 650" stroke="#171717" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">${body}</svg>`;
    const bag=()=>p('M-30-61-40-90H40L30-61 24-44C94 15 81 80 43 87H-43C-81 80-94 15-24-44Z','#f3c644')+p('M-31-47H31M-12-12H16q28 0 28 22t-28 22H-17q-28 0-28 22t28 22h34M0-26V79');
    const coin=()=>circle(0,0,23)+p('M-8-9H8M0-15V15M-8 9H8');
    const die=()=>p('M0-58 56-29V32L0 64-56 32V-29Z','#a8b6e9')+p('M-56-29 0 3 56-29M0 3V64')+circle(0,-28,5,'#171717')+circle(-27,19,5,'#171717')+circle(27,19,5,'#171717');
    const eye=()=>p('M-96 0Q0-102 96 0 0 102-96 0Z','#fffdf7')+circle(0,0,41,'#a8b6e9')+g('cm-pupil',circle(0,0,17,'#171717'));
    const hand=()=>p('M-60 90-74 20-96-9q-8-25 14-23l34 34-21-99q-4-26 17-23l24 90-7-112q-1-26 22-21l12 126 9-118q2-22 23-17l-2 138 17-91q6-23 24-12l-12 147-26 69Z','#ee533c');
    const ticket=()=>p('M-86-49H86v26q-29 21 0 42v29H-86V19q29-21 0-42Z','#f3c644')+p('M-22-49V48','none','cm-perforation')+text(30,15,'80%','cm-small');
    const cat=()=>p('M-80-65-76-128-32-97H37L80-128 82-60Q113-20 72 21L88 130H-88L-71 20q-43-30-9-85Z','#f3c644')+p('M-43-55h6m70 0h6M-13-32 0-21 13-32M-27 6q27 22 54 0M-46 74h92')+circle(0,75,34,'#fffdf7')+text(0,87,'財','cm-small');
    const icon=id=>({
        dice:die,lens:eye,cat,glove:hand,coupon:ticket,double:bag,
        magnet:()=>p('M-70-65h35v70q0 60 70 0v-70h35V8C70 125-70 125-70 8Z','#ee533c')+p('M-70-65h35v35h-35Zm105 0h35v35H35Z','#fffdf7'),
        recycle:()=>p('M-70-50-55-80H55L70-50 60 90H-60Z','#9eb9a5')+p('M-30 5 0-25 30 5M30 35 5 60-20 35'),
        map:()=>p('M-90-70-30-90 30-70 90-90V70L30 90-30 70-90 90Z','#efd398')+p('M-30-90V70M30-70V90m20-60 20 20m0-20-20 20'),
        contract:()=>p('M-65-90H40L70-60V90H-65Z','#fffdf7')+p('M-45-40H40m-85 25H40M-45 10H5M-10 45 8 65 45 15'),
        pass:()=>p('M-90-60H90V60H-90Z','#a8b6e9')+circle(-40,-15,19,'#fffdf7')+p('M-65 35q25-45 50 0M10-20H65M10 10H65'),
        check:()=>p('M-90-55H90V55H-90Z','#fffdf7')+p('M-65-25H0M-65 25H65M10-5 25 10 65-30')
    }[id]||bag)();
    const scene=(id,body,extra='')=>`<section class="cm-film cm-${id}" data-film="casino-${id}" ${extra}>${body}</section>`;
    const registry=[];
    function register(id,title,beats,markup,data){
        const kind='casino'+id[0].toUpperCase()+id.slice(1);
        m.scenes[kind]={duration:({dice:6200,pass:6200,recruit:6000,lens:5900,check:6000})[id]||5800,cues:[[100,1],[750,2],[1450,5],[2300,6],[3000,3],[3500,7,{resultReady:'true'}]],markup};
        registry.push({kind,title:'賭場・'+title,group:'casino',description:beats.map((b,i)=>['入場：','蓄勢：','主動作：','揭示：','退場：'][i]+b).join('。'),data});
    }
    register('double','雙倍錢袋', ['單袋滑入切割台','壓柄落下拉開袋口','同一袋沿墨線分成兩袋','雙袋旁印出真正倍率或所得','雙袋滑進口袋'],d=>scene('double',
        `<h2 class="cm-d-heading">一袋，變兩袋。</h2>${svg('cm-d-work',p('M70 425H530V455H70Z','#b7bfad')+at(300,300,1,g('cm-d-original',bag()))+g('cm-d-blade',p('M295 80h30v210h-30Z','#d0d3c4')+p('M247 70h125v28H247Z','#ee533c'))+at(190,330,.9,g('cm-d-left',bag()))+at(410,330,.9,g('cm-d-right',bag()))+text(300,540,d.stage==='gain'?`本張 +${num(d.amount)}`:'下一張錢牌 ×2','cm-big cm-d-verdict'))}<p class="cm-d-note">${d.stage==='gain'?'雙倍已計入本張實際所得':'道具牌不消耗效果'}</p>`),{stage:'gain',amount:400});
    register('magnet','聚寶磁鐵',['礦道裡零錢沿地面滾動','吊臂放下紅色U形磁鐵','幣流沿弧線被吸向磁極','磁鐵橫樑顯示真正加額','吊臂帶幣離開'],d=>scene('magnet',
        svg('cm-m-mine',p('M0 580 70 480l60 45 90-55 110 55 80-40 100 40 90-45v170H0Z','#a9b29f')+p('M55 80H545M300 80V170')+g('cm-m-hoist',p('M190 170h62v130q0 78 96 0V170h62v139c0 176-220 176-220 0Z','#ee533c')+p('M190 170h62v66h-62Zm158 0h62v66h-62Z','#fffdf7'))+[0,1,2,3,4].map(i=>at(80+i*105,505-(i%2)*20,1,g('cm-m-coin cm-m-coin'+i,coin()))).join(''))+`<h2 class="cm-m-label">聚寶磁鐵</h2><div class="cm-m-bonus">${d.stage==='gain'?`額外 +${num(d.amount)}`:'鎖定下一張安全牌'}</div><p class="cm-m-risk">炸彈仍會結束本趟</p>`),{stage:'gain',amount:400});
    register('coupon','八折券',['長收據從上方吐出','八折券沿虛線對準收據','剪刀橫切價格條','新價格與本趟累計折抵留在收據','舊價格碎條飄離'],d=>scene('coupon',
        `<div class="cm-q-receipt"><small>CASINO RECEIPT</small><h2>八折券</h2><div class="cm-q-original">${d.stage==='discount'?`原價 ${num(d.original)}`:'整趟購物八折'}</div><strong class="cm-q-paid">${d.stage==='discount'?`實付 ${num(d.cost)}`:'已啟用'}</strong><p>累計折抵 ${num(d.discountUsed)} / 500</p></div>${svg('cm-q-cut',at(300,310,1.7,g('cm-q-ticket',ticket()))+g('cm-q-scissors',circle(110,425,25,'#ee533c')+circle(165,425,25,'#ee533c')+p('M120 402l85-100M155 402l-40-100')))}<p class="cm-q-foot">拆單不重置，整趟最多折500</p>`),{stage:'discount',original:1500,cost:1200,discountUsed:400});
    register('recycle','回收袋',['未使用道具沿輸送帶進場','袋口張開等待投入','道具落入袋中，側壓柄擠出硬幣','秤盤顯示真正回收金額','袋口收緊，硬幣送入口袋'],d=>scene('recycle',
        `<h2 class="cm-r-heading">${d.stage==='recycle'?'舊道具，也值錢。':'回收袋開張！'}</h2>${svg('cm-r-factory',p('M0 270h250v25H0Z','#b7bfad')+(d.stage==='recycle'?g('cm-r-material',at(115,215,.55,icon(d.materialIds?.[0]||'double'))):'')+p('M230 240 250 205h200l20 35-15 285H245Z','#9eb9a5')+p('M265 240H435M250 430H205l-20-85','none','cm-r-press')+g('cm-r-coins',at(480,445,1,coin())+at(510,485,.8,coin())+at(460,505,.8,coin()))+p('M390 550h180M430 550v30h100v-30','#b7bfad'))}<div class="cm-r-scale">${d.stage==='recycle'?`+${num(d.amount)}`:'每件100，上限300'}</div><p class="cm-r-material-names">${e(d.materials?.join('、')||'只回收其他未使用道具，袋本身不能回收')}</p>`),{stage:'recycle',amount:300,materialIds:['double','cat','contract'],materials:['雙倍錢袋','招財貓','豪賭契約']});
    register('cat','招財貓',['矮台升起金色招財貓','招手臂向後蓄勢','手掌連招三次，錢幣循弧線入袋','胸前金幣浮現真正剩餘次數','招手臂收回，金幣落袋'],d=>scene('cat',
        svg('cm-c-statue',p('M110 520h380v45H110Z','#ee533c')+at(300,340,1.2,cat())+at(420,300,1,g('cm-c-arm',p('M-20 80 12-65q18-18 31 2L31 87Z','#f3c644')+circle(27,-63,27)))+[0,1,2].map(i=>at(160+i*140,140+(i%2)*40,.85,g('cm-c-coins cm-c-coins'+i,coin()))).join(''))+`<h2 class="cm-c-title">招財貓・錢牌 +30%</h2><p class="cm-c-count">${d.stage==='gain'?`本張 +${num(d.amount)} ／ 剩 ${d.remaining} 張錢牌`:'接下來三張錢牌，道具不消耗次數'}</p>`),{stage:'gain',amount:390,remaining:2});
    register('map','藏寶圖',['兩端捲軸向外展開','路線從起點沿紙面延伸','三個足跡依序浮現，寶箱現身','啟用時標示三回合；完成時開箱+2000','地圖重新捲起，獎金留入口袋'],d=>scene('map',
        svg('cm-t-map',g('cm-t-paper',p('M70 130q230-30 460 0v370q-230-30-460 0Z','#efd398')+p('M95 160v300m410-300v300','#fffdf7')+p('M120 415q-35-110 110-85t85-90q-20-70 115-55','none','cm-t-route')+[0,1,2].map(i=>at(150+i*122,380-i*76,1,g('cm-t-step cm-t-step'+i,p('M-14-12q26-26 30 0v30h-30Z','#171717')))).join(''))+g('cm-t-chest',p('M360 300h130v110H360Z','#bc7650')+p('M360 300q65-95 130 0Z','#f3c644','cm-t-lid')+p('M412 300h26v76h-26Z','#f3c644')))+`<h2 class="cm-t-heading">藏寶圖</h2><div class="cm-t-discovery">${d.stage==='complete'?'+2,000・寶藏到手':'開始追蹤・再安全通過3輪'}</div><p class="cm-t-note">${d.stage==='complete'?'已計入本趟金額':'取得那一輪不計入；提前喊停放棄獎金'}</p>` ,`data-stage="${e(d.stage)}"`),{stage:'complete'});
    register('glove','貪婪手套',['紅手套從畫面下方套上手腕','指尖張開對準兩張抽象蓋牌','拇指與食指勾住第一張，另一手指勾住第二張','兩張牌分開，指節浮現錢牌各乘2','手指向玩家牌桌伸出'],d=>scene('glove',
        `<h2 class="cm-g-heading">一張不夠？那就兩張！</h2>${svg('cm-g-grip',g('cm-g-one',p('M80 180h170v240H80Z','#fffdf7')+text(165,305,'?','cm-huge'))+g('cm-g-two',p('M350 180h170v240H350Z','#f3c644')+text(435,305,'?','cm-huge'))+at(300,500,1.2,g('cm-g-hand',hand())))}<div class="cm-g-terms"><b>本輪必須依序選兩張</b><span>錢牌各 ×2・任一炸彈全部歸零</span></div>`),{});
    register('dice','鍊金骰',['骰子與真正材料分別進入雙槽','兩槽關閉，鍊金骰翻滾三面','材料被壓入爐心，兩道出料口打開','兩件真正產物分別浮出，不重抽','爐心熄火，產物標示下回合可用'],d=>scene('dice',
        `<h2 class="cm-a-heading">兩件，換兩件。</h2>${svg('cm-a-forge',p('M80 240h440v250H80Z','#9fa9a3')+p('M120 245v-70h120v70m120 0v-70h120v70','#fffdf7')+at(180,170,.65,g('cm-a-die',die()))+at(420,170,.55,g('cm-a-input',icon(d.material||'double')))+circle(300,350,65,'#ee533c')+p('M245 500v70m110-70v70')+g('cm-a-doors',p('M155 440h120v55H155Zm170 0h120v55H325Z','#171717')))}<p class="cm-a-material">消耗：鍊金骰 ＋ ${e(d.materialName||'另一件未使用道具')}</p><div class="cm-a-output">${(d.items||[]).map(item=>`<div>${svg('',at(300,320,item.id==='cat'?1.8:2.3,icon(item.id)))}<b>${e(item.name)}</b></div>`).join('')}</div><p class="cm-a-note">新道具下回合起可用・不產出鍊金骰</p>`),{material:'double',materialName:'雙倍錢袋',items:[{id:'cat',name:'招財貓'},{id:'lens',name:'透視鏡'}]});
    register('contract','豪賭契約',['契約紙斜向壓上牌桌','筆尖沿簽名線劃下','紅章落印，原金額與複製金額分離','兩份金額合併為真正翻倍金額','一圈鐵鏈鎖住下一回合'],d=>scene('contract',
        `<div class="cm-k-paper"><small>ONE ROUND CONTRACT</small><h2>豪賭契約</h2><span class="cm-k-before">${num(d.before)}</span><strong class="cm-k-after">${num(d.after)}</strong><div class="cm-k-sign">━━━━━━━━</div><b class="cm-k-seal">已簽約</b></div>${svg('cm-k-pen',g('cm-k-nib',p('M390 170 250 420l-10 44 37-23 150-250Z','#171717')+p('M275 432l-25-12','#f3c644')))}<p class="cm-k-lock">必須再安全完成1輪，才能喊停</p>`),{before:800,after:1600});
    register('lens','透視鏡',['巨眼從暗色上緣睜開','虹膜聚焦三張真正牌面','光束橫掃，遮紙依序移走','保留本輪真正內容，仍只選一張','眼睛閉合，回到同一輪牌桌'],d=>scene('lens',
        svg('cm-l-eye',at(300,150,1.5,eye())+p('M200 200 40 540H560L400 200Z','#a8b6e954','cm-l-beam'))+`<h2 class="cm-l-heading">全看見了。</h2><div class="cm-l-cards">${(d.cards||[]).map((card,i)=>`<div class="cm-l-card cm-l-card${i}"><small>0${i+1}</small>${svg('',at(300,320,card.type==='bomb'?2:1.8,card.type==='bomb'?circle(0,0,65,'#171717')+p('M0-65q30-60 70-15'):card.type==='item'?icon(card.item):bag()))}<b>${e(card.label)}</b><i>?</i></div>`).join('')}</div><p class="cm-l-note">仍只選一張・真正牌面不會改變</p>`),{cards:[{type:'money',label:'小錢袋 200'},{type:'bomb',label:'炸彈'},{type:'item',item:'cat',label:'招財貓'}]});
    register('pass','黑市通行證',['黑市門縫露出守門者的眼睛','通行證插進門縫被蓋章','兩扇門向外滑開，同稀有度兩名角色走出','真正候選完整並排，只能帶走一人','門留開口，交給玩家選擇'],d=>scene('pass',
        `<div class="cm-b-door cm-b-door-left"></div><div class="cm-b-door cm-b-door-right"></div>${svg('cm-b-peek',p('M210 90h180v65H210Z','#fffdf7')+at(300,122,.65,eye())+g('cm-b-id',p('M180 220h240v140H180Z','#a8b6e9')+circle(240,270,22,'#fffdf7')+p('M218 320q20-45 45 0M295 265h85m-85 35h60')))}<h2 class="cm-b-heading">黑市・一張證，兩個選擇</h2><div class="cm-b-candidates">${(d.characters||[]).map(card=>`<article>${global.CharacterArt?.markup(card)||''}<strong>${e(card.name)}</strong><span>${e(d.rarity||'同稀有度')}</span></article>`).join('')}</div><p class="cm-b-only">兩名不同角色・選中才取得一名</p>`),{characters:[{id:1,name:'戰士',rarity:'COMMON'},{id:23,name:'抽卡員',rarity:'COMMON'}],rarity:'一般'});
    register('check','空白支票',['空白支票從印鈔台拉出','鋼印封住三道挑戰閘門','啟用時三門上鎖；完成時依序開門','只在真正完成時顯示當時金額乘3','支票收回，鎖定剩餘輪數或獎金落袋'],d=>scene('check',
        `<div class="cm-h-cheque"><small>THREE ROUNDS / NO TURNING BACK</small><h2>空白支票</h2><strong>${d.stage==='complete'?`${num(d.before)} → ${num(d.after)}`:'三輪，全過才兌現。'}</strong></div>${svg('cm-h-gates',[0,1,2].map(i=>g('cm-h-gate cm-h-gate'+i,p(`M${50+i*180} 300h140v200H${50+i*180}Z`,'#a8b6e9')+p(`M${75+i*180} 325v140m45-140v140m45-140v140`)+text(120+i*180,570,`第${i+1}輪`,'cm-small'))).join(''))}<div class="cm-h-verdict">${d.stage==='complete'?'三輪安全・金錢 ×3':'已鎖定・再挑戰3輪'}</div><p class="cm-h-warning">${d.stage==='complete'?'使用當時結算後的實際金額':'期間不能喊停，炸彈仍全部失去'}</p>` ,`data-stage="${e(d.stage)}"`),{stage:'complete',before:2400,after:7200});
    register('recruit','商店角色揭曉',['密封招募袋落在櫃檯','拉環沿斜角撕開封口','真正角色卡從紙裂口升起','完整卡圖、真正姓名與新角色或EXP補償停留','角色卡收進永久背包'],d=>scene('recruit',
        `<div class="cm-n-counter"></div><div class="cm-n-envelope"><span>NEONCARD<br>密封招募</span></div><div class="cm-n-tear"></div><article class="cm-n-character">${global.CharacterArt?.markup(d.character||{})||''}<small>${e(d.rarity||'')}</small><h2>${e(d.character?.name||'')}</h2><p>${d.duplicate?`已擁有・轉換 +${num(d.exp)} EXP`:'新角色加入收藏'}</p></article><div class="cm-n-source">${e(d.source||'賭場商店')}・永久獎勵</div>`),{character:{id:4,name:'火車',rarity:'EPIC'},rarity:'史詩',duplicate:false,exp:0,source:'賭場商店'});

    for(const item of registry){
        if(['casinoDouble','casinoMagnet','casinoCoupon','casinoRecycle','casinoCat','casinoMap','casinoCheck'].includes(item.kind))item.scenarios=[{label:'實際結算',data:{}},{label:'使用／啟用效果',data:{stage:'activate',discountUsed:0}}];
        if(item.kind==='casinoRecruit')item.scenarios=[{label:'新角色・火車',data:{}},{label:'重複角色・轉EXP',data:{duplicate:true,exp:115}},{label:'長名稱・完整卡圖',data:{character:{id:163,name:'吳慈母手中線',rarity:'EPIC'},rarity:'史詩',duplicate:false,exp:0}}];
    }
    const itemNames={double:'雙倍錢袋',magnet:'聚寶磁鐵',coupon:'八折券',recycle:'回收袋',cat:'招財貓',map:'藏寶圖',glove:'貪婪手套',dice:'鍊金骰',contract:'豪賭契約',lens:'透視鏡',pass:'黑市通行證',check:'空白支票'};
    const rarityNames={COMMON:'一般',RARE:'稀有',EPIC:'史詩',LEGENDARY:'傳說',MYTHIC:'神話'};
    function events(before,after,action,result,characters=[]){
        const output=[],b=before?.run,a=after?.run;
        const add=(id,data)=>output.push({kind:'casino'+id[0].toUpperCase()+id.slice(1),data});
        if(result.used) {
            const data={stage:'activate',before:b.money,after:a.money};
            if(result.used==='dice') {const material=b.items.find(i=>i.uid===action.other);data.material=material.id;data.materialName=itemNames[material.id];data.items=result.items.map(id=>({id,name:itemNames[id]}));}
            if(result.used==='lens')data.cards=a.board.cards.map(card=>({...card,label:card.type==='bomb'?'炸彈':card.type==='item'?itemNames[card.item]:`${['小','中','大'][card.size]}錢袋 ${num(card.amount)}`}));
            add(result.used,data);
        }
        if(action.type==='continue' && a?.effects.map && !b?.effects.map)add('map',{stage:'activate'});
        if(action.type==='pick' && result.card?.type!=='bomb'){
            if(result.card?.type==='money' && b.effects.double)add('double',{stage:'gain',amount:result.gained});
            if(result.magnet)add('magnet',{stage:'gain',amount:result.magnet});
            if(result.card?.type==='money' && b.effects.cat)add('cat',{stage:'gain',amount:result.gained,remaining:a.effects.cat});
            if(result.mapBonus)add('map',{stage:'complete'});
            if(result.tripled)add('check',{stage:'complete',before:a.money/3,after:a.money});
        }
        if(action.type==='stop'){
            if(a.discount)add('coupon',{stage:'activate',discountUsed:a.discountUsed});
            if(a.canRecycle)add('recycle',{stage:'activate'});
        }
        if(action.type==='recycle')add('recycle',{stage:'recycle',amount:result.recycled,materialIds:b.items.filter(i=>action.items.includes(i.uid)).map(i=>i.id),materials:b.items.filter(i=>action.items.includes(i.uid)).map(i=>itemNames[i.id])});
        if(action.type==='buy' && a.discountUsed>b.discountUsed)add('coupon',{stage:'discount',original:result.cost+a.discountUsed-b.discountUsed,cost:result.cost,discountUsed:a.discountUsed});
        if(result.pending)add('pass',{characters:result.pending.map(id=>characters.find(c=>c.id===id)),rarity:rarityNames[characters.find(c=>c.id===result.pending[0]).rarity]});
        if(result.reward && !result.reward.item){const character=characters.find(c=>c.name===result.reward.name);add('recruit',{...result.reward,character,rarity:rarityNames[character.rarity],source:action.type==='redeem'?'角色自選券':action.type==='choose'?'黑市自選':'賭場商店'});}
        return output;
    }
    async function playEvents(list){
        if(!list.length)return;
        const controls=[...document.querySelectorAll('main,.preview-bar,#modal')].map(el=>({el,inert:el.inert}));
        controls.forEach(({el})=>{el.inert=true;});
        try {for(const event of list)await m.preview(event.kind,event.data);}
        finally {controls.forEach(({el,inert})=>{el.inert=inert;});}
    }
    global.CasinoMotion={registry,events,playEvents};
})(window);
