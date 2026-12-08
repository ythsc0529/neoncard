/* Three newly directed shorts; battle resolution remains owned by the game. */
(function(root){
    const m=root.SignatureMotion,registry=root.SignatureMotionV29?.registry;
    if(!m||!registry)return;
    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const p=(d,fill='none',cl='',w=5,stroke='#25242a')=>`<path class="${cl}" d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
    const g=(cl,a)=>`<g class="${cl}">${a}</g>`;
    const at=(x,y,s,a)=>`<g transform="translate(${x} ${y}) scale(${s})">${a}</g>`;
    const circle=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
    const art=(a,cl='')=>`<svg class="s31-art ${cl}" viewBox="0 0 600 850" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${a}</svg>`;
    const actor=(name,x,y,scale,cl='')=>g(cl,root.CharacterArt?.figure?.(name,{x,y,scale})||'');
    const label=(x,y,value,cl='')=>`<text x="${x}" y="${y}" text-anchor="middle" class="${cl}">${esc(value)}</text>`;
    const damage=d=>d.outcome==='blocked'?'傷害被抵擋':d.outcome==='dodged'?'對手閃避':`造成 ${d.damage??0} 傷害`;
    const guard=(x,y,s=1)=>g('s31-shield',at(x,y,s,p('M-70-100H70V30L0 85-70 30Z','#b2c3bb')+p('M0-80V58')));
    const result=(kind,cl,a)=>`<div class="s31-result ${cl}" data-result="${kind}">${a}</div>`;
    const descriptions={};
    function film(kind,description,markup,duration,cues){
        descriptions[kind]=description;registry.find(i=>i.kind===kind).description=description;
        m.scenes[kind]={character:true,duration,cues,markup:(d={})=>`<section class="s31-film s31-${kind}" data-film="${kind}" data-success="${d.success!==false}" data-outcome="${['blocked','dodged'].includes(d.outcome)?d.outcome:'hit'}"><div class="s31-world">${markup(d)}</div></section>`};
    }

    const cigarette=p('M-110-22H110V22H-110Z','#f1e7ca')+p('M-110-22h62v44h-62Z','#b09265')+p('M95-22h15v44H95Z','#bc7556')+p('M101-16v32','none','s31-cig-glow',8,'#f0b36c');
    const smokeHand=g('s31-smoke-wrist',p('M60 830q-15-190 83-316l99 40q-75 120-50 276Z','#778276','',0))+
        g('s31-smoke-palm',p('M143 520q-58-71-20-150l55-90 60-7 49 47 19 101-64 133Z','#879183','',0))+
        g('s31-smoke-finger s31-smoke-finger-0',p('M143 407Q25 358 73 288l58 20 54 66Z','#a3aa96','',0))+
        g('s31-smoke-finger s31-smoke-finger-1',p('M171 334q-40-139 8-152 45-9 43 132Z','#a3aa96','',0))+
        g('s31-smoke-finger s31-smoke-finger-2',p('M210 315q-10-179 41-176 42 8-1 181Z','#a3aa96','',0))+
        g('s31-smoke-finger s31-smoke-finger-3',p('M247 323q37-155 78-128 32 27-44 155Z','#a3aa96','',0))+
        g('s31-smoke-finger s31-smoke-finger-4',p('M278 352q90-96 115-58 19 34-98 100Z','#a3aa96','',0));
    film('cigaretteHarm','入場：拇指擦過打火機鋼輪，微距火苗點上菸頭。蓄勢：鏡頭跟煙線退開，煙霧長出手腕、掌心與五根手指。主動作：煙手橫過畫面抓住敵人，指節逐根收攏；抵擋時停在盾面，閃避時抓空。揭示：手掌張開留下灰色掌印，真正傷害與最大生命20%計算嵌入指紋間。退場：掌印散成灰，火機闔蓋熄火。',d=>
        art(
            g('s31-lighter-shot',g('s31-lighter-body',p('M135 385h225v275H135Z','#9ba895')+p('M153 416h189v223H153Z','#bbc4ab')+p('M160 352h138v34H160Z','#53645a')+circle(309,369,28,'#6c7564')+p('M309 349v40m-19-31 38 22','none','',4,'#d2d1ad'))+
                g('s31-lighter-lid',p('M132 280h230v102H132Z','#c6ccb2')+p('M150 298h194v65H150Z','#8d9d88'))+
                g('s31-flick-thumb',p('M480 600 413 448 326 368q-34-23-49 3-9 19 18 39l42 61-18 80 66 86Z','#d2b293'))+
                g('s31-lighter-flame',p('M205 348q-60-72 21-150-2 65 34 80 22 35-5 70Z','#c77b4c','',0)+p('M221 347q-28-26 3-72 1 30 17 42l-3 30Z','#f5d28b','',0))+
                g('s31-light-cig',at(350,224,1.1,`<g transform="rotate(180)">${cigarette}</g>`)))+
            g('s31-smoke-rise',p('M230 226Q150 100 310 120T230 322','none','',23,'#8c9985'))+
            g('s31-smoke-hand',smokeHand)+
            g('s31-smoke-victim',actor(d.target||'戰士',440,518,1)+guard(440,480,.9))+
            g('s31-smoke-clasp',p('M151 396Q350 318 500 424l-9 60Q332 414 204 477Z','#9ca58f','',0)+p('M160 485Q350 583 516 509l-10 70Q330 655 169 552Z','#8d9985','',0))+
            g('s31-soot-print',p('M180 720q-50-80 1-155l55-52 79 11 40 63-17 110-42 51Z','#68796b','',0)+p('M191 567q-35-110-6-113 28-8 40 84m5-13q-17-130 16-124 28 2 18 130m13 1q25-113 50-98 25 16-20 116m5 17q66-84 83-59 17 21-59 82','none','',27,'#68796b')+p('M201 632q50-70 100 0m-87 24q38-50 76 0m-66 22q28-35 53 0','none','',3,'#9caa91')))+
        `<div class="s31-smoke-title">不益<br>身體健康<small>菸</small></div>`+
        result('cigaretteHarm','s31-soot-reading',`<strong>${esc(damage(d))}</strong><span>最大生命 ${esc(d.enemyMaxHp??300)} × ${esc(d.percent??20)}%</span><b>本次基礎 ${esc(d.baseDamage??60)}</b>`),8600,[[100,1],[1350,2],[2800,5],[4300,6],[5700,3]]);

    const gear=(x,y)=>at(x,y,1,circle(0,0,50,'#9eac9c')+circle(0,0,18,'#d8cdb0')+p('M-50 0H50M0-50V50M-35-35 35 35M-35 35 35-35','none','',6));
    const cardback=p('M-45-65H45V65H-45Z','#8b8097')+p('M-30-48 30 48m0-96-60 96','none','',3,'#d6c7ba');
    film('cheaterDraw','入場：發牌機在連續漫畫畫格中轉動，牌背沿軌道循環。蓄勢：作弊者按下遙控器暫停鍵，所有齒輪與牌停格。主動作：作弊者踏出自己的畫格，跨過停住的軌道取走一張牌，再按下播放鍵。揭示：輸送線恢復，真正取得的角色卡在作弊者手中轉正，顯示姓名及加入備戰。退場：作弊者帶牌溜出畫格，輸送線繼續轉動。',d=>{
        const name=String(d.name||'').split('・').filter(Boolean)[0]||'';
        return art(p('M0 0H600V850H0Z','#b7adb6','',0)+
            g('s31-filmstrip',p('M-70 185 525 40 670 650 75 795Z','#484451')+p('M-40 221 504 90 630 618 107 744Z','#d1c6b7')+Array.from({length:7},(_,i)=>p(`M${-55+i*23} ${215+i*80}l24-6 8 29-24 6Zm549-133 24-6 8 29-24 6Z`,'#d9d1bd','',0)).join('')+p('M0 383 554 249M56 584 601 452','none','',11,'#484451'))+
            g('s31-conveyor',p('M65 284 438 195M136 611 511 522','none','',16,'#74877b')+g('s31-moving-gear',gear(108,274))+g('s31-moving-gear s31-moving-gear-b',gear(465,532))+g('s31-moving-card s31-moving-card-a',at(269,225,.65,cardback))+g('s31-moving-card s31-moving-card-b',at(358,557,.65,cardback)))+
            actor('作弊者',175,510,.95,'s31-panel-cheater')+
            g('s31-time-bars',p('M462 330h25v90h-25Zm46 0h25v90h-25Z','#7d637e','',0))+
            g('s31-remote',p('M355 645 490 600l58 164-135 45Z','#5b586a')+circle(451,704,33,'#bbc7ad')+p('M437 690v29m24-29v29','none','',8)+g('s31-remote-thumb',p('M600 810 510 770 471 713q-21-26-37-9-12 12 4 34l24 46 63 66Z','#d0b5a3')))+
            g('s31-cross-panel',actor('作弊者',275,455,1.1)+p('M300 408 360 377 365 293','none','',28,'#3c354c')+p('M300 408 360 377 365 293','none','',18,'#89758e')+p('M350 305v-32l19-15 20 16-4 35Z','#cdb9ae'))+
            g('s31-play-mark',p('M473 332 531 375l-58 44Z','#5d7d68','',0)))+
            `<h2 class="s31-cheat-title">作弊</h2><div class="s31-transport-card">${name?root.CharacterArt?.markup?.({name})||'':''}<strong>${esc(name||'沒有可抽角色')}</strong></div>`+
            result('cheaterDraw','s31-film-caption',`<b>${name?'一張入手':'牌池沒有可抽角色'}</b><span>${name?'加入備戰區':'本次抽牌結束'}</span>`);
    },8800,[[100,1],[1300,2],[2900,5],[4500,6],[5900,3]]);

    const monaHead=p('M-78 13q-35-188 78-194 114 6 79 194l-31 40h-97Z','#4b4c43')+p('M-59-91q0-65 59-66 58 2 59 66v72q-11 63-59 65-49-3-59-65Z','#c8ae88')+p('M-70-98q7-87 70-87 63 0 70 87L32-151 0-156-34-147Z','#5b5c4b')+p('M-43-57q12-6 24 0m38 0q12-6 24 0M-5-49l-7 28 19 1M-22 4q23 9 44-3','none','',4,'#5a5140')+circle(-30,-55,3,'#373b34')+circle(31,-55,3,'#373b34');
    const monaPortrait=p('M-155 245l35-176 66-26 54 26 57-26 64 26 34 176Z','#61674f')+p('M-53 44 0 75 57 44','none','',7,'#b5a273')+monaHead+
        g('s31-mona-folded',p('M-105 140-22 167 84 149l17 21-119 28-96-29Z','#c2a781')+p('M109 151 31 159-20 179-9 197 46 188 109 175Z','#d0b68e'));
    const palm=(flip=false)=>`<g transform="scale(${flip?-1:1} 1)">${p('M-47 22l-8-64q2-19 14-10l12 33-3-69q4-17 16-5l9 64 3-89q6-16 17 0l5 85 15-67q11-14 18 3L35-20l22-30q16-11 17 6L44 21 22 52-18 57Z','#cfb28a')+p('M-30 10q23-23 52 3M-16 28l28 9','none','',3,'#8f775d')}</g>`;
    film('davinciMona','入場：達文西把畫面朝下的肖像扶正，山水、面紗與交疊雙手逐層顯影。蓄勢：近景停在雙手，指尖解開，畫布前的空氣像水面般被推開。主動作：畫中手臂越過框邊抓向敵人，強化時雙掌夾擊，未強化時單掌推壓；抵擋與閃避依真實結果分歧。揭示：命中剪影壓成畫布上的短暫顏料印記，雙手收回交疊，真實傷害留在達文西的調色盤上。退場：達文西收回調色盤，肖像向內轉回。',d=>
        art(p('M95 740 180 150m225 0 96 590','none','s31-easel',16,'#756649')+
            actor('達文西',87,676,.7,'s31-portrait-painter')+
            g('s31-living-portrait',p('M70 110H430V645H70Z','#b29a61','',9)+p('M90 130H410V625H90Z','#d2bb80','',5)+p('M110 150H390V605H110Z','#a4b095')+p('M110 330 166 259 228 317 288 233 390 302V430H110Z','#839680','',0)+p('M110 386q145-56 280-12v231H110Z','#a7b19a','',0)+at(250,355,.86,monaPortrait)+
                g('s31-portrait-ripple',p('M102 470q145-75 295 0M103 490q145-75 295 0','none','',5,'#d0c496')))+
            g('s31-portrait-opponent',actor(d.target||'戰士',474,604,.9,'s31-mona-victim')+guard(474,571,.8))+
            g('s31-mona-arm s31-mona-arm-a',p('M150 390Q237 583 350 602L402 576','none','',39,'#333a31')+p('M150 390Q237 583 350 602L402 576','none','',29,'#c5aa83')+at(409,563,.9,palm()))+
            (d.success!==false?g('s31-mona-arm s31-mona-arm-b',p('M290 390Q520 347 546 488L535 553','none','',39,'#333a31')+p('M290 390Q520 347 546 488L535 553','none','',29,'#c5aa83')+at(532,559,.9,palm(true))):'')+
            g('s31-pigment-mark',p('M202 381l22-20 33 6 26-26 20 25 29 2-10 26 26 30-36 7-13 24-37-16-30 9-1-35-34-17Z','#79816a','',0)+actor(d.target||'戰士',269,429,.35,'s31-painted-victim'))+
            g('s31-palette',p('M226 601q-10-76 131-66 144 7 194 105 38 86-88 118-142 27-222-39-55-51-15-80 14-11 0-38Z','#c2a575')+circle(264,581,16,'#b9b89e')+p('M320 551q18-15 32 6m107 18 23 17m40 83-2 23','none','',16,'#9a674d')))+
        `<div class="s31-mona-title">蒙娜麗莎</div>`+
        result('davinciMona','s31-painter-signature',`<small>60% 強化判定</small><b>${d.success===false?'未強化 · 原攻擊':'強化成功 · ATK ×1.5'}</b><strong>${esc(damage(d))}</strong>`),9000,[[100,1],[1500,2],[3100,5],[4700,6],[6100,3]]);
    root.SignatureMotionV31={kinds:Object.keys(descriptions),reviewKinds:[...Object.keys(descriptions),'leannaServant'],descriptions};
})(window);
