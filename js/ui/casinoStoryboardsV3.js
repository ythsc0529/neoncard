/* Two newly directed films; the existing double-bag film only receives its requested burst detail. */
(function(global){
    'use strict';
    const m=global.SignatureMotion,api=global.CasinoMotion;if(!m||!api)return;
    const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const n=v=>Number(v||0).toLocaleString('en-US');
    const p=(d,f='none',cl='')=>`<path class="${cl}" d="${d}" fill="${f}"/>`;
    const g=(cl,body)=>`<g class="${cl}">${body}</g>`;
    const c=(x,y,r,f='#efbf46')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
    const at=(x,y,s,body)=>`<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
    const tx=(x,y,t,cl='')=>`<text x="${x}" y="${y}" text-anchor="middle" class="${cl}">${e(t)}</text>`;
    const svg=(cl,box,body)=>`<svg class="cv3-svg ${cl}" viewBox="${box}" stroke="#171717" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${body}</svg>`;
    const coin=()=>c(0,0,23)+p('M-8-9H8M0-16V16M-8 9H8');
    const sack=()=>p('M-30-65-43-98H43L30-65 22-43Q89 8 72 69q-8 29-72 29t-72-29Q-89 8-22-43Z','#efbf46')+p('M-34-51H34M-10-6H15q20 0 20 19T15 32H-13q-20 0-20 18t20 18H14M0-20V78');
    const kinds=['casinoCoupon','casinoCat'];
    function replace(kind,beats,times,markup){
        m.scenes[kind]={duration:times[5],cues:[[100,1],[times[0],2],[times[1],5],[times[1]+600,8,{actionReady:'true'}],[times[2],6],[times[3],3],[times[4],7,{resultReady:'true'}]],markup};
        api.registry.find(item=>item.kind===kind).description=beats.map((beat,i)=>['入場：','蓄勢：','主動作：','揭示：','退場：'][i]+beat).join('。');
    }
    // COUPON — the crane takes savings back out of the committed payment, then delivers them home.
    replace('casinoCoupon',['手掌把付款錢袋放上櫃檯，八折券的兩角折成紙鶴雙翼','紙鶴由左側俯衝，長喙對準付款中的折抵金幣','紙鶴叼起真正折抵部分，沿上揚弧線送回左側口袋，其餘款項滑入右側收銀機','收銀機窗顯示真正實付，口袋上顯示本次省下金額與累計折抵；啟用時只顯示優惠已備妥','紙鶴停在口袋邊收翼，櫃檯與真正結算一起停留後退場'],[1050,2250,3600,4900,5550,7950],d=>{
        const paid=d.stage==='discount';
        const readings=g('cv3-q-ink',tx(634,361,paid?'實付':'八折券','cv3-q-small')+tx(634,404,paid?n(d.cost):'已啟用','cv3-q-paid')+p('M15 522h245v100H15Z','#fffdf7')+tx(137,564,paid?`折抵 ${n(d.original-d.cost)}`:'最多折500','cv3-q-saved')+tx(137,600,paid?'留在本趟口袋':'購物時自動結算','cv3-q-small')+p('M280 675h490v110H280Z','#fffdf7')+tx(525,725,`累計折抵 ${n(d.discountUsed)} / 500`,'cv3-q-used')+tx(525,765,'同趟拆單不重置','cv3-q-small'));
        return `<section class="cv3 cv3-coupon" data-film="casino-v3-paper-crane" data-stage="${paid?'discount':'activate'}">
            <div class="cv3-q-wall"></div><h2 class="cv3-q-title">八折券<span>省下的，叼回來。</span></h2>
            ${svg('cv3-q-counter','0 0 800 800',p('M0 580H800V800H0Z','#b5a180')+p('M0 605H800M35 650h730m-730 70h730')+g('cv3-q-pay',at(400,468,.9,sack())+p('M-90 430H180l85 48 70 2 14 23-100 11-83-29H-90Z','#dbb38d'))+g('cv3-q-purse',p('M45 470 175 460l26 45-16 160H34L20 505Z','#a8b6e9')+p('M45 470q50 32 130-10M40 534h140'))+g('cv3-q-till',p('M490 440 540 310h195l45 130v165H490Z','#9eb9a5')+p('M540 330h185v90H540Z','#fffdf7')+p('M510 480h245v90H510Z','#171717')+[0,1,2,3].map(i=>p(`M${530+i*54} 450h28v15h-28Z`,'#fffdf7')).join('')+p('M555 605h185v50H555Z','#fffdf7'))+(paid?g('cv3-q-kept',at(400,494,.7,coin())+at(440,514,.6,coin())+at(375,525,.5,coin())):'')+readings)}
            ${svg('cv3-q-flight','0 0 800 800',g('cv3-q-crane',p('M-65 20 12-20 73 9 25 34Z','#efbf46')+g('cv3-q-wing',p('M-18 13-80-100 35 0Z','#fffdf7'))+g('cv3-q-wingback',p('M-10 0 72-90 35 19Z','#efbf46'))+p('M32 10 72-30 110-6 76-10 55 30Z','#fffdf7')+p('M-65 20-110-12-81 37Z','#efbf46')+g('cv3-q-takeback',paid?at(89,35,.7,coin())+at(110,65,.55,coin()):p('M63 32h60v55H63Z','#efbf46'))))}
            <div class="cv3-q-original">${paid?`原價 ${n(d.original)}`:'整趟購物八折'}</div>
        </section>`;
    });
    // CAT — an eager night-market cook adds to the money card, with three real order tickets.
    replace('casinoCat',['夜市布簾掀起，招財貓廚師繫緊紅圍巾，三張錢牌訂單吊在灶台上','錢袋落入炒鍋，貓掌握緊鍋柄並向後拉，另一掌舉起加料鏟','貓廚師翻鍋，錢幣沿高拋弧線翻騰，加料鏟把30%送進同一鍋','鍋內錢幣落進出餐盤，盤面揭示本張真正所得；訂單按剩餘錢牌次數蓋完成章','貓廚師把餐盤推到玩家面前，收鏟招手；啟用時只備好接下來三張錢牌'],[1200,2450,3850,5100,5800,8200],d=>{
        const gain=d.stage==='gain',remaining=gain?Math.max(0,Number(d.remaining)||0):3;
        return `<section class="cv3 cv3-cat" data-film="casino-v3-lucky-kitchen" data-stage="${gain?'gain':'activate'}">
            <div class="cv3-c-awning"><span>招財加料所</span></div><div class="cv3-c-orders">${[0,1,2].map(i=>`<div class="cv3-c-order ${i<3-remaining?'is-done':'is-waiting'}"><span>錢牌 ${i+1}</span><b>${i<3-remaining?'完成':'待用'}</b></div>`).join('')}</div>
            ${svg('cv3-c-kitchen','0 0 800 850',p('M0 640H800V850H0Z','#b5a180')+p('M0 665H800m-800 90H800')+g('cv3-c-chef',p('M215 640 240 430h200l28 210Z','#efbf46')+p('M263 460h154l17 180H245Z','#fffdf7')+p('M257 440l76 32 72-33-16-39H275Z','#ee533c')+p('M234 285 219 190 282 224q54-25 106-1l63-44-7 114q40 57-10 101-102 65-200-5-44-50 0-104Z','#fffdf7')+p('M250 234 258 208l25 28m104-2 30-30 2 38','#efbf46')+p('M253 282h180v26H253Z','#ee533c')+p('M282 332h12m82 0h12M326 348 337 357 348 348m-35 23q24 19 48-1M245 352h35m121 0h35')+g('cv3-c-panarm',p('M253 461q-49-30-78 45l-26 25 22 27 51-33 37-22Z','#fffdf7')+p('M152 548l-99 24','none','cv3-c-panhandle')+p('M10 577q92 100 188-8Z','#171717')+p('M18 575q83 38 171-6','#9eb9a5'))+g('cv3-c-spatula',p('M421 465q49-55 72-15l-6 81-30-4 3-65-23 38Z','#fffdf7')+p('M479 495l67-144','none','cv3-c-utensil')+p('M527 355 536 293 592 310 565 367Z','#efbf46')+tx(560,338,'30%','cv3-c-add')))+g('cv3-c-seed',at(105,560,.52,sack()))+g('cv3-c-food',[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>at(105,570,.6+(i%3)*.14,`<g class="cv3-c-toss" style="--x:${130+(i*37)%280}px;--y:${-210-(i*23)%140}px;--delay:${(i%4)*.1}s">${coin()}</g>`)).join(''))+g('cv3-c-plate',p('M350 670q215-100 430 0-20 130-215 130T350 670Z','#fffdf7')+p('M385 665q180-56 360 0','none')+g('cv3-c-servetext',tx(565,688,gain?'本張實得':'錢牌加料','cv3-c-servesmall')+tx(565,754,gain?`+${n(d.amount)}`:'+30%','cv3-c-servebig'))))}
            <div class="cv3-c-remaining">${gain?`剩 ${remaining} 張錢牌`:'接下來 3 張錢牌'}<span>抽到道具，不消耗次數</span></div>
        </section>`;
    });
    global.CasinoMotionV3={kinds,reviewKinds:['casinoDouble',...kinds]};
})(window);
