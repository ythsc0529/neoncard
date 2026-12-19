/* Second direction: twelve new films, keeping the existing resolved-event routes and review IDs. */
(function(root){
    const m=root.SignatureMotion, previous=root.SignatureMotionV33;
    if(!m||!previous)return;
    const ink='#171717',paper='#eee4c9';
    const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const p=(d,f='none',cl='',w=6,s=ink)=>`<path class="${cl}" d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
    const c=(x,y,r,f,cl='')=>`<circle class="${cl}" cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
    const g=(cl,art)=>`<g class="${cl}">${art}</g>`;
    const at=(x,y,s,art)=>`<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`;
    const svg=(cl,art)=>`<svg class="${cl}" viewBox="0 0 600 850" xmlns="http://www.w3.org/2000/svg" stroke="${ink}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art}</svg>`;
    const t=(x,y,text,size=28)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}">${e(text)}</text>`;
    const actor=(name,x,y,s,cl)=>g(cl,root.CharacterArt?.figure?.(name,{x,y,scale:s})||'');
    const target=(d,x,y,s,cl)=>actor(d.target||'戰士',x,y,s,cl)+g(`${cl}-guard`,at(x,y,s,p('M-80-100 0-125 80-100V40L0 95-80 40Z','#91aba4')));
    const names=d=>String(d.name||'').split('・').filter(Boolean);
    const card=(name,cl='')=>`<div class="v34-card ${cl}">${root.CharacterArt?.markup?.({name})||''}<b>${e(name)}</b></div>`;
    const hit=d=>d.success===false?'未命中':d.outcome==='dodged'?'對手閃避':d.outcome==='blocked'?'傷害被抵擋':`${d.damage??0} 傷害`;
    const field=fill=>p('M0 0H600V850H0Z',fill);
    const tile=(x,y,value,cl='',scale=1)=>g(cl,at(x,y,scale,p('M-34-47h68v94h-68Z',paper)+p('M-34 30h68v17h-68Z','#789583')+t(0,16,value,36)));
    const arm=(d,cl='',skin='#d2b08a',width=24)=>g(cl,p(d,'none','',width+8)+p(d,'none','',width,skin));
    const blade=()=>p('M-5 0 11-122 35-148 28-35 13 8Z','#c4d0c6')+p('M-17 5h42v14h-42Zm8 14h21v65h-21Z','#7f5842');
    // Same hunter silhouette and headband as ChronicleArt, with independently hinged limbs.
    const hunter=(cl,x=0,y=0,s=1)=>g(cl,at(x,y,s,
        g('v34-hunter-leg-back',arm('M25 87 64 137 40 181','','#b87852',19)+p('M29 176h27l8 18H20Z','#504d42'))+
        g('v34-hunter-leg-front',arm('M-25 87-43 136-80 152','','#b87852',19)+p('M-84 142-106 151-93 170-68 159Z','#504d42'))+
        p('M-60 96-45-13 0-31 44-13 64 96Z','#b87852')+p('M-31 10 0 34 30 10M0 34v55','none','',4)+p('M-49 75H52L40 108H-39Z','#596557')+
        `<ellipse cx="0" cy="-64" rx="35" ry="46" fill="#b87852"/>`+p('M-37-73q-3-55 38-50 39 1 36 50L20-98-34-71Z',ink)+p('M-37-94h74v17h-74Z','#bc6250')+p('M-23-90l12 10 12-10 12 10 12-10',paper,'',3)+p('M-22-57h12m20 0h12M-12-35h24','none','',4)+
        g('v34-hunter-arm-back',arm('M-45 3-82 36-91 3','','#b87852',20))+
        g('v34-hunter-arm-front',arm('M44 3 72 28 101 1','','#b87852',20)+at(101,1,.85,blade()))+
        p('M-36-90-81-62-112-75M-34-86-78-38-116-41','none','v34-headband-tail',12,'#bc6250')));
    const descriptions={},kinds=[];
    function film(kind,beats,duration,cues,render){
        kinds.push(kind);
        descriptions[kind]=beats.map((b,i)=>['入場：','蓄勢：','主動作：','揭示：','退場：'][i]+b).join('。')+'。';
        const item=previous.registry.find(item=>item.kind===kind);
        item.description=descriptions[kind];
        m.scenes[kind]={character:true,duration,cues,markup:(d={})=>`<section class="v34-film v34-${kind}" data-film="${kind}" data-success="${d.success!==false}" data-immune="${!!d.immune}" data-outcome="${e(d.outcome||'hit')}" data-fatal="${!!d.fatal}" data-empty="${!!d.empty}"><div class="v34-page">${render(d)}</div></section>`};
    }

    film('kingCurse',[
        '低角度看黑白棋盤，骷髏王把骨掌壓向地面，目標站在另一端','骨指逐節收攏，棋盤下的巨大指影朝目標合圍','地磚翻起，兩道帶齒黑根從目標腳下往上攀，王的手掌與根枝同步握緊','侵蝕比例刻進兩圈缺口，真正目標留在根圈中；免疫時根枝折斷落地','骨掌張開退回，棋盤上的兩道齒痕留下兩回合的期限'
    ],9000,[[120,1],[1500,2],[3200,5],[4850,6],[6100,3]],d=>
        svg('v34-curse-board',field('#9daba0')+p('M0 480 600 370V850H0Z','#66796e')+[0,1,2,3,4].map(i=>p(`M${i*160-120} 850 300 380M0 ${510+i*80}H600`,'none','',3,'#acb5a1')).join('')+
        actor('骷髏王',150,275,1.15,'v34-curse-king')+g('v34-curse-palm',p('M90 360 120 475 170 530 235 470 270 355M120 475 105 325m65 205-10-220m75 160 10-150','none','',22,'#dedbc2'))+
        target(d,410,560,1.25,'v34-curse-victim')+g('v34-curse-roots',p('M280 810 315 665 305 595 340 565 328 465M520 810 495 690 520 610 485 570 500 470','none','',25,'#303d34')+p('M315 665 270 620m58-155 37-30m130 255 55-35m-30-45 42-26','none','',13,'#303d34')))+
        `<div class="v34-curse-word">詛<br>咒</div><div class="v34-curse-count v34-reveal" data-result="kingCurse"><strong>${d.immune?'免疫':`${e(d.percent??10)}%`}</strong><span>${d.immune?'黑根未附著':`侵蝕 · ${e(d.turns??2)} 個所屬回合`}</span></div>`);

    film('kingAbsorb',[
        '仰視巨大的黑王，地面散落斷刃，王的嘴部裂口緩緩打開','披風向身後鼓起，碎刃先貼地滑動，鏡頭跟著一片刀刃靠近','斷刃繞過王杖，先後捲入黑王口中，最後一片被骨指捏碎吞入','黑王身上斜切出的白色裂口顯示本次倍率與吸血準備，並未提前攻擊','嘴部閉合，王杖重新落地，力量收進下次傷害'
    ],9200,[[100,1],[1700,2],[3350,5],[5000,6],[6350,3]],d=>
        svg('v34-absorb-hall',field('#d1c6a7')+p('M0 810 300 440 600 810M0 760H600','none','',6,'#9b997f')+actor('骷髏王',300,450,2.7,'v34-absorb-monarch')+
        g('v34-absorb-mouth',p('M245 270q55-35 110 0l-12 55q-45 33-86 0Z','#192720')+p('M255 279l15 19 15-23 15 23 15-23 15 23 15-19',paper,'',3))+
        [0,1,2,3].map(i=>g(`v34-shard v34-shard-${i}`,at(65+i*150,720-(i%2)*65,1,p('M-26 0 23-30 43-12 3 35Z','#c7d0bd')))).join('')+
        p('M95 685Q90 470 250 292M510 720Q550 440 350 300','none','v34-absorb-draft',7,'#eee4c9'))+
        `<div class="v34-absorb-slice v34-reveal" data-result="kingAbsorb"><b>吸收</b><strong>下次 ×${e(d.mult??1.25)}</strong><span>吸血準備 ${e(d.lifesteal??125)}%</span><small>等待下次造成傷害</small></div>`);

    film('kingResistance',[
        '空棋盤上，死神鐮刀從畫格上緣橫切，黑王被斬成上中下三段','三段棋身錯開，僅一條白色脊線還連著王冠，顯示真正的本次機率','成功時脊線猛拉，棋身由下而上撞回原位並頂開鐮刀；失敗時脊線斷開，棋身倒向棋盤外','成功者以真正HP站回原格，下次機率沿格邊改寫；失敗留下空格與陣亡','鐮刀被推走或收回，棋盤翻到下一頁後才繼續死亡處理'
    ],10000,[[100,1],[1750,2],[3700,5],[5500,6],[7100,3]],d=>
        svg('v34-resistance-chess',field('#8f9690')+p('M0 690 600 570V850H0Z','#d7d2b7')+[0,1,2,3,4].map(i=>p(`M${i*150-100} 850 300 570M0 ${690+i*65}H600`,'none','',4)).join('')+
        ['head','body','base'].map(part=>g(`v34-king-piece v34-king-${part}`,actor('骷髏王',300,430,2.2,''))).join('')+
        p('M300 140v530','none','v34-resistance-spine',10,paper)+g('v34-resistance-scythe',p('M40 60 510 650','none','',17,'#7c6d57')+p('M40 60Q350-35 570 280 300 125 100 150Z','#d5d8c7')))+
        `<div class="v34-resistance-odds">${e(d.chance??100)}<small>% 本次復活判定</small></div><div class="v34-resistance-square v34-reveal" data-result="kingResistance"><strong>${d.success===false?'復活失敗':`HP ${e(d.hp??30)}`}</strong><b>${d.success===false?'陣亡，離開棋盤':`下次 ${e(d.nextChance??90)}%`}</b></div>`);

    film('urWhale',[
        'UR從金色袖口彈出黑卡，鏡頭貼著黑卡旋轉到他的拳前','黑卡停成拳面的金屬護板，UR後撤肩膀蓄力，真正目標的漫畫格向後傾','一記帶黑卡的直拳跨過格線，目標所在畫格被打出四分之一缺口；抵擋或閃避依實際結果','目標最大生命分成四格，只標出本次25%基礎值和真正傷害','UR抽回黑卡，破掉的漫畫格從拳邊剝落，傷害不再重算'
    ],9200,[[100,1],[1550,2],[3300,5],[4900,6],[6250,3]],d=>
        svg('v34-whale-duel',field('#d5bf7e')+p('M15 25H585V825H15Z','#ede3c6')+actor('UR卡',145,590,1.8,'v34-whale-ur')+g('v34-whale-enemy-frame',p('M320 155 570 205 540 570 290 520Z','#a3b0a0')+target(d,430,420,1.15,'v34-whale-victim'))+
        g('v34-whale-punch',p('M40 610 115 505 315 450 365 515 120 660Z','#c2a15d')+p('M293 432 355 420 392 450 390 515 340 550 294 516Z','#d9b28a')+p('M322 405h100v130H322Z','#27332e')+p('M340 422h62m-62 97h62','none','',5,'#d6b968'))+
        p('M315 190 420 330 365 415 490 510 430 560 575 655','none','v34-whale-rip',35,paper))+
        `<h2 class="v34-whale-title">大課長</h2><div class="v34-whale-life v34-reveal"><span>目標最大 HP ${e(d.enemyMaxHp??400)}</span><div><i></i><i></i><i></i><i></i></div><small>${e(d.percent??25)}% 基礎 ${e(d.baseDamage??100)}</small></div><div class="v34-whale-hole v34-reveal" data-result="urWhale"><strong>${e(hit(d))}</strong></div>`);

    film('urImpossible',[
        '俯視UR的桌面，金袖把一疊密封卡包推到鏡頭下','手指夾住第一包封口往兩側扯開，角色牌從裂開包裝向上滑出','依真正順序逐包揭示，每張一般卡都讓手再拉一包，非一般卡或原有處理上限才收手','已抽到的真正角色攤成桌上的牌陣，顯示本次張數與完整名字','兩手把桌上新牌收向備戰方向，空卡包被撥到桌邊'
    ],10000,[[100,1],[1500,2],[3300,5],[5000,6],[7000,3]],d=>
        svg('v34-packs-table',field('#9aa99b')+p('M0 130 600 60M0 740 600 820','none','',32,'#987956')+actor('UR卡',95,280,1.15,'v34-packs-ur')+
        arm('M-30 590 160 515 230 465','v34-pack-hand-left','#d5b18c',42)+arm('M630 590 440 515 370 465','v34-pack-hand-right','#d5b18c',42))+
        `<div class="v34-packs-title">根本抽不到<small>一般卡才再拆一包</small></div><div class="v34-packets">${names(d).map((name,i)=>`<div class="v34-packet" style="--i:${i}">${card(name)}<div class="v34-wrapper"><b>NEON CARD</b><span>角色卡包</span></div><div class="v34-pack-tear"></div><span class="v34-pack-caption">${i+1} · ${e(name)}</span></div>`).join('')}</div><style>${names(d).map((_,i)=>`.signature-urImpossible[data-draw-index="${i}"] .v34-packet:nth-child(${i+1}){visibility:visible}.signature-urImpossible[data-draw-index="${i}"] .v34-packet:nth-child(${i+1}) .v34-wrapper{animation:v34-pack-open .55s both}.signature-urImpossible[data-draw-index="${i}"] .v34-packet:nth-child(${i+1}) .v34-card{animation:v34-pack-lift .65s .2s both}`).join('')}</style><div class="v34-packs-spread v34-reveal" style="--rows:${Math.max(1,Math.ceil(names(d).length/3))}" data-result="urImpossible"><b>${names(d).length} 張加入備戰</b>${d.capped?'<small>已達本次10張處理上限</small>':''}<div>${names(d).map(name=>card(name)).join('')}</div></div>`);
    m.scenes.urImpossible.timeline=d=>{
        const list=names(d),reveal=2450+list.length*1200;
        return{duration:reveal+2900,cues:[[100,1],[1400,2],...list.map((_,i)=>[2450+i*1200,5,{drawIndex:i}]),[reveal-100,6],[reveal,3,{drawIndex:-1}]]};
    };

    film('urPrint',[
        '桌上是一張真正空白紙牌，UR把黑卡放在上面，鏡頭從紙面往上看','金袖裡的手臂高高抬起，黑卡和紙牌仍留在同一個位置','UR一掌壓下，黑卡像鋼模把角色壓印進白牌，同一震動把真正對手的格線壓裂','黑卡由一角掀開，露出真正抽到的卡，傷害印在旁邊破裂紙面','UR把黑卡夾回袖口，新牌從壓印位置抬起送往備戰'
    ],9400,[[100,1],[1600,2],[3400,5],[5100,6],[6500,3]],d=>
        svg('v34-print-platen',field('#b7a985')+p('M0 440 600 340V850H0Z','#7e9382')+actor('UR卡',130,355,1.15,'v34-print-ur')+p('M205 320 480 365 435 740 160 695Z',paper)+target(d,100,620,.8,'v34-print-victim')+
        g('v34-print-blackcard',p('M205 320 480 365 435 740 160 695Z','#293831')+p('M230 355 450 392M205 650l200 34','none','',7,'#c6a65f')+t(320,515,'UR',60))+
        arm('M620 105 420 115 310 230','v34-print-palm','#d5b18c',65)+p('M0 590 120 540 80 640 170 680 120 790','none','v34-print-crack',16,paper))+
        `<h2 class="v34-print-title">暴力<br>印卡</h2><div class="v34-print-newcard v34-reveal">${names(d).map(name=>card(name)).join('')}</div><div class="v34-print-imprint v34-reveal" data-result="urPrint"><strong>${e(hit(d))}</strong><span>${e(d.name||'')} 加入備戰</span></div>`);

    film('monaStrike',[
        '近景紅色頭帶掠過，莫那魯道低身握刀，真正目標站在畫格另一側','獵刀向肩後翻起，前腳踩住山坡，人物與刀一起壓低','鏡頭橫跟莫那的跨步，手臂帶獵刀從肩後劈向對手，斜向白刃把格線切開','刀路停在目標身旁，樹葉沿切口飄落，真正傷害或抵擋閃避留在裂開的格中','莫那收刀退到切口另一側，之後才接仇恨被動'
    ],9200,[[100,1],[1600,2],[3250,5],[5000,6],[6250,3]],d=>
        svg('v34-strike-gully',field('#a9b7a1')+p('M0 560 180 460 390 540 600 420V850H0Z','#6b826a')+g('v34-strike-reeds',[0,1,2,3].map(i=>p(`M${i*190-50} 850l55-800m-30 270-70-80m70 40 65-60`,'none','',17,'#4b634d')).join(''))+
        target(d,450,510,1.2,'v34-strike-victim')+hunter('v34-strike-hunter',145,520,1.2)+p('M70 660Q175 250 540 315','none','v34-strike-blade-trail',40,paper)+p('M20 780 555 170','none','v34-strike-seam',9,ink))+
        `<div class="v34-strike-letter">人<br>頭</div><div class="v34-strike-cut v34-reveal" data-result="monaStrike"><strong>${e(hit(d))}</strong><span>${e(d.target||'對手')}</span></div>`);

    film('monaRun',[
        '低機位沿山路追著腳步，莫那雙腿交替跨步，頭帶向後飛','前方山路突然斷開，莫那壓低重心，後腳踩向崖邊','人物向前躍過裂谷，同時攻擊箭影從剛離開的位置穿過，鏡頭追到另一邊','莫那落在對岸轉頭，身後攻擊只打中殘留布影，顯示下次閃避一次已準備','莫那再跨一步走入樹後，裂谷沿畫面下方滑出'
    ],9500,[[100,1],[1800,2],[3500,5],[5200,6],[6700,3]],d=>
        svg('v34-run-ravine',field('#c6c8a7')+g('v34-run-landscape',p('M-200 700 160 490 265 530 245 850H-200ZM350 540 500 410 800 470V850H390Z','#7f956f')+p('M245 850 265 530 350 540 390 850Z','#344b3c')+p('M-200 700 160 490 265 530M350 540 500 410 800 470','none','',20,'#d6c69c'))+
        g('v34-run-sprinter',hunter('v34-run-body',140,490,1.05))+p('M-100 375 265 390l-35-25m35 25-40 25','none','v34-run-arrow',13,'#9e5a4a')+p('M80 420q90-60 165-15','none','v34-run-afterimage',24,'#b4634e'))+
        `<h2 class="v34-run-title">跑</h2><div class="v34-run-clear v34-reveal" data-result="monaRun"><strong>下次 100% 閃避</strong><span>${e(d.hits??1)} 次攻擊 · 已準備</span></div>`);

    film('monaHatred',[
        '獵刀剛收回，鏡頭切近莫那魯道的眼睛與紅頭帶','雙手抓住頭帶兩端向後拉緊，織紋被繃直到畫格邊','紅頭帶甩出，莫那壓低刀刃再向鏡頭抬起，刃邊多出一道清楚攻擊刻痕','真正ATK前後值沿頭帶的織紋展開，表示這次人頭技能後的加攻','雙手鬆開頭帶收刀，織紋退出畫面，沒有額外攻擊'
    ],8300,[[100,1],[1400,2],[2850,5],[4250,6],[5550,3]],d=>
        svg('v34-hatred-portrait',field('#b08e6f')+hunter('v34-hatred-hunter',300,470,2.3)+arm('M30 460 100 250 218 265','v34-hatred-hand-left','#b87852',30)+arm('M570 460 500 250 382 265','v34-hatred-hand-right','#b87852',30)+
        p('M0 250Q300 300 600 250','none','v34-hatred-band',30,'#b35c4d')+g('v34-hatred-raisedblade',at(470,665,2.2,blade()))+p('M470 470l20-6m-16-15 20-7m-15-15 20-7','none','v34-hatred-newnotch',8,paper))+
        `<div class="v34-hatred-weave v34-reveal" data-result="monaHatred"><b>仇恨 · ATK +${e(d.gain??10)}</b><strong>${e(d.beforeAtk??30)} → ${e(d.atk??40)}</strong></div>`);

    film('baoFalseWin',[
        '包牌俠從牌山後探頭，把尚未湊好的三張局部手牌拍向桌中央','他吸一大口氣，胡字氣泡在嘴邊擠大，對手往前探身想看牌','胡聲像一塊巨大的白色紙面撞過桌，對手連椅子向後仰，三張牌依次卡住椅腳','三個停頓拍沿椅邊掛出真正暈眩回合，包牌次數寫在他的胡聲尾巴；免疫時椅子保持穩定','氣泡縮回，卡住椅腳的牌成為狀態記號，錯誤手牌被他藏回袖子'
    ],9000,[[100,1],[1500,2],[3100,5],[4750,6],[6100,3]],d=>
        svg('v34-false-room',field('#b4b79b')+p('M0 530 600 470V850H0Z','#75927d')+actor('包牌俠',115,470,1.35,'v34-false-caller')+g('v34-false-chair',p('M365 260v320h170V260M375 585v170m150-170v170','none','',17,'#806a50')+target(d,450,455,1.05,'v34-false-victim'))+
        [0,1,2].map(i=>tile(300+i*105,675,'中',`v34-false-wedge v34-false-wedge-${i}`,.6)).join(''))+
        `<div class="v34-false-bubble">胡！<span>詐胡</span></div><div class="v34-false-stops v34-reveal" data-result="baoFalseWin"><strong>${d.immune?'免疫暈眩':`暈眩 ${e(d.turns??3)} 回合`}</strong><div>${[1,2,3].map(i=>`<i>${d.immune?'×':i}</i>`).join('')}</div><b>包牌 ${e(d.bao??1)}／6 · 次數 +1</b></div>`);

    film('baoSelfDraw',[
        '牌山內側特寫，一隻手從兩層麻將之間摸出一張牌，鏡頭跟著手抽回','包牌俠把摸到的牌高舉，另一手撐桌，對手抱著椅背等他出牌','成功時牌拍向桌面，近處整排麻將被震起，對手和椅子沿牌浪翻飛；失敗則牌滑出手，桌面紋絲不動','撞歪的桌角露出本次傷害與包牌次數，失敗明示未增加；盾擋或閃避照真正結果','飛牌落回桌面，椅子停在落點，包牌俠收回空手'
    ],9400,[[100,1],[1650,2],[3450,5],[5150,6],[6500,3]],d=>
        svg('v34-selfdraw-perspective',field('#cfbea0')+p('M0 610 600 350V850H0Z','#759582')+actor('包牌俠',120,420,1.5,'v34-selfdraw-bao')+g('v34-selfdraw-seat',p('M385 280v250h160V280m-150 250-10 160m150-160 10 160','none','',15,'#7b654a')+target(d,465,400,1.05,'v34-selfdraw-victim'))+
        arm('M55 520 200 450 260 300','v34-selfdraw-hand','#d2b08a',28)+tile(260,280,'中','v34-selfdraw-picked')+
        [0,1,2,3,4].map(i=>tile(235+i*78,625-i*35,['一','二','三','四','五'][i],`v34-selfdraw-wave v34-selfdraw-wave-${i}`,.65)).join('')+p('M200 650 300 480 280 620 430 440','none','v34-selfdraw-impact',30,paper))+
        `<div class="v34-selfdraw-word">自摸<br>噴飛</div><div class="v34-selfdraw-corner v34-reveal" data-result="baoSelfDraw"><strong>${e(hit(d))}</strong><b>包牌 ${e(d.bao??1)}／6</b><span>${e(d.chance??80)}% · ${d.success===false?'本次未增加次數':'次數 +1'}</span></div>`);

    film('baoLimit',[
        '偷牌時從備戰格上方俯視，包牌俠用骰子分散注意，再把寬袖伸過格線；六次極限則改為四面包圍的牌牆','袖口在真正敵方備戰牌後張開，沒有牌就空手伸回；六次時六張巨牌由外向內靠攏','一張真正角色沿寬袖滑回自己格中；達六次則巨牌合攏把包牌俠擠出畫格，身影消失','偷到的真正角色停在自己備戰格，或六張牌背翻成包到極限的死亡結果','袖子退出，角色留在備戰；極限牌牆向外散開，再交回死亡流程'
    ],9500,[[100,1],[1650,2],[3400,5],[5100,6],[6600,3]],d=>{
        if(d.fatal)return svg('v34-limit-enclosure',field('#ac9d7f')+actor('包牌俠',300,470,1.6,'v34-limit-trapped')+[0,1,2,3,4,5].map(i=>g(`v34-limit-wall v34-limit-wall-${i}`,at(300+Math.cos(i*Math.PI/3)*390,425+Math.sin(i*Math.PI/3)*470,1.7,p('M-70-150h140v300H-70Z',paper)+p('M-70 115H70v35H-70Z','#778b75')+t(0,15,i+1,80)))).join(''))+`<div class="v34-limit-closed v34-reveal" data-result="baoLimit"><b>包牌 ${e(d.bao??6)}／${e(d.limit??6)}</b><strong>包到極限！</strong><span>自殺 · 進入死亡處理</span></div>`;
        return svg('v34-limit-overhead',field('#97aa94')+p('M300 0V850M20 120H580M20 720H580','none','',10,'#465f4d')+actor('包牌俠',100,600,1.1,'v34-limit-owner')+p('M340 210h220v330H340Z','none','',5,'#d5d3b1')+
            g('v34-limit-dice',p('M410 630 465 615 480 670 425 685Z',paper)+c(440,643,5,ink)+c(453,660,5,ink))+
            g('v34-limit-sleeve',p('M20 620 50 510 435 340 485 455 100 650Z','#9a8163')+p('M430 345 480 450','none','',32,'#3b473d')))+
            `<div class="v34-limit-labels"><span>自己的備戰區</span><span>對手備戰區</span></div>${d.empty?'':`<div class="v34-limit-stolen">${names(d).map(name=>card(name)).join('')}</div>`}<div class="v34-limit-ledger v34-reveal" data-result="baoLimit"><strong>${d.empty?'空手而回':'偷牌成功'}</strong><span>${d.empty?'對手備戰區沒有可偷的牌':e(d.name||'')}</span><b>包牌 ${e(d.bao??0)}／${e(d.limit??6)}</b></div>`;
    });
    root.SignatureMotionV34={kinds,descriptions};
})(window);
