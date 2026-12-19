/* Eighteen directed shorts. Playback reads resolved combat data only. */
(function(root) {
    const motion=root.SignatureMotion;
    if(!motion || !root.SignatureMotionV21) return;
    const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const p=(d,fill='none',cl='',w=6,stroke='#171717')=>`<path class="${cl}" d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
    const c=(x,y,r,fill,cl='')=>`<circle class="${cl}" cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
    const g=(cl,art)=>`<g class="${cl}">${art}</g>`;
    const at=(x,y,s,art)=>`<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`;
    const svg=(cl,art,box='0 0 600 850')=>`<svg class="${cl}" viewBox="${box}" xmlns="http://www.w3.org/2000/svg" stroke="#171717" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art}</svg>`;
    const t=(x,y,value,size=25)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}">${e(value)}</text>`;
    const actor=(name,x,y,scale,cl)=>g(cl,root.CharacterArt?.figure?.(name,{x,y,scale})||'');
    const target=(d,x,y,scale,cl)=>actor(d.target||'戰士',x,y,scale,cl)+g(`${cl}-shield`,at(x,y,scale,p('M-80-100 0-128 80-100V25L0 90-80 25Z','#98aca8')+p('M0-110V65')));
    const names=d=>String(d.name||'').split('・').filter(Boolean);
    const card=(name,cl='',i=0)=>`<div class="n33-card ${cl}" style="--i:${i}">${root.CharacterArt?.markup?.({name})||''}<b>${e(name)}</b></div>`;
    const hit=d=>d.success===false?'未命中':d.outcome==='dodged'?'對手閃避':d.outcome==='blocked'?'傷害被抵擋':`${d.damage??0} 傷害`;
    const skull=(cl='')=>g(cl,p('M-46 10q-20-99 46-104 66 5 46 104l-18 20v38h-56V30Z','#ddd9bf')+c(-22,-24,13,'#171717')+c(22,-24,13,'#171717')+p('M0-12-8 10H8Zm-28 58h56M-10 34v29m20-29v29'));
    const bone=(x,y,rotate,cl)=>g(cl,`<g transform="translate(${x} ${y}) rotate(${rotate})">${p('M-47-12q-25-25-31-1 0 16 19 16-19 7-9 22 14 15 29-10h78q17 25 30 7 10-17-10-23 23 0 21-17-8-21-31 6Z','#ded8bb')}</g>`);
    const knife=(cl)=>g(cl,p('M-10-95 22-149 31-120 10 6-7 4Z','#bbc4b8')+p('M-18 4h40v10h-40Zm8 10h18v70h-18Z','#886448'));
    const tile=(value,x,y,cl='')=>g(cl,at(x,y,1,p('M-35-49h70v98h-70Z','#f1e6c8')+p('M-35 28h70v21h-70Z','#749385')+t(0,15,value,38)));
    const ball=(x,y,r,cl)=>g(cl,c(x,y,r,'#f2ead4')+p(`M${x} ${y-r*.52}l${r*.5} ${r*.38}-${r*.18} ${r*.57}h-${r*.64}l-${r*.18}-${r*.57}Z`,'#171717')+p(`M${x} ${y-r*.52}V${y-r}M${x+r*.5} ${y-r*.14}l${r*.45}-${r*.18}M${x+r*.32} ${y+r*.43}l${r*.27} ${r*.36}M${x-r*.32} ${y+r*.43}l-${r*.27} ${r*.36}`));
    const basketball=(x,y,r,cl)=>g(cl,c(x,y,r,'#c1814d')+p(`M${x-r} ${y}h${2*r}M${x} ${y-r}v${2*r}M${x-r*.72} ${y-r*.7}q${r*1.4} ${r*.55} ${r*1.4} ${r*1.4}M${x-r*.72} ${y+r*.7}q${r*.3}-${r*1.6} ${r*1.4}-${r*1.4}`));
    // Same approved silhouette, with limbs separated for a real running cycle.
    const runner=()=>g('n33-run-scout',at(135,540,1.15,
        g('n33-run-frontleg',p('M-25 92-65 135-95 120','none','',21,'#b87852')+p('M-95 110-119 116-106 133-84 132Z','#574d40'))+
        g('n33-run-backleg',p('M25 92 75 132 70 180','none','',21,'#b87852')+p('M59 174h30l15 20H56Z','#574d40'))+
        actor('莫那魯道',0,0,1,'')));
    // Curry's established curls, beard, mouthguard and blue/gold 30 jersey;
    // the ball and shooting arms are separate, so only one ball is on screen.
    const shooter=()=>g('n33-curry-shooter',at(145,590,1.5,
        p('M-25 51-33 96h-18v15h37L0 58l14 53h37V96H33L25 51Z','#a77d5a')+
        p('M-37 55-32-30h64l5 85H10L0 37-10 55Z','#658fa8')+p('M-22-25v30h44v-30M-30 49h19m22 0h19','none','',5,'#d6bb69')+
        t(0,27,'30',30)+`<ellipse cx="0" cy="-73" rx="30" ry="39" fill="#bc9470"/>`+
        p('M-29-84q-8-40 30-38 35 3 28 38L11-98-3-92-15-100Z','#514539')+
        p('M-14-48q14 25 28 0v14q-14 13-28 0Z','#66503e','',3)+p('M-19-67h9m20 0h9M11-39l16 4-3 11-14-5','none','',3)));
    const registry=[];
    function film(kind,title,beats,duration,cues,render,data={},scenarios=[]) {
        const description=beats.map((b,i)=>['入場：','蓄勢：','主動作：','揭示：','退場：'][i]+b).join('。')+'。';
        registry.push({kind,title,description,data,scenarios:scenarios.length?scenarios.map(([label,data])=>({label,data})):undefined,group:'character'});
        motion.scenes[kind]={character:true,duration,cues,markup:(d={})=>`<section class="n33-film n33-${kind}" data-film="${kind}" data-success="${d.success!==false}" data-outcome="${['blocked','dodged'].includes(d.outcome)?d.outcome:'hit'}" data-immune="${!!d.immune}" data-fatal="${!!d.fatal}" data-empty="${!!d.empty}"><div class="n33-canvas">${render(d)}</div></section>`};
    }

    film('v10Erosion','不死者・侵蝕',[
        '俯視破紙戰場，不死者從紙縫伸手，鏡頭沿指尖前進','手指拉出細黑線，黑線分岔成會爬行的墨蟲','墨蟲沿折線越過兩個漫畫格，鑽入真正對手的外輪廓，紙面逐點被蛀空','侵蝕的兩道回合齒痕印在破口旁；免疫時墨蟲碰到封層後掉落','不死者抽回線頭，鏡頭退出被蛀穿的紙頁'
    ],8200,[[120,1],[1300,2],[2850,5],[4300,6],[5550,3]],d=>
        svg('n33-erosion-paper',p('M0 0H600V850H0Z','#d8d3b8')+p('M15 430 210 395 230 220 570 180M210 395 255 810','none','',8)+actor('不死者',105,620,1.25,'n33-erosion-caster')+target(d,422,345,1.15,'n33-erosion-target')+p('M120 590Q70 430 230 425T390 335','none','n33-erosion-thread',13,'#586e62')+g('n33-erosion-insects',[0,1,2,3,4].map(i=>g(`n33-insect n33-insect-${i}`,at(115,570,1,p('M-15 0 0-13 15 0 0 13Z','#202a25')+p('M-16-12 16 12m-32 0 32-24')))).join(''))+g('n33-erosion-holes',c(395,338,22,'#171717')+c(445,367,32,'#171717')+c(430,298,15,'#171717')))+
        `<h2 class="n33-erosion-name">侵<br>蝕</h2><div class="n33-erosion-margins n33-reveal" data-result="v10Erosion"><b>${d.immune?'對手免疫負面效果':'侵蝕已附著'}</b><strong>${e(d.percent??10)}%</strong><span>${d.immune?'未施加狀態':`持續 ${e(d.turns??2)} 個所屬回合`}</span></div>`,
        {percent:10,turns:2,target:'伊魯帕恩'},[['一般附著',{}],['免疫，未附著',{immune:true}],['寬型對手',{target:'火車'}]]);

    film('kingCommand','骷髏王・王之權能',[
        '高處俯視王座與左右兩條封棺，骷髏王抬起權杖','權杖落地，骨節地磚依序翻起，兩道命令沿不同地縫推進','左棺先被手掌推開，右棺再由肩部撞開，兩名不死者一前一後站起','鏡頭變成墓園出口，真正兩名召喚者走到門邊，名字刻在門楣','權杖收回，兩名不死者越過出口進入備戰'
    ],8500,[[100,1],[1400,2],[2800,5],[4600,6],[5750,3]],d=>
        svg('n33-command-yard',p('M0 0H600V850H0Z','#9ca49b')+p('M30 0 180 350H420L570 0M180 350 30 850m390-500 150 500M30 510H570M30 695H570','none','',4)+p('M180 235V30H420V235Z','#535c57')+actor('骷髏王',300,200,1.25,'n33-command-king')+g('n33-command-scepter',p('M340 100 370 405','none','',15,'#b9a565')+c(350,185,27,'#c2b078'))+p('M370 405 190 535 145 760M370 405 455 545 470 770','none','n33-command-crack',16,'#eee0bb')+g('n33-coffin-left',p('M65 480 120 430 230 475 235 720 175 770 65 725Z','#65716b'))+g('n33-coffin-right',p('M350 480 405 430 520 475 520 720 460 770 350 725Z','#65716b'))+actor('不死者',155,650,1.2,'n33-command-left')+actor('不死者',445,650,1.2,'n33-command-right'))+
        `<div class="n33-command-header">王之<br>權能</div><div class="n33-command-exit n33-reveal" data-result="kingCommand"><b>${e(names(d).join('、'))}</b><span>${names(d).length} 名加入備戰區</span></div>`,
        {name:'不死者・不死者'});

    film('kingCurse','骷髏王・詛咒',[
        '骨指把一卷黑色法令從畫面右上展開','卷軸繃成一條斜向封條，骷髏王用指節在封條刻下兩道裂字','封條從卷面剝離，繞過對手背後再回到胸前，交叉扣緊','封條交點露出真正目標與侵蝕比例、回合數；免疫時封條鬆脫','卷軸沿斜角收回，束帶退為狀態記號'
    ],7900,[[100,1],[1100,2],[2500,5],[3950,6],[5100,3]],d=>
        svg('n33-curse-scroll',p('M0 0H600V850H0Z','#595b62')+g('n33-curse-parchment',p('M35 190 430 45 570 620 180 785Z','#b7aa8a')+p('M35 190q-30-50 35-65L430 0q65-15 50 65M180 785q-10 65 50 35L570 680','none','',20,'#8a8777'))+actor('骷髏王',140,640,1.25,'n33-curse-writer')+target(d,380,390,1.3,'n33-curse-target')+g('n33-curse-strips',p('M210 240 545 430 520 480 185 290Z','#ddcf9f')+p('M270 550 500 205 550 225 320 575Z','#ddcf9f'))+p('M225 265 275 290l-8 22 55-8m50 80 20-37 30 23 42-14','none','n33-curse-script',12,'#845854'))+
        `<h2 class="n33-curse-title">詛咒</h2><div class="n33-curse-seal n33-reveal" data-result="kingCurse"><b>${d.immune?'封條被拒絕':'侵蝕封印'}</b><strong>${e(d.percent??10)}% / ${e(d.turns??2)} 回合</strong><span>${e(d.target||'對手')}${d.immune?'免疫負面效果':'獲得侵蝕'}</span></div>`,
        {percent:10,turns:2,target:'戰士'},[['成功附著',{}],['免疫',{immune:true}]]);

    film('kingAbsorb','骷髏王・吸收',[
        '鏡頭推入骷髏王胸前，左右肋骨像兩扇門打開','散落骨片被胸口的空心環吸起，在環外依次對齊','骨片合成前臂骨甲，胸環沿手臂移到掌心，手指握住尚未釋放的力量','倍率刻在手背骨甲，胸環標示下次傷害吸血準備，沒有提前攻擊或治療','手掌合攏、肋骨閉合，力量留待下一次造成傷害'
    ],7600,[[100,1],[1150,2],[2400,5],[3750,6],[4900,3]],d=>
        svg('n33-absorb-anatomy',p('M0 0H600V850H0Z','#444c4b')+actor('骷髏王',300,430,2.25,'n33-absorb-king')+g('n33-ribs-left',p('M288 320q-120-60-130 25 15 60 110 35m20-20q-120-10-120 65 40 40 100-5','none','',19,'#ddd7bc'))+g('n33-ribs-right',p('M312 320q120-60 130 25-15 60-110 35m-20-20q120-10 120 65-40 40-100-5','none','',19,'#ddd7bc'))+c(300,380,60,'#6d887d','n33-absorb-core')+bone(125,680,-30,'n33-absorb-bone-a')+bone(495,620,35,'n33-absorb-bone-b')+g('n33-absorb-fist',p('M228 585v-72q2-26 25-12 4-45 28-26 18-28 34-3 33-14 34 24l18 40-20 80-75 20Z','#ded7bc')+p('M253 501v55m28-81v69m34-72v72m34-48-1 64')))+
        `<div class="n33-absorb-word">吸收</div><div class="n33-absorb-knuckles n33-reveal" data-result="kingAbsorb"><strong>下次 ×${e(d.mult??1.25)}</strong><span>吸血準備 ${e(d.lifesteal??125)}%</span><small>尚未造成傷害或恢復生命</small></div>`,
        {mult:1.25,lifesteal:125});

    film('kingResistance','骷髏王・對死亡的抗性',[
        '王冠從高處掉向裂開的墓底，骷髏王散為骨節','一隻骨手扣住墓緣，王冠被指骨勾住，命運刻度停在真正的機率','成功時散骨沿關節逐節接回，頭骨最後抬起戴冠；失敗時指骨鬆開、王冠沉入墓底','墓碑改刻實際復活HP與下次機率，失敗保留陣亡與本次機率','成功者推開墓蓋起身；失敗者連同墓縫一起被黑暗收走'
    ],8700,[[100,1],[1500,2],[3000,5],[4600,6],[5800,3]],d=>
        svg('n33-resist-tomb',p('M0 0H600V850H0Z','#777c77')+p('M70 540 300 390 550 540 510 820H100Z','#242c2b')+g('n33-resist-crown',p('M235 190 210 90 266 130 300 65 334 130 390 90 365 190Z','#bda16a'))+g('n33-resist-grip',p('M105 525 145 425 165 429 154 482 190 450 210 455 172 520 160 585Z','#ddd7bb'))+bone(210,670,50,'n33-resist-bone-a')+bone(405,725,-25,'n33-resist-bone-b')+at(300,620,1.2,skull('n33-resist-skull'))+actor('骷髏王',300,470,1.65,'n33-resist-reborn')+g('n33-resist-slab',p('M65 540 300 390 550 540 310 690Z','#969f90')))+
        `<div class="n33-resist-odds">${e(d.chance??100)}<small>% 復活判定</small></div><div class="n33-resist-epitaph n33-reveal" data-result="kingResistance"><b>${d.success===false?'王冠沉沒 · 陣亡':'對死亡的抗性'}</b><strong>${d.success===false?'復活失敗':`以 ${e(d.hp??30)} HP 復活`}</strong><span>${d.success===false?`本次 ${e(d.chance??100)}%`:`下次 ${e(d.nextChance??90)}% · 下限40%`}</span></div>`,
        {chance:100,nextChance:90,hp:30},[['首次必定成功',{}],['90%成功',{chance:90,nextChance:80}],['40%下限成功',{chance:40,nextChance:40}],['失敗陣亡',{success:false,chance:40,nextChance:40,hp:0}]]);

    film('urWhale','UR卡・大課長',[
        '極近景黑色信用卡從金色袖口推出，鑽石墨鏡倒映讀卡槽','黑卡刷過巨大讀卡機，敵方生命上限被印成一卷長收據','收據四等分，UR一拳壓下其中一格，四分之一紙格沿衝擊飛到真正對手','撕下的票據顯示最大生命、25%基礎計算和實際傷害，盾擋或閃避另呈現','UR收回黑卡，收據往讀卡機內回捲'
    ],8200,[[100,1],[1350,2],[2800,5],[4200,6],[5500,3]],d=>
        svg('n33-whale-terminal',p('M0 0H600V850H0Z','#c1ac71')+actor('UR卡',105,310,1.55,'n33-whale-owner')+g('n33-whale-card',p('M50 135 235 100 260 225 75 260Z','#252c30')+p('M90 167 145 156v38l-55 11Z','#c6ac6c'))+g('n33-whale-reader',p('M180 285 460 235 560 415 265 480Z','#626b65')+p('M225 310 435 274','none','',17))+g('n33-whale-receipt',p('M250 400 470 350 530 685 310 735Z','#f0e3bc')+p('M267 485 485 435m-202 135 220-50m-205 135 220-50','none','',4))+g('n33-whale-quarter',p('M250 400 470 350 485 435 267 485Z','#b36552'))+target(d,445,670,1.05,'n33-whale-target')+g('n33-whale-fist',p('M80 360 250 335 275 350 280 410 230 440 80 440Z','#d4b68c')))+
        `<h2 class="n33-whale-title">大課長</h2><div class="n33-whale-bill n33-reveal" data-result="urWhale"><span>${e(d.enemyMaxHp??400)} 最大HP × ${e(d.percent??25)}%</span><small>基礎 ${e(d.baseDamage??100)}</small><strong>${e(hit(d))}</strong></div>`,
        {damage:100,enemyMaxHp:400,percent:25,baseDamage:100},[['實際100傷害',{}],['高生命目標',{enemyMaxHp:1000,baseDamage:250,damage:250}],['盾擋',{outcome:'blocked',damage:0}],['閃避',{outcome:'dodged',damage:0}]]);

    film('urImpossible','UR卡・根本抽不到',[
        'UR把黑卡插入縱深扭蛋機，只有第一個封閉出口亮起','手掌轉動曲柄，第一張真正角色沿輸送帶翻面','每張一般卡讓出口滑門再次打開，非一般卡或本輪上限才讓曲柄停住；依實際順序逐張揭示','所有真正取得的角色沿長收據排開，明示是一般卡才續抽','UR拔出黑卡，輸送帶把已取得角色送往備戰'
    ],9000,[[100,1],[1150,2],[2500,5],[3900,6],[6000,3]],d=>
        svg('n33-impossible-machine',p('M0 0H600V850H0Z','#a4aba0')+p('M90 55h420v540H90Z','#737f76')+p('M125 90h350v270H125Z','#333f3c')+g('n33-impossible-drum',[0,1,2,3,4,5].map(i=>at(300,225,1,`<g transform="rotate(${i*60})">${p('M0-40-40-115 40-115Z','#b6a16e')}</g>`)).join(''))+g('n33-impossible-crank',p('M500 400h65v80h-65','none','',17))+p('M120 395h360v140H120Z','#202c29')+p('M90 625 510 565 600 735 160 830Z','#737b72')+p('M100 650 530 590m-400 140 435-60','none','',16,'#3f4c45')+actor('UR卡',65,530,1.2,'n33-impossible-ur'))+
        `<div class="n33-impossible-sign">根本<br>抽不到</div><div class="n33-impossible-feed">${names(d).map((name,i)=>card(name,'n33-loop-card',i)).join('')}</div><style>${names(d).map((_,i)=>`.signature-urImpossible[data-draw-index="${i}"] .n33-loop-card:nth-child(${i+1}){visibility:visible;opacity:1;transform:none;transition:transform .5s,opacity .25s}`).join('')}</style><div class="n33-impossible-ledger n33-reveal" data-result="urImpossible"><b>${names(d).length} 張加入備戰區</b><span>一般卡才繼續抽</span>${d.capped?'<small>已達本次10張處理上限</small>':''}<div>${names(d).map(name=>`<em>${e(name)}</em>`).join('')}</div></div>`,
        {name:'戰士・醫生・赫特'},[['一般→一般→稀有',{}],['第一張就不是一般',{name:'魔眼'}],['十張一般達現有上限',{name:Array(10).fill('戰士').join('・'),capped:true}],['含寬圖和長名',{name:'火車・黑筆・吳慈母手中線'}]]);
    motion.scenes.urImpossible.timeline=d=>{
        const list=names(d), reveal=2400+list.length*1150;
        return {duration:reveal+2900,cues:[[100,1],[1150,2],...list.map((_,i)=>[2400+i*1150,5,{drawIndex:i}]),[reveal-300,6],[reveal,3,{drawIndex:-1}]]};
    };

    film('urPrint','UR卡・暴力印卡',[
        '印刷廠側視，UR把黑卡推入粗大的雙滾輪','滾輪咬合，四個印版掠過鏡頭，停在本次真正選中的角色','紙帶沿兩個滾輪穿行，印好的角色被切刀裁出；同一壓印衝擊將對手漫畫格壓裂','真正新牌從出紙口升起，破裂紙格留下本次實際傷害','紙帶截斷，新牌送入備戰，滾輪緩緩停轉'
    ],8500,[[100,1],[1300,2],[2800,5],[4300,6],[5650,3]],d=>
        svg('n33-print-press',p('M0 0H600V850H0Z','#b5ad92')+actor('UR卡',90,250,1.3,'n33-print-operator')+p('M145 310H520V710H145Z','#758177')+g('n33-print-wheel-a',c(280,400,100,'#c0ad73')+p('M180 400H380M280 300V500'))+g('n33-print-wheel-b',c(420,555,100,'#909c91')+p('M320 555H520M420 455V655'))+p('M0 355H270q80 0 80 90v160q0 70 85 70h165','none','n33-print-paper',42,'#f1e7c9')+g('n33-print-cutter',p('M230 130h300l-30 100H230Z','#c1c6b8'))+target(d,190,690,.85,'n33-print-target')+p('M90 530 200 590 165 645 240 710 180 770','none','n33-print-crack',15,'#c16c53'))+
        `<div class="n33-print-title">暴力印卡</div><div class="n33-print-output n33-reveal">${names(d).map(name=>card(name)).join('')}</div><div class="n33-print-impression n33-reveal" data-result="urPrint"><strong>${e(hit(d))}</strong><span>${e(d.name||'')} 加入備戰區</span></div>`,
        {name:'SSR卡',damage:100},[['印出SSR',{}],['印出SR',{name:'SR卡'}],['印出R',{name:'R卡'}],['印出N',{name:'N卡'}],['仍取得新牌，傷害抵擋',{outcome:'blocked',damage:0}],['仍取得新牌，對手閃避',{outcome:'dodged',damage:0}]]);

    film('monaStrike','莫那魯道・人頭',[
        '山林斜向跟拍，紅色織紋頭帶先掠過樹幹','鏡頭貼近握住獵刀的手，肩部轉向，刀刃與目標成一直線','莫那沿低枝跨步切入，刀光沿對角線穿越目標所在格，沒有血腥斷首','被切開的樹皮露出真實傷害；抵擋出盾、閃避留空刀痕','獵刀落回身側，林葉覆蓋刀路，之後才銜接仇恨被動'
    ],7800,[[100,1],[1200,2],[2450,5],[3900,6],[5000,3]],d=>
        svg('n33-strike-forest',p('M0 0H600V850H0Z','#98a995')+p('M35 850 120 0h55L100 850ZM475 850 430 0h65l65 850Z','#4f6555')+p('M0 200 120 250 280 130M450 210 600 130','none','',25,'#4f6555')+actor('莫那魯道',160,530,1.4,'n33-strike-runner')+g('n33-strike-hand',p('M60 410 180 370 230 410 200 450 85 470Z','#c8946a')+at(217,400,1.2,knife('n33-strike-knife')))+target(d,440,450,1.2,'n33-strike-target')+p('M90 695Q250 390 555 260','none','n33-strike-cut',29,'#eee4c5')+g('n33-strike-bark',p('M50 100 200 130 140 800 0 750Z','#776448')))+
        `<div class="n33-strike-calligraphy">人頭</div><div class="n33-strike-carving n33-reveal" data-result="monaStrike"><strong>${e(hit(d))}</strong><span>${e(d.target||'對手')}</span></div>`,
        {damage:50,target:'戰士'},[['命中',{}],['抵擋',{outcome:'blocked',damage:0}],['閃避',{outcome:'dodged',damage:0}]]);

    film('monaRun','莫那魯道・跑',[
        '低角度看山徑，鞋底壓斷一根細枝','紅頭帶向後拉直，莫那壓低身體轉入兩塊岩石之間','鏡頭沿山壁連續橫移，他跨過岩縫、借樹幹轉向，攻擊示意線穿過舊站位','足跡繞成一條避開攻擊的山路，路旁刻出下次100%閃避一次','人物退入林間，足跡縮成卡面上的閃避狀態'
    ],7600,[[100,1],[1050,2],[2350,5],[3700,6],[4850,3]],d=>
        svg('n33-run-ridge',p('M0 0H600V850H0Z','#b1b9a4')+p('M0 750 120 510 215 575 320 305 600 480V850H0Z','#849784')+p('M0 590Q120 730 245 430T600 310','none','n33-run-track',45,'#d0bea0')+g('n33-run-rocks',p('M90 600 180 455 235 600ZM325 390 395 235 465 390Z','#64776c'))+runner()+g('n33-run-footsteps',[0,1,2,3,4,5].map(i=>at(100+i*72,650-i*51,1,p('M-12-20h23l6 37h-30Z','#4a5e4e'))).join(''))+p('M-50 440 520 440','none','n33-run-missile',15,'#b37360'))+
        `<h2 class="n33-run-word">跑</h2><div class="n33-run-trail-note n33-reveal" data-result="monaRun"><strong>下次 100% 閃避</strong><span>${e(d.hits??1)} 次攻擊 · 已準備</span></div>`,
        {hits:1});

    film('v10MonaSacrifice','莫那魯道・上吊',[
        '山稜長鏡，莫那放下獵刀，三處族人營火尚未燃起','人物走向遠方樹影，鏡頭留在地上的紅頭帶與刀具','刻意黑場帶過犧牲，不呈現方法細節；鼓點後三束火從山谷依序升起','三名真正召喚的巴萬沿不同山徑走入前景，頭帶留在樹下','鏡頭向後退，山霧合攏；召喚完成後才交回死亡換人流程'
    ],9000,[[100,1],[1500,2],[3000,5],[4300,6],[6100,3]],d=>
        svg('n33-sacrifice-mountain',p('M0 0H600V850H0Z','#a6b0a0')+p('M0 390 160 220 280 370 460 180 600 330V850H0Z','#67796c')+p('M0 630 150 430 330 550 490 390 600 530V850H0Z','#445e50')+p('M435 390 460 100m-10 100-80-30m85-20 60-45','none','',22,'#384e41')+actor('莫那魯道',300,445,1.1,'n33-sacrifice-walker')+at(270,695,.65,knife('n33-sacrifice-blade'))+p('M200 700q85-35 175 0','none','n33-sacrifice-headband',17,'#b96550')+[0,1,2].map(i=>g(`n33-sacrifice-heir n33-sacrifice-heir-${i}`,actor('巴萬',130+i*170,570-i%2*80,1.1,'')+p(`M${130+i*170} ${420-i%2*80}q-50-45 0-100 50 60 0 100Z`,'#d1ad57'))).join(''))+
        `<div class="n33-sacrifice-black"></div><div class="n33-sacrifice-mist"></div><div class="n33-sacrifice-dedication n33-reveal" data-result="v10MonaSacrifice"><b>莫那魯道犧牲</b><strong>${names(d).length} 名巴萬接續</strong><span>加入自己的備戰區</span></div>`,
        {name:'巴萬・巴萬・巴萬'});

    film('monaHatred','莫那魯道・仇恨',[
        '前一刀收回後，鏡頭停在刀刃的舊缺口','莫那用磨石從刀根推向刀尖，紅頭帶的織紋拉過畫面','第二次磨刀帶出金屬碎屑，刀背原本的攻擊刻度被新刻痕延長','ATK前後數字直接刻在刀背，不額外造成傷害','磨石放下，刀刃離開鏡頭，回到正常回合'
    ],7200,[[100,1],[1100,2],[2250,5],[3450,6],[4600,3]],d=>
        svg('n33-hatred-close',p('M0 0H600V850H0Z','#a28b71')+actor('莫那魯道',300,240,1.7,'n33-hatred-face')+g('n33-hatred-blade',p('M30 520 500 330 575 350 520 410 55 605Z','#d1d4bd')+p('M20 510 60 605-20 640-60 555Z','#694e3c'))+g('n33-hatred-stone',p('M220 400 300 380 340 440 260 475Z','#6c7972')+p('M165 360 220 400 260 475 180 470Z','#c6906e'))+g('n33-hatred-shavings',p('M325 450l-15 28m50-43 10 40m30-65 34 20','none','',8,'#d7c287'))+p('M0 210q300 70 600-40','none','n33-hatred-ribbon',30,'#b46253'))+
        `<div class="n33-hatred-incision n33-reveal" data-result="monaHatred"><b>仇恨 · ATK +${e(d.gain??10)}</b><strong>${e(d.beforeAtk??30)} → ${e(d.atk??40)}</strong></div>`,
        {beforeAtk:30,atk:40,gain:10});

    film('soccerKick','足球・踢足球',[
        '鞋帶與足球接縫極近景，後腳跟離地蓄勢','鏡頭沿支撐腳轉向，踢球腳由髖部帶動整段擺腿','球先貼地旋出，再沿上揚弧線穿過遠處球網，將網紋印在真正敵人身上','網眼留下持續傷害標記，顯示本次每回合5及目前累加總值，免疫時網紋彈離','足球滾入網角，鏡頭沿網線退回，持續傷害留給真正回合結算'
    ],8200,[[100,1],[1300,2],[2750,5],[4300,6],[5500,3]],d=>
        svg('n33-soccer-pitch',p('M0 0H600V850H0Z','#98ad88')+p('M0 760 600 300M0 460 600 0','none','',8,'#ebe2bf')+g('n33-soccer-leg',p('M75 340 135 455 245 565','none','',40,'#343e3a')+p('M210 540 315 550 335 585 205 600Z','#b96e51'))+p('M10 300 85 510 30 650','none','',35,'#ebe2bf')+ball(290,620,48,'n33-soccer-ball')+g('n33-soccer-goal',p('M290 60 560 100V330L290 290Z','none','',13,'#ece4cb')+p('M290 60 260 115V350l30-60M560 100 520 155H260m50-65v265m55-250v185m55-170v185m55-165v185M260 215l300 40M260 280l300 40','none','',3,'#e2ddc6'))+target(d,430,220,.75,'n33-soccer-target')+p('M120 300 560 150v260L120 530ZM120 300l440 110M120 530l440-380','none','n33-soccer-imprint',8,'#495f4c'))+
        `<h2 class="n33-soccer-title">踢足球</h2><div class="n33-soccer-netprint n33-reveal" data-result="soccerKick"><strong>${d.immune?'對手免疫':`每回合 −${e(d.damage??5)}`}</strong><b>${d.immune?'未留下持續傷害':`目前合計 −${e(d.totalDot??5)}／回合`}</b><span>${d.immune?'':'直到死亡，可累加；備戰仍結算'}</span></div>`,
        {damage:5,totalDot:5,target:'戰士'},[['首次印記',{}],['已累加三次',{totalDot:15}],['對手免疫',{immune:true,totalDot:0}],['寬型角色',{target:'火車'}]]);

    film('v10Curry','庫裡面・三分球',[
        '手指壓住籃球縫線，畫面只留球、牙套與視線','鏡頭退至側面，庫裡屈膝起跳，手肘伸展後手腕壓下','球沿高拋物線飛越畫格，鏡頭切到籃框下仰視；命中穿網、失敗彈框','球網落成三角形計分紙，呈現實際命中率、傷害和成功觸發的護盾，抵擋與閃避依真正結果','籃球落地彈出，庫裡收手退到三分線外'
    ],8600,[[100,1],[1400,2],[3000,5],[4600,6],[5850,3]],d=>
        svg('n33-curry-court',p('M0 0H600V850H0Z','#b5ab8b')+p('M0 770Q150 290 600 630','none','',8,'#eee6cc')+shooter()+g('n33-curry-arms',p('M100 550 85 460 185 400M190 550 210 460 185 400','none','',23,'#b78566')+p('M185 400 224 419','none','n33-curry-wrist',15,'#b78566'))+g('n33-curry-backboard',p('M365 85H575V270H365Z','#d8d6c1')+p('M420 165h100v70H420Z'))+p('M380 275A85 25 0 0 1 550 275','none','n33-curry-rear-rim',12,'#b55e47')+basketball(185,400,45,'n33-curry-ball')+g('n33-curry-hoop-front',p('M380 275 420 410H510L550 275M400 285l110 125M530 285 420 410M380 310h165m-145 50h130','none','n33-curry-net',5,'#eee4ca')+p('M380 275A85 25 0 0 0 550 275','none','n33-curry-front-rim',12,'#b55e47'))+target(d,460,620,.9,'n33-curry-target')+p('M185 400Q220-40 465 240','none','n33-curry-arc',4,'#ece2c3'))+
        `<h2 class="n33-curry-heading">三分球</h2><div class="n33-curry-score n33-reveal" data-result="v10Curry"><small>${e(d.chance??70)}% · ${d.success===false?'彈框而出':'投球成功'}</small><strong>${e(hit(d))}</strong><b>護盾 +${e(d.shieldGain??0)}</b><span>目前護盾 ${e(d.shield??0)}</span></div>`,
        {success:true,chance:70,damage:45,shieldGain:25,shield:25},[['命中且獲盾',{}],['投失',{success:false,damage:0,shieldGain:0,shield:0}],['投球成功但傷害被擋',{outcome:'blocked',damage:0}],['投球成功但對手閃避',{outcome:'dodged',damage:0}],['強化命中率與已有護盾',{chance:78,shield:100}]]);

    film('baoFalseWin','包牌俠・詐胡',[
        '俯視綠絨牌桌，包牌俠猛拍一排尚未湊齊的牌','袖口露出多塞的一張牌，鏡頭切到對手準備回應的臉','一聲胡牌宣告把牌推過桌面，裁判印章突然落下，對手被三圈裁決線纏住','桌角計數籌碼增加一枚，裁決章留下真正暈眩回合與包牌次數；免疫則未暈眩','多餘牌縮回袖口，章印退為卡面狀態'
    ],7800,[[100,1],[1100,2],[2500,5],[3900,6],[5050,3]],d=>
        svg('n33-bao-table',p('M0 0H600V850H0Z','#8caa98')+p('M0 150 600 20M0 730 600 600','none','',30,'#a1855f')+actor('包牌俠',115,510,1.4,'n33-false-bao')+target(d,440,280,1,'n33-false-target')+[0,1,2,3].map(i=>tile(['一','二','三','九'][i],170+i*95,620,'n33-false-tile')).join('')+tile('發',85,460,'n33-false-sleeve')+g('n33-false-stamp',p('M340 60h125v50H340Zm20 50h85v100h-85Zm-45 100h175v55H315Z','#9b755b'))+g('n33-false-rings',[0,1,2].map(i=>`<ellipse cx="440" cy="${225-i*38}" rx="75" ry="20" fill="none" stroke="#c0a563" stroke-width="9"/>`).join('')))+
        `<h2 class="n33-false-shout">胡！</h2><div class="n33-false-ruling n33-reveal" data-result="baoFalseWin"><b>${d.immune?'對手免疫暈眩':`暈眩 ${e(d.turns??3)} 回合`}</b><strong>包牌 ${e(d.bao??1)}／6</strong><span>詐胡 · 次數 +1</span></div>`,
        {turns:3,bao:1,target:'戰士'},[['暈眩成功',{}],['對手免疫',{immune:true}],['第六次即將觸發被動',{bao:6}]]);

    film('baoSelfDraw','包牌俠・自摸噴飛',[
        '側面沿牌桌滑行，包牌俠的手指從牌山頂端抽出一張','牌在兩指間轉向，肩膀後仰蓄勢準備拍桌','成功時拍下的牌把整張桌布掀起，衝擊沿桌面把真正對手向後推；失敗時牌從指間滑落桌底','翻起的桌布背面印出傷害與包牌次數，失敗明示本次未增加','桌布落回桌面，滾動的籌碼停住，回到回合'
    ],8100,[[100,1],[1250,2],[2700,5],[4100,6],[5350,3]],d=>
        svg('n33-selfdraw-room',p('M0 0H600V850H0Z','#b6b49a')+p('M0 560 600 360V850H0Z','#6e8f7a')+actor('包牌俠',130,430,1.4,'n33-selfdraw-bao')+g('n33-selfdraw-wall',[0,1,2,3].map(i=>tile('白',290+i*77,470-i*26)).join(''))+tile('中',230,350,'n33-selfdraw-tile')+g('n33-selfdraw-cloth',p('M0 560Q260 400 600 360V450Q300 550 0 650Z','#8dac93'))+target(d,465,350,1.1,'n33-selfdraw-target')+p('M250 500 320 410 300 545 390 450 355 590','none','n33-selfdraw-shock',20,'#ece0b9'))+
        `<div class="n33-selfdraw-call">自摸噴飛</div><div class="n33-selfdraw-print n33-reveal" data-result="baoSelfDraw"><strong>${e(hit(d))}</strong><b>包牌 ${e(d.bao??1)}／6</b><span>${e(d.chance??80)}% · 本次${d.success===false?'未增加包牌次數':'包牌次數 +1'}</span></div>`,
        {success:true,chance:80,damage:70,bao:1,target:'戰士'},[['成功',{}],['失敗，不增加次數',{success:false,damage:0,bao:0}],['盾擋但判定成功',{outcome:'blocked',damage:0}],['閃避但判定成功',{outcome:'dodged',damage:0}]]);

    film('baoWrongHand','包牌俠・相公',[
        '牌桌俯視，包牌俠攤開兩排共15張麻將，應有16張的最後一格空著','手指逐張數到15，確認少一張而相公，他張開袖口尋找','袖內真正抽到的角色卡滑出，穿過牌山暗格補進空手','新角色完整立在手掌旁，帳單標出包牌次數和一張加入備戰','角色牌送往備戰，空袖翻回，手指把背牌收成一疊'
    ],7900,[[100,1],[1200,2],[2600,5],[4000,6],[5150,3]],d=>
        svg('n33-wronghand-overhead',p('M0 0H600V850H0Z','#8fa595')+g('n33-wronghand-fan',Array.from({length:15},(_,i)=>g('n33-wronghand-tile',at(48+(i%8)*72,270+Math.floor(i/8)*108,.8,p('M-30-45h60v90h-60Z','#e8dec1')+p('M-20-30h40v60h-40Z','#768d78')))).join('')+p('M528 342h48v72h-48Z','none','n33-wronghand-missing',5,'#d3bf87'))+g('n33-wronghand-sleeve',p('M0 530 250 450 300 600 0 740Z','#686966')+p('M225 470 270 605','none','',30,'#303b35'))+g('n33-wronghand-fingers',p('M205 540 280 530l50-55q20-15 23 6l-20 36 55-30q20 0 10 18l-50 40-50 50-70-5Z','#d5b18c')))+
        `<div class="n33-wronghand-title">相公<small>15 張／應有 16 張 · 少 1 張</small></div><div class="n33-wronghand-found n33-reveal">${names(d).map(name=>card(name)).join('')}</div><div class="n33-wronghand-tally n33-reveal" data-result="baoWrongHand"><b>抽 ${names(d).length} 張 · 加入備戰</b><span>包牌 ${e(d.bao??1)}／6 · 次數 +1</span></div>`,
        {name:'火車',bao:1},[['寬型角色',{}],['長名字',{name:'吳慈母手中線'}],['第六次',{bao:6}]]);

    film('baoLimit','包牌俠・包啊',[
        '鏡頭潛入麻將桌下，包牌俠的手繞過桌腳；第六次時改看搖晃的六層籌碼塔','偷牌時細線勾住敵方真正備戰牌，空備戰時鉤子空返；達六次則最下層籌碼裂開','偷牌沿桌底滑回自己手中；達上限則整塔倒向包牌俠，畫格斷裂','帳本揭示真正偷到的牌與當前次數，或明示六次極限自殺；不重新抽取','偷到的角色送入自己的備戰，或倒塌桌布覆住退場處，才銜接死亡流程'
    ],8300,[[100,1],[1250,2],[2700,5],[4250,6],[5450,3]],d=>
        svg('n33-limit-underdesk',p('M0 0H600V850H0Z','#6c7b70')+p('M0 190 600 90v70L0 260ZM65 250v600m460-680v680','none','',30,'#816b51')+actor('包牌俠',130,620,1.35,'n33-limit-thief')+g('n33-limit-hook',p('M100 620Q100 470 390 460T520 295q-30-40-45-5','none','',10,'#d3c4a2'))+g('n33-limit-tower',[0,1,2,3,4,5].map(i=>at(370,690-i*68,1,p('M-58-25h116v50H-58Z',i===5?'#ba6955':'#d6c390')+t(0,9,i+1))).join(''))+p('M300 150 370 400 355 490 400 680','none','n33-limit-fracture',18,'#eee0b9'))+
        `<div class="n33-limit-acquired ${d.fatal?'':'n33-reveal'}">${names(d).map(name=>card(name)).join('')}</div><div class="n33-limit-account n33-reveal" data-result="baoLimit"><strong>${d.fatal?'包到極限！':d.empty?'無牌可偷':'包啊 · 偷牌成功'}</strong><b>包牌 ${e(d.bao??0)}／${e(d.limit??6)}</b><span>${d.fatal?'自殺 · 進入死亡處理':d.empty?'對手備戰區為空':`${e(d.name||'')} 移入自己的備戰區`}</span></div>`,
        {name:'赫特',bao:2,limit:6,stolen:true},[['偷走真正角色',{}],['空備戰',{name:'',empty:true}],['六次自殺',{name:'',bao:6,fatal:true}],['偷寬圖角色',{name:'火車'}],['偷長名角色',{name:'吳慈母手中線'}]]);

    const skillKinds={
        '不死者/侵蝕':'v10Erosion','骷髏王/詛咒':'kingCurse','骷髏王/吸收':'kingAbsorb',
        'UR卡/大課長':'urWhale','莫那魯道/人頭':'monaStrike','莫那魯道/跑':'monaRun',
        '足球/踢足球':'soccerKick','庫裡面/三分球':'v10Curry',
        '包牌俠/詐胡':'baoFalseWin','包牌俠/自摸噴飛':'baoSelfDraw'
    };
    const revealKinds={'骷髏王/王之權能':'kingCommand','UR卡/根本抽不到':'urImpossible','UR卡/暴力印卡':'urPrint','莫那魯道/上吊':'v10MonaSacrifice','包牌俠/相公':'baoWrongHand'};
    Object.assign(root.SignatureMotionV21.skillKinds,skillKinds);
    const previousCombat=motion.combat.bind(motion), previousReveal=motion.cardRevealKind.bind(motion);
    motion.combat=args=>skillKinds[`${args.attacker?.name}/${args.skill?.name}`]||revealKinds[`${args.attacker?.name}/${args.skill?.name}`]?Promise.resolve():previousCombat(args);
    motion.cardRevealKind=(a,s)=>revealKinds[`${a?.name}/${s?.name}`]||previousReveal(a,s);
    root.SignatureMotionV33={registry,skillKinds,revealKinds,kinds:registry.map(item=>item.kind)};
})(window);
