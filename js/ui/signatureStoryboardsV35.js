/* Third review: six new films and two focused fixes. All events carry already resolved results. */
(function(root){
    const m=root.SignatureMotion, registry=root.SignatureMotionV33?.registry;
    if(!m||!registry||!root.SignatureMotionV34)return;
    const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const ink='#171717',paper='#efe5cb';
    const p=(d,f='none',cl='',w=6,s=ink)=>`<path class="${cl}" d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
    const g=(cl,a)=>`<g class="${cl}">${a}</g>`;
    const at=(x,y,s,a)=>`<g transform="translate(${x} ${y}) scale(${s})">${a}</g>`;
    const svg=(cl,a)=>`<svg class="${cl}" viewBox="0 0 600 850" xmlns="http://www.w3.org/2000/svg" stroke="${ink}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${a}</svg>`;
    const text=(x,y,v,size=28)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}">${e(v)}</text>`;
    const field=color=>p('M0 0H600V850H0Z',color);
    const actor=(name,x,y,s,cl)=>g(cl,root.CharacterArt?.figure?.(name,{x,y,scale:s})||'');
    const target=(d,x,y,s,cl)=>actor(d.target||'戰士',x,y,s,cl)+g(`${cl}-guard`,at(x,y,s,p('M-78-115 0-140 78-115V30L0 90-78 30Z','#9bb2a3')));
    const names=d=>String(d.name||'').split('・').filter(Boolean);
    const card=name=>`<div class="v34-card">${root.CharacterArt?.markup?.({name})||''}<b>${e(name)}</b></div>`;
    const hit=d=>d.success===false?'未命中':d.outcome==='dodged'?'對手閃避':d.outcome==='blocked'?'傷害被抵擋':`${d.damage??0} 傷害`;
    const limb=(d,skin='#b87852',width=19)=>p(d,'none','',width+7)+p(d,'none','',width,skin);
    const knife=()=>p('M-7 0 12-120 35-146 29-35 10 8Z','#c6d1c6')+p('M-18 5h44v13h-44Zm9 13h22v65h-22Z','#795742');
    const hunter=(cl,x,y,s,crouch=false)=>g(cl,at(x,y,s,
        g('n35-hunter-backleg',limb(crouch?'M25 86 65 112 42 146':'M25 86 65 130 47 180')+p(crouch?'M32 140h25l8 15H22Z':'M36 174h26l8 16H25Z','#b87852'))+
        g('n35-hunter-frontleg',limb(crouch?'M-25 86-66 115-41 145':'M-25 86-45 135-86 150')+p(crouch?'M-53 140h28v15h-37Z':'M-90 142-110 151-97 168-72 158Z','#b87852'))+
        p('M-60 96-45-13 0-31 44-13 64 96Z','#b87852')+p('M-31 10 0 34 30 10M0 34v55','none','',4)+p('M-49 76H52L40 109H-39Z','#596557')+
        `<ellipse cx="0" cy="-64" rx="35" ry="46" fill="#b87852"/>`+p('M-37-73q-3-55 38-50 39 1 36 50L20-98-34-71Z',ink)+p('M-37-94h74v17h-74Z','#bc6250')+p('M-23-90l12 10 12-10 12 10 12-10',paper,'',3)+p('M-22-57h12m20 0h12M-12-35h24','none','',4)+
        g('n35-hunter-backarm',limb('M-45 3-78 29-90-4'))+g('n35-hunter-swordarm',limb('M44 3 75 30 102 0')+at(102,0,.85,knife()))+
        p('M-36-90-80-58-110-72M-34-86-80-35-113-39','none','n35-hunter-ribbon',12,'#bc6250')));
    // UR's established gold jacket, black tie, swept hair and cut glasses; arm rigs belong to the action.
    const ur=(cl,x,y,s,arms)=>g(cl,at(x,y,s,p('M-60 95-45-17 0-34 44-17 64 95Z','#f3c644')+p('M-27-20 0 24 28-20M-5 18H5l8 43-13 15-13-15Z',ink)+`<ellipse cx="0" cy="-65" rx="35" ry="44" fill="#e7c59d"/>`+p('M-35-82q-6-46 42-36l28 24-22-6-46 18Z',ink)+p('M-39-66l34 1-2 20h-28Zm45 1 33-1-4 21H9Z',ink,'',4)+p('M-26-60l8 11m36-11 8 11M-5-57H6',paper,'',3)+p('M-13-28q15 13 30-5','none','',4)+arms));
    const bill=(cl='')=>g(cl,p('M-52-25H52v50H-52Z','#b7c8a6')+p('M-40-15H40v30H-40Z','none','',3,'#526b50')+`<ellipse rx="15" ry="19" fill="#d7d8af"/>`+text(0,8,'$',23));
    const cashBrick=()=>p('M-62-30 50-43 73-18 73 39-40 52-62 30Z','#73936b')+p('M-62-30V30l112-13V-43Z','#d4dab8')+p('M-62-30 50-43 73-18-40-5Z','#b7c8a6')+p('M-58-19 50-32m-108 24 108-13m-108 24L50-10m-108 24L50 1','none','',3,'#526b50')+p('M-12-35 8-38 30-13V44L10 46V-12Z',paper)+p('M48-41 71-18V37L50 17Z','#829d74');
    const descriptions={},kinds=[];
    function describe(kind,beats){
        descriptions[kind]=beats.map((b,i)=>['入場：','蓄勢：','主動作：','揭示：','退場：'][i]+b).join('。')+'。';
        registry.find(item=>item.kind===kind).description=descriptions[kind];
    }
    function film(kind,beats,duration,cues,render){
        kinds.push(kind);describe(kind,beats);
        m.scenes[kind]={character:true,duration,cues,markup:(d={})=>`<section class="n35-film n35-${kind}" data-film="${kind}" data-success="${d.success!==false}" data-immune="${!!d.immune}" data-outcome="${e(d.outcome||'hit')}"><div class="n35-page">${render(d)}</div></section>`};
    }

    film('kingCurse',[
        '骷髏王與真正目標隔著石地對峙，目標腳下拖著長影，中央空沙漏懸在半空','王杖點住影子，影子沿地面被牽進沙漏下半，骨王抬杖把整只沙漏倒轉','黑沙由上半流向下半，對手影子被拉成兩道缺口；免疫時黑沙由裂縫漏到地上','侵蝕比例出現在沙漏腰部，下方兩個刻痕記錄真正持續回合，不提前扣血','王杖收回，沙漏縮回目標影中，留下侵蝕狀態'
    ],9800,[[100,1],[1550,2],[3350,5],[5100,6],[6750,3]],d=>
        svg('n35-curse-shadow',field('#a6afa2')+p('M0 650 600 570V850H0Z','#66796c')+actor('骷髏王',125,610,1.5,'n35-curse-king')+target(d,460,590,1.05,'n35-curse-victim')+
        p('M455 695Q270 760 185 650L310 680 455 660Z','#263a2e','n35-curse-shadowbody')+p('M450 680Q250 770 300 520V390','none','n35-curse-thread',18,'#263a2e')+
        g('n35-curse-staff',p('M180 510 235 170','none','',13,'#718776')+p('M210 170h50m-25-25v50','none','',12,'#ddd6b3'))+
        g('n35-curse-hourglass',p('M220 150h160v30H220Zm0 360h160v30H220Z','#b9a56f')+p('M235 180Q230 285 292 330q-62 45-57 180h130q5-135-57-180 62-45 57-150Z','#d3d5ba')+p('M250 205h100l-50 100Z','#2e4034','n35-curse-sand-top')+p('M250 490 300 420 350 490Z','#2e4034','n35-curse-sand-bottom')+p('M300 320v110','none','n35-curse-sandfall',8,'#2e4034'))+
        p('M240 210 330 310 285 390 360 475','none','n35-curse-glasscrack',12,paper))+
        `<h2 class="n35-curse-name">詛咒</h2><div class="n35-curse-inscription n35-reveal" data-result="kingCurse"><strong>${d.immune?'免疫':`${e(d.percent??10)}%`}</strong><span>${d.immune?'未附著侵蝕':`侵蝕 · ${e(d.turns??2)} 回合`}</span></div>`);

    film('kingResistance',[
        '骷髏王倒下，黑色名冊翻到寫著他名字的一頁，紙張向倒下的王壓來','一隻骨手從頁縫扣住紙面，另一隻手抓住書脊，真正本次復活機率寫在頁角','成功時雙手反向撕開整頁，骷髏王由裂口後撐身站起；失敗時紙面壓住骨手，名冊闔上','成功者留下實際復活HP和下次機率；失敗名冊留下陣亡，本次判定不重擲','碎紙飄離或闔書收走，再接原本死亡與換人流程'
    ],10300,[[100,1],[1700,2],[3700,5],[5600,6],[7300,3]],d=>
        svg('n35-resistance-record',field('#525c58')+p('M0 740 600 690V850H0Z','#929b87')+actor('骷髏王',300,570,1.9,'n35-resistance-king')+
        g('n35-death-book',
        g('n35-death-page-left',p('M105 180 300 135V690L105 730Z','#283b31')+p('M125 190 300 155v515L125 705Z',paper)+text(215,300,'骷髏',40))+
        g('n35-death-page-right',p('M300 135 545 185V730L300 690Z','#283b31')+p('M300 155 525 195v510L300 670Z','#d4c9aa')+text(410,300,'王',40)+p('M345 380H480m-135 50H480m-135 50H480','none','',6,'#8c8f76')))+
        g('n35-death-hand-left',limb('M155 640 190 440 245 390','#d5d7c0',22)+p('M238 390v-60m0 60 20-75m-20 75 40-55','none','',12,'#d5d7c0'))+
        g('n35-death-hand-right',limb('M445 640 405 440 350 390','#d5d7c0',22)+p('M355 390v-60m0 60-20-75m20 75-40-55','none','',12,'#d5d7c0'))+
        p('M300 175 280 280 320 360 280 465 320 560 300 690','none','n35-death-tear',19,'#525c58'))+
        `<div class="n35-death-probability">${e(d.chance??100)}<small>% 本次復活判定</small></div><div class="n35-death-verdict n35-reveal" data-result="kingResistance"><b>對死亡的抗性</b><strong>${d.success===false?'復活失敗':`HP ${e(d.hp??30)}`}</strong><span>${d.success===false?'陣亡':`下次 ${e(d.nextChance??90)}%`}</span></div>`);

    film('urWhale',[
        '近景看見整箱綁帶鈔磚，兩手壓住滿溢的紙鈔，UR一把提起整大捆，箱中鈔磚被帶起','切到低角度全身，UR踩穩前腳、轉腰把整捆錢拉到肩後，肩膀與手肘一起繃住','腰帶動肩與手臂猛甩，九捆鈔磚拖出厚重錢浪；鏡頭沿鈔票衝到真正對手正面，整捆砸臉時短暫停拍再後仰，鈔帶崩開散成滿屏錢雨','錢雨落下後臉上仍貼著鈔票，最後一張大鈔掠過鏡頭翻出真正傷害、目標最大HP與25%基礎；抵擋時撞盾散開，閃避時錢浪穿過空位','鈔票沿臉與肩頭滑落，前景錢雨退到畫格外，留足閱讀時間後回到戰鬥'
    ],10800,[[100,1],[1450,2],[2850,5],[3650,6],[4700,7],[6500,3]],d=>
        svg('n35-cash-throwshot',field('#ceaf54')+p('M0 740 600 650V850H0Z','#8a9b82')+
        g('n35-cash-throw-rush',p('M0 0 450 350 0 80ZM600 20 470 350 600 140ZM0 850 470 400 100 850ZM600 850 480 410 600 670Z','#e6d696','',0)+p('M0 300 345 360M30 480 360 400M30 595 370 440','none','',10,'#645c31'))+
        target(d,505,425,.95,'n35-cash-wide-victim')+
        g('n35-cash-windbody',at(185,490,1.5,p('M-38 90-65 182-110 195-110 213h81L8 110 52 202h71v-20l-45-17-32-75Z','#343a32'))+
        ur('n35-cash-ur',185,490,1.5,limb('M-50 9-85 50-70 90','#e7c59d',20)+g('n35-cash-throwarm',limb('M50 9 95-10 132-60','#e7c59d',24)+g('n35-cash-bundle',at(132,-77,1,cashBrick()+at(-8,-26,1,cashBrick())+at(-16,-52,1,cashBrick()))))))+
        g('n35-cash-case',p('M20 695 225 670 275 805 55 835Z','#4e5c4c')+p('M20 695 48 585 240 570 225 670Z','#a98e59')+Array.from({length:6},(_,i)=>at(75+(i%3)*53,675-Math.floor(i/3)*36,.48,cashBrick())).join(''))+
        Array.from({length:9},(_,i)=>`<g class="n35-cash-thrown-brick" style="--i:${i};--dy:${(i%3-1)*35}px">${at(420,410,.75,cashBrick())}</g>`).join('')+
        Array.from({length:28},(_,i)=>`<g class="n35-banknote n35-banknote-${i}" style="--i:${i};--dy:${(i%7-3)*34}px">${at(420,410,.55,bill())}</g>`).join(''))+
        svg('n35-cash-grabshot',field('#cfb66f')+p('M0 510 600 430V850H0Z','#374a39')+p('M35 390 520 315 590 680 65 790Z','#a58b51')+
        g('n35-cash-vault-pile',Array.from({length:15},(_,i)=>at(95+(i%5)*99,590-Math.floor(i/5)*70,.83,cashBrick())).join(''))+
        g('n35-cash-grabbed',at(300,395,1.5,cashBrick()+at(-5,-24,1,cashBrick())+at(-10,-48,1,cashBrick()))+limb('M-40 250 130 280 200 370 270 395','#e7c59d',48)+limb('M650 155 490 245 420 360 350 395','#e7c59d',48)+p('M230 395 250 375 270 395m70-8 20-18 20 15','none','',12,'#b68c65')))+
        svg('n35-cash-impactshot',field('#252e24')+
        p('M300 360 0-40 130 0ZM300 360 600-50 510 0ZM300 360 640 160 600 250ZM300 360 650 800 540 850ZM300 360 100 900 0 790ZM300 360-40 260 0 180Z','#d9c368','',0)+
        g('n35-cash-impact-camera',target(d,300,540,2.65,'n35-cash-victim')+
        g('n35-cash-hitburst',p('M300 330 165 180 225 300 50 320 220 365 155 470 290 395 435 490 375 370 570 330 390 300 455 175Z',paper,'',4))+
        g('n35-cash-facebrick',at(295,345,1.3,cashBrick()+at(-8,-26,1,cashBrick())))+
        g('n35-cash-broken-strap',p('M255 300 240 210 170 180M330 350 420 405 465 475','none','',18,paper))+
        Array.from({length:21},(_,i)=>`<g class="n35-cash-facebill" style="--i:${i};--face-x:${(i%7-3)*23}px;--face-y:${Math.floor(i/7)*24-18}px;--turn:${(i%5-2)*13}deg">${at(305,350,.75,bill())}</g>`).join(''))+
        Array.from({length:64},(_,i)=>`<g class="n35-cash-rainnote" style="--i:${i};--rain-x:${(i%9-4)*88}px;--rain-y:${Math.floor(i/9)*105-230}px;--turn:${(i%7-3)*29}deg;--size:${.65+(i%4)*.3}">${at(300,350,1,bill())}</g>`).join(''))+
        `<h2 class="n35-cash-name">大課長</h2><div class="n35-cash-impactword">${d.outcome==='dodged'?'撲空！':d.outcome==='blocked'?'鏘！':'砰！！'}</div><div class="n35-cash-banknote n35-reveal" data-result="urWhale"><strong>${e(hit(d))}</strong><span>目標最大 HP ${e(d.enemyMaxHp??400)}</span><small>${e(d.percent??25)}% 基礎 ${e(d.baseDamage??100)}</small></div>`);

    film('urPrint',[
        'UR把空白牌插入巨型手搖印卡槍的上方紙槽，鏡頭沿紙槽滑向出紙口','左手轉動曲柄，右手扣住握把，墨輪把空白牌推進槍口，機身逐格向後繃緊','扣下扳機，唯一一張印好的牌射向真正對手，撞擊或偏開後沿紙屑翻回前景','飛回的牌完整翻出本次真正角色，撞穿的紙面留下實際傷害，抵擋閃避也保留新牌','UR放下印卡槍，新角色卡送往備戰，紙槽收回'
    ],10000,[[100,1],[1650,2],[3550,5],[5350,6],[7050,3]],d=>
        svg('n35-print-cannon',field('#a6b2a4')+p('M0 730 600 635V850H0Z','#6b8371')+
        ur('n35-print-operator',135,605,1.25,limb('M-50 9-20-65 45-70','#e7c59d',18)+limb('M50 9 95 35 125 5','#e7c59d',20))+
        target(d,485,390,1.1,'n35-print-victim')+
        g('n35-print-gun',`<g transform="translate(270 510) rotate(-22)">${p('M-140-60H60V60H-140Z','#a98e54')+p('M60-30H180V25H60Z','#647c6a')+p('M-70 60-95 135h60L-5 60Z','#3a4c40')+p('M-60-180H40l20 120H-80Z','#c3b78d')+p('M-40-160h58v70h-58Z',paper)+g('n35-print-crank',p('M-155-10h-45v65h35','none','',13,'#4d6251'))+p('M-115-35H35M-115-10H35M-115 15H35','none','',4,'#eadab3')}</g>`)+
        g('n35-print-sheet',at(435,440,1,p('M-45-60h90V60h-90Z',paper)+p('M-30-35h60m-60 20h60m-60 20h60','none','',6,'#8da382')))+
        p('M435 325 490 390 455 435 540 500','none','n35-print-impact',20,paper))+
        `<h2 class="n35-print-name">暴力印卡</h2><div class="n35-print-acquired n35-reveal">${names(d).map(card).join('')}</div><div class="n35-print-puncture n35-reveal" data-result="urPrint"><strong>${e(hit(d))}</strong><span>${e(d.name||'')} 加入備戰</span></div>`);

    film('monaStrike',[
        '霧林中先見真正對手經過樹下，莫那魯道蹲在高枝後，獵刀收在肩旁','鏡頭移近織紋頭帶與握刀的手，他壓低身體，把體重移到樹枝前緣','樹枝向上一彈，莫那躍下斜穿前景，手臂帶刀掃過對手所在格，落地揚起樹葉','樹葉落回地面，刀痕兩側顯示真正傷害或抵擋閃避，之後才接仇恨','莫那收刀退入樹影，畫格沿落葉方向翻走'
    ],10300,[[100,1],[1800,2],[3650,5],[5500,6],[7300,3]],d=>
        svg('n35-ambush-forest',field('#a1b09d')+p('M0 640 600 560V850H0Z','#6b826c')+p('M30 850 55 0h95L115 850ZM475 0L515 850H575L550 0Z','#435f4b')+
        g('n35-ambush-branch',p('M50 355 225 330 320 275','none','',28,'#526848')+p('M135 345 100 285m125 45 20-75','none','',14,'#526848'))+
        target(d,445,610,1.05,'n35-ambush-victim')+hunter('n35-ambush-hunter',165,195,.95,true)+
        p('M240 400Q360 430 515 650','none','n35-ambush-cut',30,paper)+g('n35-ambush-leaves',[0,1,2,3,4,5].map(i=>at(210+i*60,600+(i%2)*45,1,p('M-18 0 0-15 20 0 0 12Z','#b7be8a'))).join(''))+
        p('M0 500Q170 440 600 490','none','n35-ambush-mist',40,'#c1c7ae'))+
        `<h2 class="n35-ambush-name">人頭</h2><div class="n35-ambush-carving n35-reveal" data-result="monaStrike"><strong>${e(hit(d))}</strong><span>${e(d.target||'對手')}</span></div>`);

    film('monaRun',[
        '鏡頭貼著溪石與奔跑的腳，水花濺起，倒木在前方露出','視角拉成林間側向跟拍，莫那雙腿交替沿倒木疾跑，近處樹幹快速掠過','他壓低身體鑽過低枝，借樹幹轉向，示意追擊線只擊中身後舊路徑與樹皮','莫那從另一側樹後轉出，倒木切面刻出下一次閃避一次已準備','水花落回溪中，角色沿林徑離開，保留原本閃避狀態'
    ],10500,[[100,1],[1700,2],[3650,5],[5650,6],[7500,3]],d=>
        svg('n35-chase-side',field('#abb8a2')+g('n35-chase-far',[0,1,2,3,4].map(i=>p(`M${i*190-60} 650l30-680h45l20 680Z`,'#7e987b')).join(''))+
        p('M0 640Q180 570 600 620V850H0Z','#8aa7a1')+p('M-80 690 700 550','none','',62,'#8c7658')+p('M-80 672 700 532','none','',9,'#c6b18b')+
        g('n35-chase-runner',hunter('n35-chase-body',260,445,1.05))+g('n35-chase-near',p('M-100 850-40-50H40L5 850ZM610 850 550-50h95l75 900Z','#36533e')+p('M-30 300 350 345','none','',30,'#36533e'))+
        p('M-100 375 180 390l-35-24m35 24-36 22','none','n35-chase-miss',13,'#9e6450')+g('n35-chase-splinters',p('M180 390l-40-35m50 40 32-40m-45 40-20 35','none','',8,'#ddc9a1'))+
        g('n35-chase-water',p('M120 730l-30-45m40 48 12-40m185-30 20-40m-14 49 36-16','none','',10,'#d4ded0')))+
        svg('n35-chase-footshot',field('#829c8d')+p('M0 570 600 400V850H0Z','#819d99')+p('M55 200 215 360 270 580','none','',60,'#b87852')+p('M210 540 310 590 370 570 400 615 300 660 210 610Z','#b87852')+p('M410 0 315 210 485 300','none','',55,'#b87852')+p('M150 650l-70-70m110 60-20-100m50 90 55-75','none','',16,'#d1ddc9'))+
        `<h2 class="n35-chase-name">跑</h2><div class="n35-chase-logmark n35-reveal" data-result="monaRun"><strong>下次 100% 閃避</strong><span>${e(d.hits??1)} 次攻擊 · 已準備</span></div>`);

    // Keep Curry's approved shot. A separate foreground SVG prevents board/net paint or phase changes hiding the ball.
    const oldShot=m.scenes.v10Curry.markup;
    m.scenes.v10Curry.markup=(d={})=>{
        let html=oldShot(d);
        const ball=html.match(/<g class="n33-curry-ball">[\s\S]*?<\/g>/)?.[0]||'';
        html=html.replace(ball,'');
        return html.replace('</div></section>',`${svg('n35-curry-flight',ball)}</div></section>`);
    };
    describe('v10Curry',[
        '手指壓住籃球縫線，保留庫裡原本的起跳與投籃構圖','屈膝起跳、手肘伸展、手腕壓下，只有一顆球離手','球沿單一連續軌跡從籃板前方進入框心，再由球網下方落出；失敗則碰前緣彈出，不切換另一顆球','保留真正命中率、傷害與護盾結果，球在獨立前景層，不被籃板蓋住','籃球落地彈走，庫裡保留原本收手與結果停留'
    ]);

    // Keep the packet/table sequence, but visibly remove the top strip and peel BOTH torn halves off each real card.
    const oldPacks=m.scenes.urImpossible.markup;
    m.scenes.urImpossible.markup=(d={})=>{
        let html=oldPacks(d).replaceAll('<div class="v34-wrapper"><b>NEON CARD</b><span>角色卡包</span></div><div class="v34-pack-tear"></div>',
            '<div class="n35-pack-shell"><div class="n35-pack-half n35-pack-left"><b>NEON</b><span>角色</span></div><div class="n35-pack-half n35-pack-right"><b>CARD</b><span>卡包</span></div><div class="n35-pack-topstrip"></div></div>');
        html=html.replace(/animation:v34-pack-lift \.65s \.2s both/g,'animation:n35-card-release .65s .85s both');
        const rules=names(d).map((_,i)=>{
            const prefix=`.signature-urImpossible[data-draw-index="${i}"] .v34-packet:nth-child(${i+1})`;
            return `${prefix} .n35-pack-topstrip{animation:n35-strip-tear .65s both}${prefix} .n35-pack-left{animation:n35-foil-left 1.25s .2s both}${prefix} .n35-pack-right{animation:n35-foil-right 1.25s .2s both}`;
        }).join('');
        return html.replace('</div></section>',`<style>${rules}</style></div></section>`);
    };
    m.scenes.urImpossible.timeline=d=>{
        const list=names(d),reveal=2450+list.length*1800;
        return{duration:reveal+2900,cues:[[100,1],[1400,2],...list.map((_,i)=>[2450+i*1800,5,{drawIndex:i}]),[reveal-100,6],[reveal,3,{drawIndex:-1}]]};
    };
    describe('urImpossible',[
        '保留UR桌面與每包真正卡牌，封口完整貼在卡包頂端','手指先撕走上方封條，鋸齒裂口清楚分開，卡包正面沿中線裂成左右兩半','兩半包裝分別向外翻折、剝落到桌邊，卡牌在包裝離開後才完整升起，每張一般卡才接下一包','保留真正順序與取得總結，十張上限、寬圖與長名均完整顯示','雙手收回，拆下的空包裝留在桌側，角色送往備戰'
    ]);
    root.SignatureMotionV35={kinds,descriptions,detailKinds:['v10Curry','urImpossible']};
})(window);
