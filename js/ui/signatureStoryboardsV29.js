/* Twenty directed shorts. Artwork never chooses cards, rolls dice or mutates battle state. */
(function (root) {
    const m=root.SignatureMotion;if(!m||!root.SignatureMotionV21)return;
    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const p=(d,f='none',cl='',w=5,s='#171717')=>`<path class="${cl}" d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
    const c=(x,y,r,f,cl='')=>`<circle class="${cl}" cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
    const g=(cl,a)=>`<g class="${cl}">${a}</g>`;
    const at=(x,y,s,a)=>`<g transform="translate(${x} ${y}) scale(${s})">${a}</g>`;
    const t=(x,y,v,cl='')=>`<text class="${cl}" x="${x}" y="${y}" text-anchor="middle">${esc(v)}</text>`;
    const actor=(name,x,y,s,cl='')=>g(cl+(name==='艾倫'?' r29-allen-art':''),root.CharacterArt?.figure?.(name,{x,y,scale:s})||'');
    const limb=d=>p(d,'none','',19)+p(d,'none','',13,'#ddd4e9');
    const art=a=>`<svg class="r29-art" viewBox="0 0 600 850" xmlns="http://www.w3.org/2000/svg" stroke="#171717" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${a}</svg>`;
    const names=d=>String(d.name||'').split('・').filter(Boolean);
    const cards=(d,cl)=>`<div class="${cl} r29-cards" data-count="${names(d).length}" style="--card-count:${names(d).length}">${names(d).map((name,i)=>`<div class="r29-card" style="--i:${i}">${root.CharacterArt?.markup?.({name})||''}<b>${esc(name)}</b></div>`).join('')}</div>`;
    const damage=d=>d.outcome==='dodged'?'對手閃避':d.outcome==='blocked'?'傷害被抵擋':`造成 ${d.damage??0} 傷害`;
    const outcome=d=>`data-outcome="${['blocked','dodged'].includes(d.outcome)?d.outcome:'hit'}"`;
    const target=(d,x=450,y=470,s=.7)=>actor(d.target||'戰士',x,y,s,'r29-victim')+g('r29-block',at(x,y,s,p('M-70-100H70V30L0 85-70 30Z','#9eb8ac')+p('M0-80V58')));
    const registry=[];
    function film(kind,title,beats,duration,cues,markup,data={}) {
        const description=beats.map((b,i)=>['入場：','蓄勢：','主動作：','揭示：','退場：'][i]+b).join('。')+'。';
        registry.push({kind,title,description,data,group:'character'});
        m.scenes[kind]={character:true,duration,cues,markup:(d={})=>`<section class="r29-film r29-${kind}" data-film="${kind}" ${outcome(d)} data-fatal="${!!d.fatal}" data-success="${d.success!==false}"><div class="r29-canvas">${markup(d)}</div></section>`};
    }
    const standard=[[120,1],[1250,2],[2600,5],[3900,6],[4700,3]];
    const moon=(x,y,r=75)=>c(x,y,r,'#dfdac2')+c(x+25,y-19,r*.84,'#333442');
    const castle=p('M0 570V320l50-42 50 42v250m-100-170h100M500 570V260l50-46 50 46v310M100 570V475h400v95Z','#515260')+p('M30 350h40v64H30Zm500-50h40v64h-40Z','#dbcca2');
    const bat=(x,y,s=1)=>at(x,y,s,p('M0 4q-34-49-76-20l25 14-20 24 44-4L0 39l27-21 44 4-20-24 25-14Q34-45 0 4Z','#292b37'));
    const gear=(x,y,r,cl)=>g(cl,at(x,y,r/60,c(0,0,60,'#ba9e65')+c(0,0,22,'#e6d5ae')+p('M-60 0H60M0-60V60M-44-44 44 44M-44 44 44-44','none','',8)));
    const hand=(x,y,cl)=>g(cl,at(x,y,1,p('M-95 0-28 1-7-24q17-13 24 3L7 1l47-7q21 5 9 19L19 37-31 33-64 26-95 27Z','#ddc4a2')));
    const quill=(x,y,cl)=>g(cl,at(x,y,1,p('M0 0q-10-95 57-122Q75-35 0 0Z','#e4d7b5')+p('M-12 24 45-97','none','',5)));
    const paper=p('M50 130H550V700H50Z','#e5d5ac');
    const phage=()=>at(300,380,1.25,
        g('r29-phage-head',p('M0-117 45-91V-39L0-13-45-39V-91Z','#a0b9b3')+p('M0-117V-64L45-91M0-64-45-91M0-64V-13','none','',3))+
        g('r29-phage-sheath',p('M-14-14h28v83h-28Z','#b8c9b8','',4)+Array.from({length:6},(_,i)=>p(`M-14 ${-5+i*12}l28-8`,'none','',3)).join(''))+
        p('M-24 68h48v13h-48Z','#819b91','',4)+
        ['M-20 80-76 99-91 133M20 80 76 99 91 133','M-10 80-41 114-46 141M10 80 41 114 46 141','M-4 81-12 122-20 135M4 81 12 122 20 135'].map((d,i)=>`<g class="r29-tail-pair" style="--i:${i}">${p(d,'none','',4)}</g>`).join(''));

    function gambleSequence(d) {
        let pending=d.initialCount??3;
        const list=names(d);
        return list.map((name,i)=>{
            const extra=Array.isArray(d.relays)?d.relays[i]===true:i<Math.max(0,list.length-(d.initialCount??3));
            pending=Math.max(0,pending-1)+(extra?1:0);
            const last=i===list.length-1;
            const verdict=extra?'再抽一張！':pending>0?'本張未加抽':'收手！';
            const next=last?(pending>0?'牌池已無可抽角色 · 本次結束':'本次抽牌結束'):`還有 ${pending} 張待抽`;
            return `<div class="r29-gamble-step" data-step="${i}">
                <div class="r29-gamble-single"><small>第 ${i+1} 張</small>${root.CharacterArt?.markup?.({name})||''}<strong>${esc(name)}</strong></div>
                ${i>=(d.freeLimit??7)?`<div class="r29-gamble-cost">本張代價 −${esc(d.damagePerExtra??30)} HP</div>`:''}
                <div class="r29-gamble-oracle"><div class="r29-gamble-suspense"><strong>${esc(d.chance??40)}%</strong><span>還能再抽？</span><i></i><i></i><i></i></div>
                <div class="r29-gamble-fate" data-extra="${extra}"><strong>${verdict}</strong><b>${next}</b></div></div>
            </div>`;
        }).join('')+`<style>${list.map((_,i)=>`.signature-timeGamble[data-draw-index="${i}"]:not([data-draw-state="summary"]) .r29-gamble-step[data-step="${i}"]{opacity:1;visibility:visible}.signature-timeGamble[data-draw-index="${i}"][data-draw-state="card"] .r29-gamble-step[data-step="${i}"] .r29-gamble-single{animation:r29-single-flip .65s both}`).join('')}</style>`;
    }
    film('timeGamble','抽卡時間・賭博',[
        '沙漏發牌員推開綠絨牌桌，只交代起始三張，不提前揭露總張數','每張角色牌先從手中滑出翻面，角色與姓名完整停留，再讓40%判定的問號跳動','本張的實際判定逐次揭示；成功追加一張，未追加仍保留原本待抽張數，接著才發下一張，最後一張才宣告收手','全部逐張演完才攤開真正取得的牌與代價帳單；第八張起也會逐張提示30HP代價','發牌員收攏桌布，全部牌送入備戰區'
    ],10400,[[100,1],[1000,2],[1500,5],[2500,6],[7500,3]],d=>
        art(p('M0 300 600 260V850H0Z','#637e6e')+p('M0 650 600 610','none','r29-gamble-table-edge',9,'#d3bb80')+actor('抽卡時間',300,230,.75,'r29-dealer')+hand(80,410,'r29-gamble-hand'))+
        `<h2 class="r29-gamble-title">賭博<small>沙漏還沒停。</small></h2><div class="r29-gamble-rule">起始 ${esc(d.initialCount??3)} 張 · 每張 ${esc(d.chance??40)}% 再加抽</div>${gambleSequence(d)}${cards(d,'r29-gamble-loot r29-reveal')}<div class="r29-gamble-bill r29-reveal" data-result="timeGamble"><b>${names(d).length} 張入手</b><span>超過 ${esc(d.freeLimit??7)} 張，每張扣 ${esc(d.damagePerExtra??30)} HP</span><strong>自身 −${esc(d.selfDamage??0)} HP</strong><small>剩餘 HP ${esc(d.hp??230)}</small></div>`,{name:'戰士・魔眼・火車',selfDamage:0,hp:230,relays:[false,false,false],initialCount:3,chance:40});
    m.scenes.timeGamble.timeline=d=>{
        const cues=[[100,1],[1000,2]];
        for(let i=0;i<names(d).length;i++) {
            cues.push([1500+i*2000,5,{drawIndex:i,drawState:'card'}]);
            cues.push([2500+i*2000,6,{drawIndex:i,drawState:'judgement'}]);
        }
        const reveal=1500+names(d).length*2000;
        cues.push([reveal,3,{drawState:'summary'}]);
        return {duration:reveal+2900,cues};
    };

    film('phageHealth','噬菌體・有益身體健康',[
        '鏡頭穿過圓形顯微鏡，六角頭噬菌體降向細胞表面','六根關節尾絲逐對著地，螺紋尾鞘縮短鎖定底板','防護網沿細胞表面一格格長出；外來碎粒撞上膜面後彈走','護盾數字嵌在微觀膜層，顯示原值與實際增加量，不可疊加','鏡頭退離目鏡，噬菌體留在完整防護層內'
    ],7300,standard,d=>art(c(300,400,280,'#b7c9b7')+p('M0 590Q150 490 300 590T600 590V850H0Z','#8eaaa0')+g('r29-phage',phage())+g('r29-cell-mesh',[-2,-1,0,1,2].map(i=>p(`M${300+i*85} 500l-45 80 45 80 45-80Z`,'#bed7c8','',4)).join(''))+g('r29-micro-debris',p('M30 310l30 24-29 23ZM510 332l35-20 10 33Z M101 429l-30-8 12-27Z','#bc7669')))+
        `<div class="r29-micro-lens"></div><h2 class="r29-phage-title">有益<br>身體健康</h2><div class="r29-phage-shield r29-reveal" data-result="phageHealth"><small>防護層完成</small><strong>${esc(d.shield??300)}</strong><b>護盾 ${esc(d.beforeShield??0)} → ${esc(d.shield??300)}</b><span>實際 +${esc(d.gain??300)} · 不可疊加</span></div>`,{beforeShield:0,shield:300,gain:300});

    film('antibioticErase','抗生素・滅了你',[
        '鋁箔藥板極近景，一顆雙色膠囊從背面被推出','膠囊在空中側轉，上下外殼沿接縫分離','顆粒化為橫向清洗浪，先掃掉敵人身旁的狀態標籤，再推向敵人','被清除的標籤落成紙屑，空白處留下真實清除數與傷害','膠囊兩半重新合攏，清洗浪撤出畫格'
    ],7400,standard,d=>art(g('r29-blister',p('M80 90H520V730H80Z','#bac1b7')+[0,1,2].map(i=>`<ellipse cx="300" cy="${210+i*210}" rx="92" ry="65" fill="#e0e0cb"/>`).join(''))+g('r29-pill-top',p('M230 410V270a70 70 0 0 1 140 0v140Z','#b96759'))+g('r29-pill-bottom',p('M230 410h140v130a70 70 0 0 1-140 0Z','#f4ecd3'))+g('r29-pill-grains',[0,1,2,3,4,5].map(i=>c(250+i*21,400+i%2*29,8,'#ad8b69')).join(''))+g('r29-status-tags',[0,1,2].map(i=>at(130+i*165,200+i*20,1,p('M-61-25h122v50H-61Z','#cfb3b9')+t(0,8,['效果','增益','減益'][i],'r29-small'))).join(''))+g('r29-wash',p('M-200 310q120-150 200 0t200 0v260q-120 130-200 0t-200 0Z','#9bb9af'))+g('r29-antibiotic-target',target(d,420,580,.85)))+
        `<h2 class="r29-pill-title">滅了你</h2><div class="r29-pill-report r29-reveal" data-result="antibioticErase"><b>清除 ${esc(d.cleared??0)} 個狀態</b><strong>${esc(damage(d))}</strong><span>${d.immune?'對手免疫負面效果，狀態保留':'清場完成'}</span></div>`,{cleared:3,damage:30});

    film('cigaretteHarm','菸・不益身體健康',[
        '菸灰缸的低角度近景，短灰燼折斷落下','鏡頭跟著一縷煙線向上爬，煙線彎成肺葉狀的負空間','兩股煙從左右包住敵人，生命尺的20%區段被煙墨染黑後剝落','煙霧缺口露出真實傷害與本次計算基準，抵擋或閃避有不同結果','灰燼落定，煙線被抽出，畫面回到空菸灰缸'
    ],7600,[[120,1],[1400,2],[2700,5],[4100,6],[5000,3]],d=>art(p('M0 640H600V850H0Z','#9fa69a')+`<ellipse cx="300" cy="660" rx="160" ry="30" fill="#74827b"/>`+g('r29-cigarette',at(200,620,1,p('M-20-190h40V45h-40Z','#f5efd9')+p('M-20-10h40v55h-40Z','#b69770')+p('M-20-190h40v25h-40Z','#908d80')))+p('M200 460q-140-130 10-185t-10-165M200 430Q450 360 390 185t50-90','none','r29-smoke-trace',27,'#7f8c81')+g('r29-lung-smoke',p('M283 225q-45-65-102 28l-43 135q12 75 110 31l35-57Z M317 225q45-65 102 28l43 135q-12 75-110 31l-35-57Z','#87968a'))+g('r29-smoke-target',target(d,300,480,.8))+g('r29-smoke-scale',p('M90 560h420v35H90Z','#e5d2ae')+p('M426 560h84v35h-84Z','#bd7468','r29-life-chip')))+
        `<h2 class="r29-cigarette-title">不益<br>身體健康</h2><div class="r29-smoke-wound r29-reveal" data-result="cigaretteHarm"><strong>${esc(damage(d))}</strong><span>最大生命 ${esc(d.enemyMaxHp??300)} × ${esc(d.percent??20)}%</span><small>本次基礎 ${esc(d.baseDamage??60)}</small></div>`,{damage:60,enemyMaxHp:300,percent:20,baseDamage:60});

    film('cheaterHack','作弊者・駭入後台',[
        '作弊者從斜裂螢幕探出，線纜伸向敵方備戰牌背','控制器一拉，牌背被線頭逐張勾住','舊牌沿透視槽送入畫面深處，空槽迴轉後送出真正重抽的新牌','敵方新備戰牌在分裂螢幕逐張展開，顯示重抽前後張數；空備戰顯示零','插頭彈出，牌槽回到對手一側，破螢幕闔上'
    ],8000,[[120,1],[1300,2],[2700,5],[4200,6],[5300,3]],d=>art(p('M20 110h560v530H20Z','#414a52')+p('M40 135h520v440H40Z','#8da69e')+actor('作弊者',115,650,.95,'r29-hacker')+g('r29-hack-cables',p('M130 650Q330 700 300 390T500 270','none','',15,'#867891'))+g('r29-old-roster',[0,1,2,3].map(i=>at(100+i*130,310,1,p('M-43-66h86V66h-86Z','#b5bcae')+p('M-25-44 25 44m0-88-50 88'))).join(''))+p('M0 430 600 330M300 110l-40 150 70 40-53 120','none','r29-screen-crack',9))+
        `<div class="r29-hack-heading">駭入<br><b>後台</b></div>${cards(d,'r29-hack-roster r29-reveal')}<div class="r29-hack-count r29-reveal" data-result="cheaterHack"><b>對手備戰 ${esc(d.beforeCount??names(d).length)} → ${names(d).length} 張</b><small>${names(d).length?'重新發牌完成':'沒有備戰牌可重抽'}</small></div>`,{name:'魔眼・火車・戰士',beforeCount:3});

    film('cheaterCombo','作弊者・上上下下左左右右baba',[
        '控制器佔據下方前景，作弊者螢幕面罩倒映按鍵','左右拇指按出十二次指令，方向箭頭依序從控制器飛向上方軌道','最後A鍵壓下，控制器的電纜繃直，作弊者沿線躍出螢幕飛踢敵人格','敵人格斜裂，真實傷害寫在裂口，完整指令留在側邊','作弊者沿電纜彈回螢幕，箭頭逐個熄滅'
    ],8000,[[100,1],[1000,2],[3000,5],[4400,6],[5400,3]],d=>art(g('r29-controller',p('M110 600H490l56 130-65 50-91-68H210l-91 68-65-50Z','#839c94')+p('M150 646v67m-33-33h66','none','',17)+c(420,656,18,'#ba7568')+c(468,707,18,'#d6bb73'))+g('r29-thumbs',limb('M0 775 120 731 157 671')+limb('M600 775 503 730 470 708'))+g('r29-command-rail',['↑','↑','↓','↓','←','←','→','→','B','A','B','A'].map((v,i)=>`<g class="r29-command r29-command-${i}" style="--i:${i}">${t(70+i%4*153,130+Math.floor(i/4)*110,v)}</g>`).join(''))+actor('作弊者',210,505,1.1,'r29-combo-kicker')+g('r29-combo-enemy',target(d,455,490,.8))+p('M410 310l-50 95 71 40-50 94','none','r29-combo-cut',15,'#c47b67'))+
        `<div class="r29-combo-result r29-reveal" data-result="cheaterCombo"><small>指令輸入完成</small><strong>${esc(damage(d))}</strong></div>`,{damage:200});

    film('cheaterDraw','作弊者・作弊',[
        '牌桌正面只留一張封住的牌，作弊者雙手攤開','鏡頭切到袖口，另一隻手從畫格邊緣拉開紙面暗縫','作弊者把真正抽到的牌從袖底抽出，藏回的空白牌沿桌底滑走','新角色立在手指之間，姓名沿袖口縫線揭示','袖口闔起，牌從桌邊送往備戰區'
    ],7400,standard,d=>art(p('M0 570H600V850H0Z','#a295aa')+actor('作弊者',300,350,1.2,'r29-cheat-dealer')+g('r29-secret-sleeve',p('M0 400 210 430 250 600 0 580Z','#776b83')+p('M190 465 224 577','none','',18))+hand(250,510,'r29-secret-hand')+g('r29-fake-card',p('M275 570h80v110h-80Z','#e0d7c3'))+p('M20 720H580','none','r29-table-gap',12))+
        `<h2 class="r29-cheat-word">作弊</h2>${cards(d,'r29-sleeve-prize r29-reveal')}<div class="r29-sleeve-name r29-reveal" data-result="cheaterDraw"><b>一張，收下。</b><span>加入備戰區</span></div>`,{name:'火車'});

    film('cheaterService','作弊者・外掛的售後服務',[
        '作弊者坐在訊號線巢中央，破裂面罩顯示本回合死亡機率','外掛維修手抓住鬆動插頭，錯誤進度沿電纜攀升','存活時插頭被壓回；死亡時插頭彈飛，身體逐行斷訊崩解','維修工單列出本次存活或突然死亡、下回合機率及既有被動規則','存活者收回控制器，死亡者留下無訊號的空兜帽'
    ],7800,[[100,1],[1400,2],[2800,5],[4200,6],[5200,3]],d=>art(p('M0 490h600v360H0Z','#515560')+g('r29-service-body',actor('作弊者',300,440,1.55))+p('M0 660q110-100 220 0t220 0 160-50M300 500q180 100 210-140','none','r29-service-cable',13,'#9b8ba5')+g('r29-service-plug',p('M435 285h100v75H435Z','#a5b9ad')+p('M535 301h35m-35 41h35','none','',10))+hand(415,260,'r29-repair-hand')+g('r29-crash-bars',[0,1,2,3,4,5].map(i=>p(`M80 ${200+i*58}h440v25H80Z`,'#c3b5c3')).join('')))+
        `<div class="r29-service-meter">死亡判定 <strong>${esc(d.chance??10)}%</strong></div><div class="r29-service-ticket r29-reveal" data-result="cheaterService"><small>外掛的售後服務</small><strong>${d.fatal?'外掛崩潰 · 突然死亡':'連線修復 · 存活'}</strong><b>${d.fatal?'HP 0':`下回合 ${esc(d.nextChance??16)}%`}</b><span>無視負面效果 · 普攻傷害 30</span></div>`,{chance:10,nextChance:16,fatal:false});

    film('leannaServant','莉安娜・主僕',[
        '尖塔窗下，莉安娜伸出手，地面出現一條紅色契約線','鏡頭低移到長裙邊，契約線跨過門檻，門後紅眼睜開','哥德門扇向兩側推開，四足巨狼艾倫踏過紅線，低頭停在主人身旁','主僕並肩，艾倫真實召喚結果沿契約簽名揭示','莉安娜收手，艾倫轉向備戰側，門扇帶走月色'
    ],8000,[[120,1],[1400,2],[2800,5],[4300,6],[5400,3]],d=>art(castle+moon(430,160)+g('r29-vampire-door',p('M300 570V220Q420 50 540 220v350Z','#252c36')+p('M420 151V570','none','',9,'#aaa2b7'))+actor('莉安娜',160,460,1.5,'r29-mistress')+limb('M193 430 245 450 285 428')+p('M285 428Q405 480 441 596L79 690','none','r29-contract-line',7,'#bb6c6b')+actor('艾倫',410,565,.85,'r29-servant-wolf'))+
        `<h2 class="r29-contract-title">主僕</h2><div class="r29-contract-sign r29-reveal" data-result="leannaServant"><strong>${esc(d.name||'艾倫')}</strong><span>應召而來 · 加入備戰區</span></div>`,{name:'艾倫'});

    film('leannaCharge','莉安娜・蓄力',[
        '莉安娜立在樓梯盡頭，黑髮和裙邊向上揚起','側臉與手部切成兩道斜格，掌心指尖逐一收攏','蝙蝠從塔窗飛出沿弧線壓入掌心；蓄勢紅線盤成收住的拳勢','尚未釋放的力量停在手上，下次攻擊倍率寫在月面','她把掌心貼回胸前，蝙蝠收成一道影子，保留待攻姿勢'
    ],7600,standard,d=>art(c(300,240,150,'#dfdac2')+p('M0 850 300 530 600 850M0 760h600M65 690h470M130 620h340','#575264')+actor('莉安娜',300,620,1.6,'r29-charge-mistress')+g('r29-charge-bats',bat(100,280,.6)+bat(510,350,.6)+bat(90,510,.55))+g('r29-charge-hand',limb('M310 586 400 550 430 470')+p('M416 472l-6-34 19-8 24 27-6 30Z','#ddd4e9'))+p('M100 280Q400 100 430 470Q500 670 260 620','none','r29-charge-spiral',10,'#bc757e'))+
        `<h2 class="r29-charge-title">蓄力</h2><div class="r29-charge-moon r29-reveal" data-result="leannaCharge"><strong>×${esc(d.multiplier??2)}</strong><span>下次攻擊 · 蓄勢待發</span></div>`,{multiplier:2});

    film('leannaDrain','莉安娜・吸血',[
        '紅色酒盞落在塔窗前，莉安娜的尖牙近景映在杯面','她伸手托起杯腳，生命細線沿杯柄回到掌心','酒盞傾向唇邊，紅色液面下降；胸前玫瑰狀生命紋逐瓣舒展','杯面倒影顯示實際回復與剩餘生命，滿血顯示0','她把空杯放回窗臺，花瓣退為領口紅線'
    ],7600,standard,d=>art(castle+actor('莉安娜',210,480,1.75,'r29-drain-mistress')+g('r29-goblet',p('M325 295h140q0 110-70 115-70-5-70-115Z','#e2d9d0')+p('M335 325h120q-7 70-60 73-53-3-60-73Z','#b56a75','r29-wine')+p('M395 410v100m-40 0h80','none','',9))+limb('M264 450 330 479 395 452')+p('M395 452Q385 570 208 440','none','r29-drain-thread',9,'#c08083')+g('r29-blood-rose',[0,1,2,3,4,5].map(i=>`<g transform="translate(210 440) rotate(${i*60})">${p('M0 0q-55-80 0-90 55 10 0 90Z','#ba727c')}</g>`).join('')))+
        `<h2 class="r29-drain-title">吸血</h2><div class="r29-wine-reflection r29-reveal" data-result="leannaDrain"><strong>+${esc(d.heal??140)} HP</strong><b>${esc(d.hp??350)} / ${esc(d.maxHp??350)}</b><small>最大生命的 40% · 以實際回復為準</small></div>`,{heal:140,hp:350,maxHp:350});

    film('leannaNight','莉安娜・夜',[
        '塔內燭火一盞盞熄滅，鏡頭沿窗格上移','莉安娜拉開窗簾，月光在黑髮邊緣畫出銀線','她轉身跨過月光，影子延長成翼形；兩道攻擊刻線在身後立起','新攻擊力沿垂直月光標出，顯示每回合實際+2','窗簾落回兩側，莉安娜帶著延長的影子走出'
    ],7200,[[120,1],[1200,2],[2400,5],[3600,6],[4400,3]],d=>art(p('M90 720V220Q300-50 510 220v500Z','#777084')+moon(340,210,100)+g('r29-night-curtains',p('M40 0H290L190 740H40Z M560 0H310l100 740h150Z','#514154'))+g('r29-night-shadow',p('M300 470 20 770 195 720 300 820 405 720 580 770Z','#272832'))+actor('莉安娜',300,520,1.75,'r29-night-walk')+p('M240 100 145 850h150L355 100Z','#d7d2bb','r29-night-beam',0))+
        `<div class="r29-night-label">夜<small>莉安娜 · 回合開始</small></div><div class="r29-night-atk r29-reveal" data-result="leannaNight"><span>ATK</span><strong>${esc(d.beforeAtk??50)} → ${esc(d.atk??52)}</strong><b>+${esc(d.gain??2)}</b></div>`,{beforeAtk:50,atk:52,gain:2});

    film('allenClaw','艾倫・狼爪',[
        '低角度跟著巨狼前爪，三道爪尖扣入石地','艾倫沉肩屈腿，紅眼鎖住右側敵人','後腿蹬地，四足巨狼橫越斜格，前爪從右上劃到左下，三條實爪痕切開敵人格','傷害沿爪痕之間的空隙揭示，抵擋時爪痕停在盾面，閃避時敵人移出','巨狼落地滑停，爪尖離地，碎石退向後方'
    ],7700,[[100,1],[1300,2],[2700,5],[4000,6],[5000,3]],d=>art(p('M0 570 600 470V850H0Z','#8b9293')+p('M0 620 600 520M0 740 600 640','none','',4,'#606b71')+g('r29-claw-enemy',target(d,455,430,1))+actor('艾倫',180,530,1.2,'r29-leaping-wolf')+g('r29-paw-close',p('M0 270 120 280 180 400 175 490H5Z','#353943')+p('M21 450 12 515l35-56m29-4 2 65 27-64m27-12 13 57 17-69Z','#ded9c5'))+g('r29-claw-tracks',p('M510 240Q400 500 205 570M555 290Q440 550 250 620M590 340Q480 590 290 670','none','',19,'#d7cec0')))+
        `<h2 class="r29-claw-title">狼爪</h2><div class="r29-claw-damage r29-reveal" data-result="allenClaw"><strong>${esc(damage(d))}</strong><small>ATK ${esc(d.atk??45)} ×3 · 基礎 ${esc(d.baseDamage??135)}</small></div>`,{damage:135,atk:45,baseDamage:135});

    film('allenBlood','艾倫・嗜血',[
        '巨狼站在乾涸石池前，紅眼在水面倒映','艾倫低頭，前爪踏入池面，紅色漣漪由爪邊外擴','巨狼抬首張口，水面倒影沿三道紅線回流至身體；破損的狼影逐段補齊','池面漣漪環住實際回復量與生命值，滿血仍保留完整動作','巨狼甩落水滴，倒影平復，石池退入夜色'
    ],7400,standard,d=>art(p('M0 500H600V850H0Z','#697879')+`<ellipse cx="300" cy="610" rx="265" ry="93" fill="#384c52"/>`+g('r29-wolf-reflection',actor('艾倫',300,656,1.5))+actor('艾倫',300,460,1.5,'r29-drinking-wolf')+g('r29-blood-ripples',[0,1,2].map(i=>`<ellipse cx="300" cy="610" rx="${75+i*76}" ry="${25+i*25}" fill="none" stroke="#b7797a" stroke-width="7"/>`).join(''))+p('M170 610q-75-90 25-150M300 640q-60-110 10-190M430 610q50-90 10-185','none','r29-wolf-bloodlines',8,'#c18a85'))+
        `<h2 class="r29-blood-title">嗜血</h2><div class="r29-pool-heal r29-reveal" data-result="allenBlood"><strong>+${esc(d.heal??122)} HP</strong><span>${esc(d.hp??350)} / ${esc(d.maxHp??350)}</span><small>最大生命的 35%</small></div>`,{heal:122,hp:350,maxHp:350});

    film('allenReflect','艾倫・盾反',[
        '巨狼橫身擋在鏡頭前，遠處尖刃以示意軌跡逼近','艾倫前爪壓地，頸側灰毛豎起成厚重盾面','示意尖刃被盾面壓彎，再沿折返弧線彈向畫面深處，沒有額外傷害結算','盾沿刻上150%，明示下次受傷反彈一次、目前已準備','示意尖刃消失，盾面縮回頸毛，巨狼保持防守'
    ],7600,standard,d=>art(p('M0 570h600v280H0Z','#7f8994')+actor('艾倫',250,520,1.5,'r29-braced-wolf')+g('r29-fur-shield',p('M300 200 455 260l-8 240-147 110-120-135 25-225Z','#99a9ae')+p('M300 224v346M214 273l86 46 133-46','none','',8))+g('r29-reflect-blade',p('M540 160 573 210 410 320 392 297Z','#d8c5a0'))+p('M520 210Q300 300 422 465T580 570','none','r29-return-path',14,'#c17d73'))+
        `<h2 class="r29-reflect-title">盾反</h2><div class="r29-shield-engrave r29-reveal" data-result="allenReflect"><strong>${esc(d.value??150)}%</strong><b>反彈準備</b><span>下次受到傷害 · ${esc(d.hits??1)} 次</span></div>`,{value:150,hits:1});

    film('allenNight','艾倫・夜',[
        '山脊在下方展開，一輪圓月由狼背後升起','艾倫四足踏穩，昂首朝月亮長嚎','嚎聲化為三道鋸齒弧，山稜沿嚎聲向外延伸；狼影逐步變得厚實','最大生命刻度沿山脊長高，標出實際+8與目前生命','巨狼低首，月亮向山後沉去，嚎聲留下最後餘波'
    ],7400,[[100,1],[1300,2],[2500,5],[3800,6],[4600,3]],d=>art(g('r29-wolf-moon',c(300,250,148,'#ddd8bb'))+p('M0 650 110 570 245 630 365 510 600 620V850H0Z','#626d78')+g('r29-wolf-howl',actor('艾倫',300,520,1.65))+g('r29-howl-arcs',p('M380 350 421 305 403 278 453 220M415 371 475 309 458 278 510 222M449 397 526 324 513 284 565 232','none','',10,'#c8c9bb'))+g('r29-night-growth',p('M100 710V530m-14 0h28m-28 60h28m-28 60h28m-28 60h28','none','',6,'#d9c3a2')))+
        `<div class="r29-howl-label">夜<small>艾倫 · 回合開始</small></div><div class="r29-ridge-hp r29-reveal" data-result="allenNight"><strong>上限 +${esc(d.gain??8)}</strong><b>${esc(d.beforeMaxHp??350)} → ${esc(d.maxHp??358)}</b><span>目前 HP ${esc(d.hp??358)}</span></div>`,{beforeMaxHp:350,maxHp:358,gain:8,hp:358});

    film('davinciPlan','達文西・設計圖',[
        '俯視工坊桌，圓規、羽筆與空圖紙分置三角','圓規腳落紙畫出輪廓，達文西用羽筆連起飛行器骨架','圖紙翅膀依摺線立起，木製飛行器掠過鏡頭，把真正抽到的角色紙稿帶出','新角色由設計紙轉成完整卡，圖角簽下名稱','飛行器滑出窗，設計圖捲成紙筒，牌送入備戰'
    ],7900,[[120,1],[1300,2],[2700,5],[4200,6],[5200,3]],d=>art(p('M0 0H600V850H0Z','#a28b67')+paper+g('r29-compass',p('M300 250 180 510M300 250 420 510','none','',13,'#6a7775')+c(300,250,16,'#c6ac73'))+g('r29-plan-circle',c(300,480,149,'none'))+g('r29-plan-drawing',p('M300 300V630M90 410l210 90 210-90M90 410l65 135 145-45 145 45 65-135Z','none','',5,'#6e7f7b'))+quill(452,570,'r29-drawing-quill')+actor('達文西',88,724,.65,'r29-drafter')+g('r29-flying-model',p('M300 340 65 410l82 96 153-72 153 72 82-96Z','#c5aa71')+p('M300 340v210M147 506l153-72 153 72','none','',8)))+
        `<h2 class="r29-plan-title">設計圖</h2>${cards(d,'r29-plan-invention r29-reveal')}<div class="r29-plan-sign r29-reveal" data-result="davinciPlan"><b>靈感成形</b><span>${esc(d.name||'')} · 加入備戰區</span></div>`,{name:'重型摩托車'});

    film('davinciEra','達文西・生不逢時',[
        '達文西推著未完成的木輪機，前方是一扇上鎖的時代大門','他拿出圖紙，門後浮出遠方尚未實現的機械輪廓','木輪帶動齒輪，達文西轉動曲柄，把原本太小的門框向上撐開','突破的門楣分別刻上生命上限與攻擊成長，顯示本次前後數值','木輪停住，達文西收圖走過已撐開的門'
    ],7800,standard,d=>art(p('M70 700V180H530V700Z','#847c6c')+p('M130 700V240h340v460Z','#484e4d')+g('r29-era-lintel',p('M70 180h460v70H70Z','#b5a17b'))+actor('達文西',170,580,1.35,'r29-era-inventor')+gear(368,590,100,'r29-era-gear')+g('r29-era-crank',p('M368 590 440 540h43','none','',14))+g('r29-future-lines',p('M180 340h240m-120-85v190M180 360l120-100 120 100M237 445h125','none','',6,'#afbfaf'))+p('M360 590V280','none','r29-era-rack',13,'#bb9b6d'))+
        `<h2 class="r29-era-title">生不逢時</h2><div class="r29-era-hp r29-reveal" data-result="davinciEra"><span>生命上限 +${esc(d.hpGain??50)}</span><strong>${esc(d.beforeMaxHp??250)} → ${esc(d.maxHp??300)}</strong></div><div class="r29-era-atk r29-reveal"><span>ATK +${esc(d.atkGain??5)}</span><b>${esc(d.beforeAtk??20)} → ${esc(d.atk??25)}</b></div>`,{beforeMaxHp:250,maxHp:300,hpGain:50,beforeAtk:20,atk:25,atkGain:5});

    film('davinciMona','達文西・蒙娜麗莎',[
        '空畫布立在工坊，達文西調出一抹赭色','羽筆在畫布上勾出長髮、疊手與克制微笑的原創肖像','肖像眼神側移，微笑裂成一道彎曲墨痕跨出畫框擊中敵人；強化成功時墨痕擴為雙層','畫作銘牌記錄60%判定與真正傷害，未強化仍顯示原攻擊傷害','肖像恢復平靜，達文西把畫布轉向牆面'
    ],8000,[[120,1],[1300,2],[2800,5],[4300,6],[5400,3]],d=>art(p('M120 735 205 110h190l85 625M300 665v130','none','',14,'#78644c')+g('r29-mona-frame',p('M100 130H500V650H100Z','#b89b67')+p('M125 155h350v470H125Z','#a8b59d')+g('r29-mona-portrait',p('M183 550 208 420h184l25 130Z','#59645a')+p('M221 410q-45-185 80-196 122 13 76 196Z','#4b4944')+`<ellipse cx="300" cy="330" rx="61" ry="80" fill="#d0b38d"/>`+p('M248 301q39-89 104 0l24-72-78-39-77 51Z','#4b4944')+p('M264 322h17m38 0h17M280 366q20 11 40-2','none','',5)+limb('M218 474 294 507 365 480')+limb('M388 469 317 487 270 484')))+actor('達文西',64,695,.65,'r29-mona-painter')+quill(170,470,'r29-mona-brush')+g('r29-mona-stroke',p('M280 366Q420 420 565 290','none','',18,'#9b694f')+(d.success!==false?p('M288 385Q450 460 590 325','none','',10,'#c2a36a'):''))+g('r29-mona-target',target(d,515,470,.6)))+
        `<div class="r29-mona-plaque r29-reveal" data-result="davinciMona"><b>蒙娜麗莎</b><small>60% · ${d.success===false?'未強化，維持 ATK 傷害':'強化成功，ATK ×1.5'}</small><strong>${esc(damage(d))}</strong></div>`,{success:true,damage:30});

    film('davinciGenius','達文西・天才',[
        '工坊空椅緩慢轉回桌前，熄滅燭芯落下一小片灰','達文西留下的圖冊被風翻開，兩頁草稿同時揚起','兩張圖紙各自摺成飛行翼，繞過空椅飛向窗外，翻面成真正抽到的兩名角色','窗外兩道飛行軌跡下分別顯示本次角色，圖冊扉頁留下天才簽名','空椅停住，兩張新牌沿窗外離開，圖冊輕輕合上'
    ],8100,[[120,1],[1400,2],[2800,5],[4400,6],[5500,3]],d=>art(p('M0 570H600V850H0Z','#a68c68')+p('M165 640V380h170v260M165 550h170m-150 0v170m130-170v170','none','r29-empty-chair',15,'#685745')+p('M370 100h185v400H370Z','#697a81')+moon(465,220,66)+g('r29-genius-book',p('M65 635q115-40 235-5 115-35 235 5v130q-115-25-235 8-120-33-235-8Z','#e5d6ad')+p('M300 630v143'))+g('r29-genius-leaf-a',p('M80 640 292 630 268 450 52 478Z','#e9dfbd')+p('M80 640 171 547 292 630'))+g('r29-genius-leaf-b',p('M308 630 520 640 550 478 332 450Z','#e9dfbd')+p('M308 630 429 547 520 640'))+p('M90 620Q0 300 450 250M510 620Q600 350 475 300','none','r29-inheritance-trails',6,'#d8c795'))+
        `<div class="r29-genius-dedication">天才<small>留下的圖，繼續飛。</small></div>${cards(d,'r29-window-heirs r29-reveal')}<div class="r29-genius-sign r29-reveal" data-result="davinciGenius"><b>死亡被動 · ${names(d).length} 張加入備戰區</b></div>`,{name:'火車・魔眼'});

    const variants={
        timeGamble:[['三張，每張都未加抽',{}],['八張，連續加抽後扣30 HP',{name:'戰士・魔眼・火車・卡德・艾倫・莉安娜・達文西・噬菌體',relays:[true,true,true,true,true,false,false,false],selfDamage:30,hp:200}],['十張，自傷致死',{name:'戰士・魔眼・火車・卡德・艾倫・莉安娜・達文西・噬菌體・抗生素・菸',relays:[true,true,true,true,true,true,true,false,false,false],selfDamage:90,hp:0}],['牌池沒有可抽角色',{name:'',relays:[],selfDamage:0,hp:230}],['第一張加抽、接著未加抽',{name:'戰士・魔眼・火車・卡德',relays:[true,false,false,false],selfDamage:0,hp:230}]],
        phageHealth:[['首次獲得300護盾',{}],['已有300，不疊加',{beforeShield:300,shield:300,gain:0}],['已有400，保持原盾',{beforeShield:400,shield:400,gain:0}]],
        antibioticErase:[['清除三個狀態',{}],['對手沒有狀態',{cleared:0}],['抵擋',{outcome:'blocked',damage:0}],['閃避',{outcome:'dodged',damage:0}]],
        cigaretteHarm:[['正常傷害',{}],['減傷後18',{damage:18}],['抵擋',{outcome:'blocked',damage:0}],['閃避',{outcome:'dodged',damage:0}]],
        cheaterHack:[['三張敵方新牌',{}],['對手備戰為空',{name:'',beforeCount:0}],['七張與長角色名',{name:'吳慈母手中線・Peter pro・狗狗肉摩托車・火車・魔眼・莉安娜・艾倫',beforeCount:7}]],
        cheaterCombo:[['命中200',{}],['抵擋',{outcome:'blocked',damage:0}],['閃避',{outcome:'dodged',damage:0}]],
        cheaterDraw:[['火車',{}],['長角色名',{name:'吳慈母手中線'}]],
        cheaterService:[['10%判定存活',{}],['累積至94%仍存活',{chance:94,nextChance:100}],['外掛崩潰死亡',{chance:100,fatal:true}]],
        leannaDrain:[['正常回復',{}],['接近滿血，只回復5',{heal:5,hp:350}],['已滿血，回復0',{heal:0,hp:350}]],
        allenClaw:[['命中135',{}],['減傷後17',{damage:17}],['抵擋',{outcome:'blocked',damage:0}],['閃避',{outcome:'dodged',damage:0}]],
        allenBlood:[['正常回復',{}],['接近滿血，只回復5',{heal:5}],['已滿血，回復0',{heal:0}]],
        davinciPlan:[['重型摩托車',{}],['長角色名',{name:'吳慈母手中線'}]],
        davinciMona:[['強化成功，30傷害',{}],['未強化，20傷害',{success:false,damage:20}],['強化成功但抵擋',{outcome:'blocked',damage:0}],['未強化且閃避',{success:false,outcome:'dodged',damage:0}]],
        davinciGenius:[['兩張真正新牌',{}],['兩張長角色名',{name:'吳慈母手中線・狗狗肉摩托車'}]]
    };
    for(const item of registry) if(variants[item.kind])item.scenarios=variants[item.kind].map(([label,data])=>({label,data}));
    const skillKinds={
        '噬菌體/有益身體健康':'phageHealth','抗生素/滅了你':'antibioticErase','菸/不益身體健康':'cigaretteHarm',
        '作弊者/駭入後台':'cheaterHack','作弊者/上上下下左左右右baba':'cheaterCombo',
        '莉安娜/蓄力':'leannaCharge','莉安娜/吸血':'leannaDrain',
        '艾倫/狼爪':'allenClaw','艾倫/嗜血':'allenBlood','艾倫/盾反':'allenReflect',
        '達文西/生不逢時':'davinciEra','達文西/蒙娜麗莎':'davinciMona'
    };
    const revealKinds={'抽卡時間/賭博':'timeGamble','作弊者/作弊':'cheaterDraw','莉安娜/主僕':'leannaServant','達文西/設計圖':'davinciPlan'};
    Object.assign(root.SignatureMotionV21.skillKinds,skillKinds);
    const previousCombat=m.combat.bind(m),previousReveal=m.cardRevealKind.bind(m);
    m.combat=args=>skillKinds[`${args.attacker?.name}/${args.skill?.name}`]||revealKinds[`${args.attacker?.name}/${args.skill?.name}`]?Promise.resolve():previousCombat(args);
    m.cardRevealKind=(a,s)=>revealKinds[`${a?.name}/${s?.name}`]||previousReveal(a,s);
    root.SignatureMotionV29={registry,skillKinds,revealKinds};
})(window);
