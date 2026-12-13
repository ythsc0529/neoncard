/* Eight replacement films. CasinoMotion still owns transactions and event routing. */
(function(global){
    'use strict';
    const m=global.SignatureMotion,api=global.CasinoMotion;if(!m||!api)return;
    const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const n=v=>Number(v||0).toLocaleString('en-US');
    const p=(d,f='none',cl='')=>`<path class="${cl}" d="${d}" fill="${f}"/>`;
    const c=(x,y,r,f='#f3c644')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
    const g=(cl,body)=>`<g class="${cl}">${body}</g>`;
    const at=(x,y,s,body)=>`<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
    const tx=(x,y,value,cl='')=>`<text x="${x}" y="${y}" class="${cl}" text-anchor="middle">${e(value)}</text>`;
    const svg=(cl,box,body)=>`<svg class="cv2-svg ${cl}" viewBox="${box}" stroke="#171717" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${body}</svg>`;
    const coin=()=>c(0,0,24)+p('M-9-9H9M0-16V16M-9 9H9');
    const sack=()=>p('M-38-75-52-110H52L38-75 29-54Q106 3 86 80q-6 35-86 35t-86-35Q-106 3-29-54Z','#efbf46')+p('M-40-59H40M-14-16H16q30 0 30 24T16 32h-32q-30 0-30 24t30 24h30M0-30V96');
    const material=id=>{
        if(id==='double')return sack();
        if(id==='cat')return p('M-58-34-62-91-21-65H21L62-91 58-34Q87 16 49 34L61 92H-61L-49 34q-38-18-9-68Z','#efbf46')+p('M-30-9h8m44 0h8M-11 14 0 23 11 14');
        if(id==='lens')return c(0,0,60,'#a8b6e9')+c(0,0,43,'#fffdf7')+p('M40 43 88 92');
        if(id==='glove')return p('M-35 90-61 5q-8-26 12-28l22 35-7-110q0-23 20-20l10 105 11-118q3-19 21-12L24-4l17-87q8-19 24-6L53 48 35 90Z','#ee533c');
        if(id==='magnet')return p('M-60-70h35V5q0 55 50 0v-75h35V5C60 120-60 120-60 5Z','#ee533c');
        if(id==='dice')return p('M0-65 60-30v70L0 75-60 40v-70Z','#a8b6e9')+p('M-60-30 0 5 60-30M0 5V75')+c(0,-28,6,'#171717');
        return p('M-55-80H35L60-55V80H-55Z',id==='map'?'#e8cf9b':'#fffdf7')+p('M-32-35H32M-32-7H32M-32 22H10M0 48l15 14 30-35');
    };
    const film=(name,body,attrs='')=>`<section class="cv2 cv2-${name}" data-film="casino-v2-${name}" ${attrs}>${body}</section>`;
    const kinds=[];
    function replace(id,beats,times,markup){
        const kind='casino'+id[0].toUpperCase()+id.slice(1),[wind,action,turn,reveal,ready,end]=times;
        kinds.push(kind);
        m.scenes[kind]={duration:end,cues:[[100,1],[wind,2],[action,5],[turn,6],[reveal,3],[ready,7,{resultReady:'true'}]],markup};
        const item=api.registry.find(item=>item.kind===kind);
        item.description=beats.map((beat,i)=>['入場：','蓄勢：','主動作：','揭示：','退場：'][i]+beat).join('。');
    }

    // DOUBLE — a low-angle bellows shot cuts to an overhead burst of currency.
    replace('double',['硬幣沿地板滾進巨大腳踏風箱，鏡頭追著幣滾動','鞋底踩下風箱，軟管鼓起，袋身隨氣流膨脹','袋口繩結繃斷，72枚硬幣分批從同一袋口向上爆射，再沿拋物線灑落；袋身在噴射期間仍留在原處','大量硬幣落成厚厚錢堆，中央露出真正所得；啟用時只標記下一張錢牌乘2','俯視幣堆向兩側分流，沿畫面底端收入本趟口袋'],[1050,2150,3900,5000,5600,8100],d=>film('double',
        `<div class="cv2-d-floor"></div><h2 class="cv2-d-word">灌！<br>再灌！</h2>${svg('cv2-d-machine','0 0 700 760',p('M35 590 235 555v90L35 680Z','#a8b6e9')+g('cv2-d-pump',p('M25 520 235 490v60L25 585Z','#ee533c')+p('M35 558l30 35 35-45 35 35 35-45 35 35'))+g('cv2-d-shoe',p('M-40 450h120l45 37 125-10 10 38-300 25Z','#171717'))+p('M230 590Q360 640 390 490','none','cv2-d-hose')+at(455,380,1.4,g('cv2-d-bag',sack()))+g('cv2-d-knot',p('M412 290q-80-50-45-60t62 59q20-88 50-65t-36 75'))+at(25,700,.9,g('cv2-d-firstcoin',coin())))}
        ${svg('cv2-d-burst','0 0 700 760',`<ellipse class="cv2-d-open" cx="455" cy="205" rx="74" ry="18" fill="#171717"/>`+Array.from({length:72},(_,i)=>at(455,205,1,`<g class="cv2-d-spray" style="--dx:${-330+(i*79)%610}px;--peak:${-155-(i*37)%210}px;--land:${-400+(i*61)%670}px;--delay:${(i%9)*.055}s;--size:${.45+(i%5)*.18};--spin:${(i%2?-1:1)*(280+i*17)}deg">${coin()}</g>`)).join(''))}
        ${svg('cv2-d-rain','0 0 700 760',p('M10 645q80-100 170-45 85-75 165-20 120-95 210-5 80-30 135 60v125H10Z','#efbf46')+Array.from({length:48},(_,i)=>at(24+(i*137)%650,612+(i*43)%145,.65+(i%4)*.14,g('cv2-d-settled',coin()))).join(''))}
        <div class="cv2-d-total"><small>雙倍錢袋</small><strong>${d.stage==='gain'?`+${n(d.amount)}`:'下一張錢牌 ×2'}</strong><span>${d.stage==='gain'?'雙倍已計入實得金額':'抽到道具，效果繼續保留'}</span></div>`));

    // Read-only observation cue during the real particle burst; it does not shorten playback.
    m.scenes.casinoDouble.cues.splice(3,0,[2850,8,{burstReady:'true'}]);
    // COUPON — a ticket wraps a fist; a swinging price board takes the punch.
    replace('coupon',['收銀員把原價牌吊上拳擊擂台，價格隨牌擺動','八折券纏上拳頭，手肘向畫面外收緊','拳頭由側面貫入，折抵碎片從價牌斷開飛走','砸扁後的吊牌留下實付金額，邊角印出本趟累計折抵','拳頭退出，價牌緩慢停擺，碎片落到場外'],[1250,2350,3500,4600,5200,7600],d=>film('coupon',
        `<div class="cv2-q-ropes"></div>${svg('cv2-q-arm','0 0 800 800',g('cv2-q-fist',p('M-180 455H130l65-80 104-12 70 40-8 109-74 36-110-30H-180Z','#e2b38e')+p('M166 398l21 109 91 28 60-36-7-86-59-29Z','#efbf46')+p('M197 405l19 98m18-111 19 118m17-117 14 105')+tx(264,464,'八折','cv2-q-print')))}
        <div class="cv2-q-tag"><small>八折券・本趟有效</small><div class="cv2-q-price">${d.stage==='discount'?`原價 ${n(d.original)}`:'整趟購物八折'}</div><strong>${d.stage==='discount'?`實付 ${n(d.cost)}`:'優惠啟用'}</strong><span>累計折抵 ${n(d.discountUsed)} / 500</span></div>
        <div class="cv2-q-chip">${d.stage==='discount'?`折抵 ${n(d.original-d.cost)}`:'最多折500'}</div><div class="cv2-q-impact">砰!!</div><p class="cv2-q-rule">同趟拆單，優惠不重置</p>`));

    // RECYCLE — a rag sack walks in, gulps each actual material and sneezes coins.
    replace('recycle',['布袋拖著縫線腳步走進畫面，嘴巴掀成大袋口','真正未使用道具從不同方向逐件拋向袋口；啟用時只張嘴等待','袋身咀嚼鼓成圓球，打出一個噴嚏，把換得硬幣噴進托盤','托盤邊緣印出真正回收金額，已回收材料名稱隨吊牌留下','布袋束緊袋口鞠躬，托盤帶著硬幣滑回玩家'],[900,2050,3350,4600,5300,7700],d=>film('recycle',
        `<h2 class="cv2-r-call">${d.stage==='recycle'?'吃舊物，吐零錢。':'這袋子，餓了。'}</h2>${svg('cv2-r-creature','0 0 700 800',g('cv2-r-walk',p('M240 590l-55 65 65 20m170-85 60 66-70 20','none','cv2-r-legs')+g('cv2-r-belly',p('M210 250 185 200h330l-25 50 18 120q120 260-153 260T190 370Z','#9eb9a5')+p('M210 250h280M250 280l30 20m140-20-30 20')+p('M220 360Q350 300 480 360q-30 140-130 140T220 360Z','#171717','cv2-r-mouth')+p('M250 354l20 35 30-42m100 0 28 42 23-35','#fffdf7')+p('M205 485l-60-40-45 25m405 15 62-40 45 25')))+g('cv2-r-plate',p('M70 715h560l-50 46H120Z','#e4bb56')+(d.stage==='recycle'?[0,1,2,3,4,5].map(i=>at(205+i*58,690-i%2*20,.8,g('cv2-r-sneeze cv2-r-sneeze'+i,coin()))).join(''):''))+(d.stage==='recycle'?(d.materialIds||[]).map((id,i)=>at([90,600,350][i%3],[160,240,70][i%3],.6,g('cv2-r-food cv2-r-food'+i,material(id)))).join(''):''))}
        <div class="cv2-r-pay">${d.stage==='recycle'?`+${n(d.amount)}`:'每件100・本趟最多300'}</div><p class="cv2-r-tags">${e(d.stage==='recycle'?d.materials?.join('、')||'已回收未使用道具':'回收其他未使用道具，回收袋本身除外')}</p>` ,`data-stage="${e(d.stage)}"`));

    // CAT — a waking cat bats a coin through a vertical pinball course.
    replace('cat',['歪斜的彈珠台亮起，招財貓趴在底部打瞌睡','硬幣滾到貓掌前，貓眼睜開，手掌向後收起','貓掌拍幣，金幣沿折返軌道撞過三枚次數燈','金幣落進加成出口，實得金額與剩餘錢牌燈留在台面','貓掌收回，已用掉的燈熄滅，彈珠台慢慢退出'],[1150,2350,3650,4700,5350,7750],d=>film('cat',
        `<div class="cv2-c-board"><h2>招財彈珠台</h2><span class="cv2-c-mult">錢牌 +30%</span>${svg('cv2-c-track','0 0 600 760',p('M45 80h510v550H45Z','#efbf46')+p('M100 590 470 430 130 280 460 130','none','cv2-c-rail')+[0,1,2].map(i=>g('cv2-c-lamp '+(i<(d.stage==='gain'?Number(d.remaining):3)?'is-lit':'is-spent'),c(180+i*120,100,40,'#fffdf7')+tx(180+i*120,113,String(i+1)))).join('')+g('cv2-c-launch',at(100,590,.8,coin()))+p('M80 660l-10-100 58 25q55-22 95 4l55-30-2 100Z','#fffdf7')+g('cv2-c-sleep',p('M140 625h13m55 0h13'))+g('cv2-c-eyes',c(146,625,7,'#171717')+c(214,625,7,'#171717'))+p('M172 650l10 8 10-8')+g('cv2-c-bat',p('M245 670 255 577q15-29 45-4l10 97Z','#fffdf7')+p('M269 588v20m15-20v20')))}<div class="cv2-c-score">${d.stage==='gain'?`本張 +${n(d.amount)}`:'已上場・接下來三張錢牌'}<small>${d.stage==='gain'?`剩餘 ${Number(d.remaining)||0} 張錢牌`:'抽到道具不扣次數'}</small></div></div>`));

    // LENS — first-person inspection glass sweeps a saved, fixed three-card light table.
    replace('lens',['俯視牌桌上三張蓋牌不動，手把大型檢視鏡推入前景','鏡框壓在牌桌上，鏡下紙背逐漸透明','檢視鏡從左向右掃過三張牌，依原位置揭示本輪真正內容','鏡框退到角落，三張完整牌面同時停留，炸彈與獎勵清楚可比','鏡片移出前景，回到同一輪牌桌交給玩家選擇'],[1000,2200,3500,4500,5200,7600],d=>film('lens',
        `<div class="cv2-l-grain"></div><h2 class="cv2-l-title">紙背，藏不住。</h2><div class="cv2-l-table">${(d.cards||[]).map((card,i)=>`<article class="cv2-l-face cv2-l-face${i}"><small>位置 ${i+1}</small>${svg('','-110 -140 220 280',card.type==='bomb'?c(0,15,65,'#171717')+p('M0-50q2-50 47-48m0-10v20m-10-10h20','#ee533c'):card.type==='item'?at(0,0,.8,material(card.item)):at(0,0,.75,sack()))}<b>${e(card.label)}</b><div class="cv2-l-back">?</div></article>`).join('')}</div>
        ${svg('cv2-l-glass','0 0 700 800',g('cv2-l-scope',p('M420 475 630 700l-40 30-206-227Z','#ee533c')+c(300,350,190,'#fffdf720')+c(300,350,166,'none')+p('M185 260q60-80 152-63','none','cv2-l-shine')))}<p class="cv2-l-rule">真正牌面不變・仍只選一張</p>`));

    // PASS — a hand-carried case opens into two actual dossiers, never two grants.
    replace('pass',['手提箱沿昏暗列車窗影被提上桌，鏡頭轉向箱扣特寫','通行證插進箱扣，機械齒旋轉，箱扣彈開','箱蓋向後翻，左右兩份同稀有度角色檔案從箱內展開','兩名真正候選卡圖完整停留，檔案中間保留只能選一名的封條','箱把垂下，鏡頭停在檔案桌面，交給玩家作真正選擇'],[1200,2400,3550,4750,5550,7950],d=>film('pass',
        `<div class="cv2-b-windows"></div><div class="cv2-b-case"><div class="cv2-b-lid"><span>BLACK MARKET</span></div><div class="cv2-b-base"></div><div class="cv2-b-latch"></div></div>${svg('cv2-b-key','0 0 700 800',g('cv2-b-hand',p('M720 185 540 210l-60 60-65 2-22 35 105 10 47-39 175-18Z','#d5ae8b')+p('M360 245h130v85H360Z','#a8b6e9')+c(390,275,13,'#fffdf7')+p('M420 270h50m-50 25h35')))}<div class="cv2-b-files">${(d.characters||[]).map((card,i)=>`<article class="cv2-b-file cv2-b-file${i}"><small>候選 ${i+1} / ${e(d.rarity||'同稀有度')}</small>${global.CharacterArt?.markup(card)||''}<h2>${e(card.name)}</h2></article>`).join('')}</div><div class="cv2-b-seal">黑市通行證<span>兩名不同角色，只選一名</span></div>`));

    // CHECK — a cheque folds into a paper boat; only success crosses the rapids.
    replace('check',['空白支票被雙手沿中線折成紙船，三道墨色急流向遠處延伸','紙船靠近第一道斷層，三枚兌現章保持空白','真正完成時紙船依序越過三道急流；啟用時停在起點不跨關','完成後紙船攤回支票，三枚安全章與當時金額乘3才出現','支票平放河岸；啟用則保留三輪待完成與不能喊停的條款'],[1100,2300,3650,5000,5800,8200],d=>film('check',
        `${svg('cv2-h-river','0 0 700 900',p('M160 0 520 0 600 900H60Z','#94abc5')+[0,1,2].map(i=>g('cv2-h-rapid cv2-h-rapid'+i,p(`M${110-i*15} ${220+i*190}l60-20 45 25 80-20 90 25 75-30 90 20 40 65-65-25-70 28-85-25-85 20-75-25-60 25Z`,'#fffdf7'))).join('')+p('M235 20 210 170m200-150 30 150M175 720l-20 150m310-150 30 150','none','cv2-h-current')+g('cv2-h-boat',p('M265 100h170l-40 57h-90Z','#fffdf7')+p('M265 100 350 35 435 100 350 125Z','#efbf46')+p('M350 35v90')))}
        ${svg('cv2-h-fold','0 0 700 900',g('cv2-h-sheet',p('M230 30H470V185H230Z','#fffdf7')+p('M250 60H340m-90 30H430m-180 60H430M350 30V185')+g('cv2-h-flap',p('M230 30 350 185 470 30Z','#efbf46')))+g('cv2-h-handleft',p('M0 55h170l76 45 45-2 17 21-70 16-78-31H0Z','#d5ae8b'))+g('cv2-h-handright',p('M700 55H530l-76 45-45-2-17 21 70 16 78-31h160Z','#d5ae8b')))}
        <div class="cv2-h-note"><small>空白支票</small><h2>${d.stage==='complete'?'三輪，全數安全。':'接下來三輪，不能回頭。'}</h2><div class="cv2-h-stamps">${[1,2,3].map(i=>`<b class="cv2-h-stamp cv2-h-stamp${i}"><span>${i}</span><em>安全</em></b>`).join('')}</div><strong>${d.stage==='complete'?`${n(d.before)} → ${n(d.after)}`:'再安全挑戰 3 輪'}</strong><p>${d.stage==='complete'?'當時持有金錢 ×3，已計入本趟':'期間不能喊停・炸彈仍全部失去'}</p></div>` ,`data-stage="${e(d.stage)}"`));

    // RECRUIT — a stage trapdoor, physical cranked curtains, then an actual cast debut.
    replace('recruit',['劇場追光沿觀眾席掃過，紅幕緊閉，地板升降台抬起','側台手轉絞盤，幕繩繃緊，追光對準舞台中央','左右布幕沿繩索拉開，真正角色從舞台升降口登場','舞台刊頭亮出姓名及稀有度，側邊票根印真正新角色或重複EXP','觀眾手掌鼓掌，角色與舞台縮回收藏頁，永久獎勵標記留下'],[1250,2450,3600,4850,5600,8000],d=>film('recruit',
        `<div class="cv2-n-stage"></div><div class="cv2-n-beam"></div><article class="cv2-n-actor">${global.CharacterArt?.markup(d.character||{})||''}</article><div class="cv2-n-curtain cv2-n-left"></div><div class="cv2-n-curtain cv2-n-right"></div>${svg('cv2-n-crank','0 0 700 800',p('M610 0v520H700','none')+g('cv2-n-wheel',c(615,510,42,'#efbf46')+p('M615 468v84m-42-42h84M615 510l45 30')+c(660,540,9,'#ee533c'))+g('cv2-n-stagehand',p('M720 615l-48-35-19-37 15-15 22 35 30 9Z','#d5ae8b')))}
        <div class="cv2-n-marquee"><small>${e(d.rarity||'')} / ${e(d.source||'賭場商店')}</small><h2>${e(d.character?.name||'')}</h2></div><div class="cv2-n-stub">${d.duplicate?'<small>已擁有</small><strong>+'+n(d.exp)+' EXP</strong>':'<small>NEW CAST</small><strong>新角色加入</strong>'}<span>永久收藏</span></div>${svg('cv2-n-audience','0 0 700 200',[0,1,2,3].map(i=>at(65+i*190,200,1,g('cv2-n-clap cv2-n-clap'+i,p('M-35 30-50-65-60-90q0-16 15-5l25 35-7-70q4-14 16-2l12 57 5-80q9-12 17 3l-3 87 14-50q14-12 18 5L30 30Z','#171717')))).join(''))}`));
    api.registry.find(item=>item.kind==='casinoCoupon').scenarios.push({label:'接近折抵上限・只餘100',data:{stage:'discount',original:7000,cost:6900,discountUsed:500}});
    api.registry.find(item=>item.kind==='casinoCat').scenarios.push({label:'最後一張錢牌・次數用完',data:{stage:'gain',amount:390,remaining:0}});
    api.registry.find(item=>item.kind==='casinoRecycle').scenarios.push({label:'只回收一件',data:{stage:'recycle',amount:100,materialIds:['lens'],materials:['透視鏡']}});
    global.CasinoMotionV2={kinds};
})(window);
