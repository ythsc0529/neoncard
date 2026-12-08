/* Seven replacement storyboards. Only depicts already resolved battle results. */
(function(root){
    const m=root.SignatureMotion, previous=root.SignatureMotionV29;
    if(!m||!previous)return;
    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const p=(d,f='none',cl='',w=5,s='#202125')=>`<path class="${cl}" d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
    const g=(cl,a)=>`<g class="${cl}">${a}</g>`;
    const at=(x,y,s,a)=>`<g transform="translate(${x} ${y}) scale(${s})">${a}</g>`;
    const circle=(x,y,r,f,cl='')=>`<circle class="${cl}" cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
    const text=(x,y,v,cl='')=>`<text x="${x}" y="${y}" class="${cl}" text-anchor="middle">${esc(v)}</text>`;
    const actor=(name,x,y,scale,cl='')=>g(cl,root.CharacterArt?.figure?.(name,{x,y,scale})||'');
    const art=a=>`<svg class="f30-art" viewBox="0 0 600 850" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${a}</svg>`;
    const names=d=>String(d.name||'').split('・').filter(Boolean);
    const damage=d=>d.outcome==='blocked'?'傷害被抵擋':d.outcome==='dodged'?'對手閃避':`造成 ${d.damage??0} 傷害`;
    const target=d=>actor(d.target||'戰士',460,505,.85,'f30-enemy')+g('f30-guard',p('M390 365h140v150l-70 65-70-65Z','#aebfc0')+p('M460 385v155'));
    const result=(kind,cl,body)=>`<div class="f30-result ${cl}" data-result="${kind}">${body}</div>`;
    const quill=(cl)=>g(cl,p('M0 0q-16-104 58-135Q86-41 0 0Z','#f2e6c6')+p('M-10 25 48-109','none','',5));
    const descriptions={};
    function film(kind,description,markup,duration=8400,cues=[[100,1],[1300,2],[2700,5],[4100,6],[5500,3]]){
        descriptions[kind]=description;
        const item=previous.registry.find(e=>e.kind===kind);if(item)item.description=description;
        m.scenes[kind]={character:true,duration,cues,markup:(d={})=>`<section class="f30-film f30-${kind}" data-film="${kind}" data-outcome="${['blocked','dodged'].includes(d.outcome)?d.outcome:'hit'}" data-fatal="${!!d.fatal}" data-success="${d.success!==false}"><div class="f30-world">${markup(d)}</div></section>`};
    }
    const capsule=p('M-44 0v-72a44 44 0 0 1 88 0V0Z','#b65f55')+p('M-44 0h88v72a44 44 0 0 1-88 0Z','#f4ead3')+p('M-27-67q0-25 20-29','none','',7,'#db9c88');
    film('antibioticErase','入場：鋁箔推出完整膠囊。蓄勢：膠囊沿透視走廊旋進。主動作：三道狀態玻璃逐道爆裂，鏡頭追向敵人；最後撞擊依命中、盾擋、閃避分歧。揭示：破玻璃切面刻出真正清除數與傷害。退場：膠囊與碎片退出走廊。',d=>art(
        p('M0 0H600V850H0Z','#a9b7b1')+p('M0 0 300 420 600 0M0 850 300 420 600 850M0 420H600','none','',3,'#637a78')+
        g('f30-blister',p('M100 60H500V420H100Z','#cbd0c4')+[0,1].map(i=>`<ellipse cx="${210+i*180}" cy="215" rx="64" ry="122" fill="#e9e8d8" stroke="#8b9b95" stroke-width="5"/>`).join('')+p('M100 365h400M300 65v350','none','',4,'#94a29a'))+
        Array.from({length:Math.min(3,Math.max(0,Number(d.cleared??0)))},(_,i)=>g(`f30-glass f30-glass-${i}`,p(`M${80+i*55} ${285+i*22}H${520-i*55}V${680-i*50}H${80+i*55}Z`,'#c6d8ce','',4,'#466563')+text(300,345+i*22,['增益','減益','狀態'][i],'f30-glass-label')+p(`M300 ${350+i*22}l-38 59 60 38-51 75m-9-113-57-8m117 46 55-16`,'none','f30-crack',5,'#4c6965'))).join('')+
        g('f30-pill-flight',at(300,210,.9,capsule))+g('f30-pill-impact',target(d)+at(355,493,.75,capsule))+
        g('f30-shards',Array.from({length:9},(_,i)=>`<g style="--i:${i};--dx:${(i%3-1)*145}px;--dy:${(Math.floor(i/3)-1)*170}px">${p(`M${255+i%3*32} ${420+Math.floor(i/3)*22}l42-26-13 61Z`,'#dbe3d3','',3,'#5b7975')}</g>`).join('')))+
        `<h2 class="f30-pill-heading">滅了你<span>抗生素</span></h2>`+result('antibioticErase','f30-glass-remnant',`<small>${d.immune?'免疫保護 · 狀態保留':d.cleared?'狀態玻璃已擊碎':'沒有附加狀態可清除'}</small><b>清除 ${esc(d.cleared??0)} 個狀態</b><strong>${esc(damage(d))}</strong><span>${d.immune?'對手免疫負面效果 · 狀態保留':'清除數與傷害分別結算'}</span>`));

    film('cigaretteHarm','入場：菸頭微距火星。蓄勢：生命紙帶從下方接近火頭。主動作：火線沿紙帶燒進20%刻度，焦邊捲起，灰燼向下覆蓋敵人。揭示：紙面燒穿後露出實際傷害，最大生命只作計算基準。退場：灰燼與焦紙淡出。',d=>art(
        p('M0 0H600V850H0Z','#373c39')+g('f30-cig-macro',p('M-80 140 450 270l-35 145L-80 285Z','#e5ddbf')+p('M-80 140 70 176 34 321-80 285Z','#ac8557')+p('M450 270 415 415l-38-9 36-145Z','#958c79')+p('M426 277 394 401','none','f30-ember',17,'#d87847'))+
        g('f30-burn-tape',p('M75 280h450v360H75Z','#e0cfab')+p('M105 312h390M105 610h390','none','',3,'#8d8269')+Array.from({length:11},(_,i)=>p(`M${110+i*38} 326v${i%5===0?34:20}`,'none','',3,'#8d8269')).join('')+text(300,412,'生命紙帶')+text(300,460,`最大生命 ${d.enemyMaxHp??300}`,'f30-svg-small')+g('f30-burn-zone',p('M75 280h90l-12 45 19 34-26 46 18 39-20 49 20 48-13 51 14 48H75Z','#363a35')+p('M165 280l-12 45 19 34-26 46 18 39-20 49 20 48-13 51 14 48','none','f30-fireline',8,'#d68a4f')))+
        g('f30-ash-target',target(d))+g('f30-falling-ash',Array.from({length:12},(_,i)=>g('',p(`M${105+i*34} ${340+i%3*27}l18-6 9 12-19 6Z`,'#a39a83','',0))).join('')))+
        `<div class="f30-tobacco-title">不益<br>身體健康<small>菸</small></div><div class="f30-burn-percent">${esc(d.percent??20)}<small>% 基準</small></div>`+
        result('cigaretteHarm','f30-burn-hole',`<strong>${esc(damage(d))}</strong><b>${esc(d.enemyMaxHp??300)} × ${esc(d.percent??20)}% = ${esc(d.baseDamage??60)}</b><span>本次基礎傷害 · 實際值依結算</span>`));

    const back=p('M140 130H460V690H140Z','#74677d')+p('M159 150H441V670H159Z','none','',4,'#d0b7b3')+`<defs><clipPath id="f30-back-pattern" clipPathUnits="userSpaceOnUse"><path d="M160 152H440V668H160Z"/></clipPath></defs><g clip-path="url(#f30-back-pattern)">${Array.from({length:7},(_,i)=>p(`M160 ${160+i*76}l280 153m-280-77 280-153`,'none','',2,'#ab929f')).join('')}</g>`+circle(300,410,66,'#403e50')+p('M270 385h60v50h-60ZM285 399v22m30-22v22','none','',7,'#a8bdb3');
    film('cheaterDraw','入場：巨大的花紋牌背堵住畫面。蓄勢：拉鍊從牌背中央被拉開。主動作：作弊者連著手臂探出暗面，把真正角色卡從卡背內抽出。揭示：牌背闔起，偷出的角色卡轉正。退場：角色卡送入備戰。',d=>art(
        p('M0 0H600V850H0Z','#b5acb8')+g('f30-card-door',back)+g('f30-card-rip',p('M300 145l-31 72 22 50-36 76 29 58-21 94 37 177 45-182-28-92 32-59-30-76 25-49Z','#292a33')+p('M300 147v84l-16 30 28 66-25 68 20 64-13 84v111','none','',8,'#d3b993'))+
        g('f30-card-flap',p('M300 150 440 150V670L300 650l32-178-27-75 35-73-33-54 27-54Z','#8b7a90')+p('M323 180l91 86m-81 58 82 91m-91 60 88 91','none','',3,'#d0b7b3'))+
        g('f30-zip-pull',p('M287 610h26v60h-26Z','#d6c199')+p('M294 626h12v28h-12Z','#55515b'))+
        actor('作弊者',302,421,.8,'f30-cheat-peek')+g('f30-reaching-arm',p('M315 430 370 468 419 417','none','',29,'#34313f')+p('M315 430 370 468 419 417','none','',20,'#85748d')+p('M406 408l18-17 22 13 7 33-26 12-18-15Z','#c9b5ad')))+
        `<h2 class="f30-cheat-title">作弊<small>從牌的背面，伸手。</small></h2><div class="f30-stolen-card">${root.CharacterArt?.markup?.({name:names(d)[0]||''})||''}<strong>${esc(names(d)[0]||'沒有可抽角色')}</strong></div>`+
        result('cheaterDraw','f30-stolen-stamp',`<b>${names(d).length?'已偷出真實角色':'本次沒有抽到角色'}</b><span>${names(d).length?'加入備戰區':'牌池無可抽角色'}</span>`));

    film('cheaterService','入場：木製十字操偶架牽住作弊者。蓄勢：死亡機率掛牌沿繩索下降。主動作：存活時繩索繃緊、面罩被補片拉合；死亡時繩索斷開、空兜帽折落。揭示：保固吊牌留下本次實際判定與被動規則。退場：操偶架與吊牌一起隱入暗幕。',d=>art(
        p('M0 0H600V850H0Z','#34333f')+g('f30-puppet-rig',p('M100 150 500 90m-290-80 170 240','none','',23,'#b39b79')+p('M100 150 500 90m-290-80 170 240','none','',12,'#d2ba91'))+
        g('f30-puppet-strings',p('M120 146 225 420M480 95 382 418M258 70 300 298','none','',3,'#d1c3ae'))+
        g('f30-puppet-body',actor('作弊者',300,470,1.55)+g('f30-puppet-patch',p('M270 335 325 340l-5 28-55-5Z','#b8bca8')+p('M278 338v22m13-21v22m13-20v22','none','',3,'#5e5b60')))+
        g('f30-cut-strings',p('M120 146 197 328l-12 28 31 6-4 31M480 95 412 286l18 28-24 17 7 30M258 70l29 140-15 22 22 20-6 40','none','',3,'#d1c3ae'))+
        g('f30-empty-hood',p('M205 600q-20-80 94-90 115 12 96 90l-52-22-43 31-39-27Z','#766980')+p('M245 571q55-72 110 0l-55-10Z','#282936')))+
        `<div class="f30-hanging-odds"><small>本回合死亡判定</small><strong>${esc(d.chance??10)}%</strong><span>外掛的售後服務</span></div>`+
        result('cheaterService','f30-warranty',`<small>保固判定已完成</small><strong>${d.fatal?'斷線 · 突然死亡':'繩索仍在 · 存活'}</strong><b>${d.fatal?'HP 0':`下回合死亡機率 ${esc(d.nextChance??16)}%`}</b><span>無視負面效果<br>普攻傷害 30</span>`));

    const wolf=g('f30-wolf-rear-leg',p('M-105 0h29l-8 62h-27l9-42Z','#353943'))+g('f30-wolf-front-leg',p('M30-5h29l-2 64H40Z','#353943'))+p('M-140 20l30-54 89-10 45-40 35-6 11 83-45 27-71-3-38 13-35-10Z','#353943')+g('f30-wolf-rear-near',p('M-76 3h30l-18 59h-27Z','#353943'))+g('f30-wolf-front-near',p('M52 0h25L65 59H49Z','#353943'))+g('f30-wolf-head',p('M24-45 45-91l27-34 18 36 38 6-8 32 31 14-12 19-55 7-32 9Z','#353943')+p('M79-58l17 3','none','',7,'#cf6c65'))+p('M-103-21l-63-38 18 57','#353943');
    film('leannaServant','入場：月光下的鞋尖落水。蓄勢：莉安娜的影子拉長成巨狼，紅眼在倒影睜開。主動作：她垂手一喚，四足艾倫從影面躍出，踏步走到身旁低首。揭示：真正召喚結果映在水紋中。退場：主僕與水紋沉入月色。',d=>art(
        p('M0 0H600V850H0Z','#393c4c')+circle(430,145,100,'#d6d4bb')+p('M300 850 389 200 483 200 600 850Z','#606273','',0)+p('M0 590H600V850H0Z','#586673')+
        g('f30-shadow-pool',p('M135 650q70-120 258-65l140 103-231 41Z','#272d3c')+at(350,681,1.25,wolf))+
        g('f30-heel-close',p('M170 180 370 180l-18 189-115 3Z','#51405e')+p('M240 370h103l-19 99 68 39-10 32H208l12-94Z','#202431')+p('M215 501v71h19l12-43','none','',12,'#202431'))+
        g('f30-servant-mistress',actor('莉安娜',165,476,1.55)+p('M208 431 246 465 282 449','none','',20,'#202125')+p('M208 431 246 465 282 449','none','',13,'#ddd4e9')+p('M275 448l28-2-7 13-19 6Z','#ddd4e9','',3))+
        g('f30-shadow-eye',p('M423 609l19 3','none','',8,'#d87877'))+
        g('f30-rising-wolf',at(420,546,1.12,`<g transform="scale(-1 1)">${wolf}</g>`))+
        g('f30-water-rings',[0,1,2].map(i=>`<ellipse cx="310" cy="652" rx="${100+i*70}" ry="${15+i*12}" fill="none" stroke="#a2a8b2" stroke-width="3"/>`).join('')))+
        `<div class="f30-servant-title">主<br>僕</div>`+result('leannaServant','f30-water-name',`<strong>${esc(d.name||'艾倫')}</strong><span>應召而來 · 加入備戰區</span>`));

    const portrait=p('M160 160H440V550H160Z','#98a493')+p('M194 550 215 408h173l26 142Z','#5b6354')+p('M222 417q-45-190 79-201 122 12 76 201Z','#46453f')+`<ellipse cx="300" cy="330" rx="59" ry="79" fill="#cfb38f"/>`+p('M244 298q51-98 113 0l21-63-78-40-77 49Z','#49483f')+`<ellipse cx="273" cy="325" rx="14" ry="6" fill="#e6d4ad"/><ellipse cx="329" cy="325" rx="14" ry="6" fill="#e6d4ad"/>`+g('f30-mona-eyes',circle(274,325,5,'#202125')+circle(330,325,5,'#202125'))+p('M259 320q14-7 28 0m28 0q14-7 28 0M283 366q19 8 37-2','none','',4)+p('M220 475 293 501 372 474M387 470 319 489 274 485','none','',17,'#ceb28e');
    film('davinciMona','入場：畫廊鏡頭側移，肖像眼神追著觀眾。蓄勢：微笑近景突然拉近。主動作：鏡頭退遠，畫布從金框撕離成帶，成功強化時雙折鞭擊，未強化時單帶攻擊。揭示：畫布回框，真實結果留在側牆。退場：畫廊燈光熄下。',d=>art(
        p('M0 0H600V850H0Z','#b9b39b')+p('M0 670H600V850H0Z','#797f75')+p('M0 700 600 820M0 820 600 700','none','',3,'#666f65')+
        g('f30-gallery-track',p('M125 125H475V590H125Z','#a78a53','',9)+p('M147 147H453V568H147Z','#d0b477','',6)+g('f30-mona-canvas',portrait))+
        actor('達文西',92,685,.6,'f30-mona-author')+g('f30-mona-enemy',target(d))+
        g('f30-canvas-whip',p('M162 165Q50 333 221 400T520 498l-15 57Q305 520 187 447T162 165Z','#a8ae94')+p('M205 379Q363 431 520 498','none','',12,'#474a40')+(d.success!==false?p('M175 254Q39 476 219 516T545 607l-15 43Q290 554 178 553T175 254Z','#c7b98b'):''))+
        g('f30-empty-frame',p('M125 125H475V590H125Z','none','',20,'#aa8a51')))+
        `<div class="f30-mona-heading">蒙娜麗莎<small>她一直，看著你。</small></div>`+
        result('davinciMona','f30-gallery-wall',`<small>60% 強化判定</small><b>${d.success===false?'未強化 · 維持原攻擊':'強化成功 · ATK ×1.5'}</b><strong>${esc(damage(d))}</strong>`));

    film('davinciGenius','入場：達文西身影消散，羽筆落下。蓄勢：筆敲響機關鐘，啟動留下的雙臂繪圖機。主動作：兩支筆沿不同紙軌同步勾勒。揭示：本次真正取得的角色從兩張圖稿顯影。退場：新設計沿紙軌送向備戰，工匠沒有復生。',d=>art(
        p('M0 0H600V850H0Z','#616d69')+p('M45 210H555V755H45Z','#b2986e')+actor('達文西',300,237,1,'f30-genius-ghost')+
        g('f30-genius-bell',p('M460 188q-3-73 44-73 45 0 42 73l13 20h-112Z','#c5ae73')+circle(504,213,12,'#5d655e'))+
        g('f30-fallen-quill',at(328,192,.9,quill('')))+
        p('M70 280H530M70 730H530','none','',18,'#4b5752')+p('M95 280v450m410-450v450','none','',9,'#d3c29b')+
        g('f30-machine-gear',circle(300,292,62,'#a28e63')+circle(300,292,21,'#65766d')+p('M300 230v124m-62-62h124m-106-44 88 88m-88 0 88-88','none','',8,'#665f48')))+
        `<div class="f30-genius-heading">天才<small>人已離去，機關仍在作畫。</small></div><div class="f30-blueprint-pair">${names(d).map((name,i)=>`<div class="f30-blueprint" style="--i:${i}"><small>DESIGN ${String(i+1).padStart(2,'0')}</small><div class="f30-sketch-lines"></div><div class="f30-blueprint-character">${root.CharacterArt?.markup?.({name})||''}</div><b>${esc(name)}</b></div>`).join('')}</div>`+
        art(g('f30-left-link',p('M300 292 182 378 150 525','none','',14,'#4e5d58')+circle(182,378,14,'#c3ae7c')+at(150,525,.75,quill('f30-writing-pen')))+g('f30-right-link',p('M300 292 418 378 450 525','none','',14,'#4e5d58')+circle(418,378,14,'#c3ae7c')+at(450,525,.75,quill('f30-writing-pen')))).replace('class="f30-art"','class="f30-art f30-tools"')+
        result('davinciGenius','f30-machine-imprint',`<b>死亡被動 · ${names(d).length} 張新設計</b><span>已加入備戰區</span>`));
    root.SignatureMotionV30={kinds:Object.keys(descriptions),descriptions};
})(window);
