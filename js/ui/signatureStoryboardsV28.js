/* Five independently directed films. Only the playback queue and drawing primitives are shared. */
(function(global){
    const m=global.SignatureMotion;if(!m||!global.SignatureMotionV27)return;
    const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const p=(d,f='none',cl='',w=5,s='#171717')=>`<path class="${cl}" d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
    const c=(x,y,r,f,cl='')=>`<circle class="${cl}" cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
    const g=(cl,a)=>`<g class="${cl}">${a}</g>`;
    const at=(x,y,s,a)=>`<g transform="translate(${x} ${y}) scale(${s})">${a}</g>`;
    const svg=(cl,box,a,extra='')=>`<svg class="${cl}" viewBox="${box}" stroke="#171717" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${a}</svg>`;
    const tx=(x,y,t,cl='')=>`<text class="${cl}" x="${x}" y="${y}" text-anchor="middle">${e(t)}</text>`;
    const limb=(d,w=12)=>p(d,'none','',w+5)+p(d,'none','',w,'#e7c59d');
    const descriptions={};
    function register(kind,beats,duration,cues,markup){
        descriptions[kind]=['入場：','蓄勢：','主動作：','揭示：','退場：'].map((s,i)=>s+beats[i]).join('。')+'。';
        m.scenes[kind]={character:true,duration,cues,markup};
        const item=global.SignatureMotionV27.registry.find(i=>i.kind===kind);
        if(item)item.description=descriptions[kind];
    }
    const wheel=(x,y,r=35)=>g('f28-wheel',c(x,y,r,'#30383c')+c(x,y,r*.68,'#c6cdbb')+p(`M${x-r*.55} ${y-r*.55}l${r*1.1} ${r*1.1}m0-${r*1.1}l-${r*1.1} ${r*1.1}`,'none','',3));
    const cycle=()=>wheel(59,160,42)+wheel(284,160,42)+p('M59 160l66-99 61 99H59ZM125 61l98-15-37 114M223 46l61 114-38-131h-32M125 61l-15-27H84','none','',7,'#6b8c82')+c(186,160,15,'#b7c2ae')+g('f28-pedal',p('M186 160l26 19m-6 0h29','none','',7));
    function motor(name){
        if(/重型/.test(name)&&global.SportMotorcycleArt)return at(-11,-52,1,global.SportMotorcycleArt.render());
        const rider=p('M140 95l33 29 34-9M151 143l-21 35 46 13','none','',14,'#2f3946')+p('M109 96l19-13 30 35-11 30-36-16Z','#efc34e')+p('M128 85V70','none','',12,'#e3b78d')+p('M101 62Q96 24 128 25q32 1 36 29l-22 21h-31Z','#fff5db')+p('M128 44l35 4-4 13-27 1Z','#6b8394');
        const hull=/水上/.test(name)?p('M18 195Q120 158 267 166l-38 37Q115 236 18 195Z','#bc6250')+p('M55 182l35-35h67l38 26M190 153l17-38 18 5','#e2c16b')
            :/狗狗肉/.test(name)?wheel(51,208,29)+wheel(234,208,29)+p('M23 186Q29 148 91 153h44l35 32 31-64h25l24 72h-79l-31 21H60Z','#97bdac')+p('M52 150h83','none','',12)+p('M204 121l-8-11h29')
            :wheel(46,208)+wheel(235,208)+p('M46 208l59-59 71 22-32 37ZM201 117l34 91','none','',9,'#bc6250')+p('M76 143h72l16 16H91Z','#d9b65f')+p('M17 173q32-24 62-3M207 172q27-19 55 4M195 117h25');
        return at(17,-30,1.22,rider+hull);
    }

    /* BICYCLE — lateral tracking, a rebellious shadow, then a wall-breaking chase. */
    register('bicycleMotor',[
        '鏡頭貼著夜街橫移，沒有騎士的綠色單車沿斑馬線滑行，街燈逐盞掠過',
        '牆面影子逐漸長出油箱與騎士；摩托車影子突然加速，原本單車急追自己的影子',
        '影子鑽入磚牆，單車前輪追上黑色輪印；整面牆向鏡頭破開，真正抽到的摩托車從破口斜衝出來',
        '低角度跟拍新車甩尾，車名沿柏油路的白色胎印印出，車型完整停留',
        '引擎再次發動，車身衝出右側，路面與街燈反向滑走'
    ],8000,[[120,1],[1400,2],[3000,5],[4400,6],[5600,3]],(d={})=>{
        const name=d.name||'重型摩托車';
        return `<section class="f28-bike-film" data-film="shadow-chase">
            ${svg('f28-bike-city','0 0 1200 900',p('M0 0H1200V900H0Z','#b6b8a4','',0)+[0,1,2,3,4].map(i=>g('f28-house',p(`M${i*270} 600V${160+(i%2)*80}h240V600Z`,i%2?'#8f9f98':'#c5c5af')+p(`M${35+i*270} 290h55v90h-55Zm100 0h55v90h-55Z`,'#dfd7ac'))).join('')+p('M0 650H1200V900H0Z','#737d77')+p('M0 806H1200','none','',12,'#e9dfbd'),'preserveAspectRatio="none"')}
            <div class="f28-bike-mural">單車<span>變摩托</span></div>
            ${svg('f28-bike-wall','0 0 600 600',p('M0 0H600V600H0Z','#a6aa96')+[80,180,280,380,480].map(y=>p(`M0 ${y}H600m-460-100v100m200-100v100m200-100v100`,'none','',3,'#77847c')).join(''))}
            ${svg('f28-bike-lamps','0 0 900 900',[90,520,850].map(x=>p(`M${x} 600V98h100v20h-92m92 0 70 480H${x-50}Z`,'#ded7ac','',4)).join(''))}
            ${svg('f28-bike-shadow','0 0 400 340',motor(name))}
            ${svg('f28-bike-racer','0 0 360 240',cycle())}
            <div class="f28-bike-scrape">追上自己！</div>
            ${svg('f28-bike-rift','0 0 600 800',p('M290 0l-43 219 86 69-115 142 92 81-70 289h146l-42-224 54-133-68-71 53-189-45-183Z','#242e2b')+g('f28-bike-bricks',[0,1,2,3,4,5].map(i=>at(70+(i%2)*360,130+i*95,1,p('M-35-19h70v38h-70Z','#a6aa96'))).join('')))}
            ${svg('f28-bike-new','0 0 400 340',motor(name))}
            <div class="f28-bike-roadpaint f28-result" data-result="bicycleMotor"><small>召喚完成 / 加入備戰區</small><strong>${e(name)}</strong><i>━━━━　━━━━</i></div>
        </section>`;
    });

    const colors={'太陽':'#d9ad5a','水星':'#a6aaa0','金星':'#ceb77a','地球':'#819eaa','火星':'#bc7560','木星':'#b89b7a','土星':'#c8b980','天王星':'#a5c4bd','海王星':'#7189ad','冥王星':'#a89d9f','北極星':'#e0d7b5'};
    function world(name){
        return (name==='太陽'?[0,1,2,3,4,5,6,7].map(i=>`<g transform="rotate(${i*45})">${p('M-13-106 0-145 13-106Z','#d9ad5a')}</g>`).join(''):'')+c(0,0,100,colors[name]||'#a6aaa0')+
            (name==='地球'?p('M-71-65l45-19 48 35-14 30 31 25-30 30-30-21-19 32-47-24-15-36ZM40 47l37-10 7 30-44 18Z','#8da47c')
            :name==='土星'?`<ellipse rx="155" ry="32" transform="rotate(-24)" fill="none" stroke="#978b65" stroke-width="19"/>`
            :name==='北極星'?p('M0-75 16-17 75 0 16 17 0 75-16 17-75 0-16-17Z','#fff7dd')
            :p('M-75-49Q0-10 76-39M-93 11Q0 57 91 23M-52 76l40-5','none','',6));
    }
    /* PLANET — a fall in depth, an intentional black pause, and a reverse eruption. */
    register('planetDeath',[
        '舊星球在遙遠上空傾斜，星光與軌道沿垂直方向被拉長，鏡頭向下追墜落的星球',
        '重力井在畫面底部打開，星球越往深處越扁長，表面裂口脫落為向下的碎屑',
        '星球與最後一點光一起落入井底，整幕停在幾乎全黑的深空；下一拍白色裂口由下往上劈開',
        '真正的新星球從裂口背後迎面衝近，鏡頭急退，星球環帶與大陸清楚展開；新名字以無框星圖字印在深空',
        '新星球向右上方遠離，留下繼承軌跡，黑幕從左右合攏'
    ],7600,[[100,1],[1700,2],[2900,5],[4300,6],[5200,3]],(d={})=>{
        const name=d.name||'火星',from=d.from||'地球';
        return `<section class="f28-planet-film" data-film="gravity-fall">
            ${svg('f28-planet-depth','0 0 600 1000',p('M0 0H600V1000H0Z','#212a36')+Array.from({length:18},(_,i)=>p(`M${23+(i*83)%560} ${40+(i*137)%800}v${8+i%4*12}`,'none','',2,'#cdcdb8'))+g('f28-gravity-rings',[0,1,2,3].map(i=>`<ellipse cx="300" cy="${670+i*60}" rx="${265-i*52}" ry="${69-i*10}" fill="none" stroke="#8d91a1" stroke-width="4"/>`).join(''))+`<ellipse cx="300" cy="850" rx="102" ry="32" fill="#101820"/>`)}
            <div class="f28-planet-obituary">${e(from)}<span>殞落</span><i>最後一道軌道</i></div>
            ${svg('f28-planet-falling','-175 -175 350 350',world(from)+p('M-68-60-19-25-38 16 14 42 7 91','none','f28-world-crack',7,'#f4e6c1'))}
            ${svg('f28-planet-fragments','0 0 600 1000',[0,1,2,3,4,5,6].map(i=>g(`f28-fall-chip f28-fall-chip-${i}`,at(190+i*37,300+i%3*70,1,p('M-14-17 16-11 19 15-20 11Z','#b2b09a')))).join(''))}
            <div class="f28-planet-silence"></div><div class="f28-planet-whitecut"></div>
            ${svg('f28-planet-born','-175 -175 350 350',world(name))}
            <div class="f28-planet-verdict f28-result" data-result="planetDeath"><small>星球死亡召喚 / 新軌道</small><strong>${e(name)}</strong><span>${e(from)} 殞落 → ${e(name)} 繼承</span><em>加入備戰區</em></div>
            <div class="f28-planet-tail"></div>
        </section>`;
    });

    const workerHead=()=>c(0,-70,35,'#e7c59d')+p('M-39-82q0-44 39-44t39 44Z','#c2ad67')+p('M-47-82h94v10h-94Z','#cbb36d')+p('M-28-66h22v19h-22Zm34 0h22v19H6ZM-6-56H6','#a9b8ae')+p('M-12-30q12 8 24 0');
    const workerBody=()=>p('M-28 56l-17 61h35L0 71l18 46h34L28 56Z','#756e54')+p('M-42 64l7-94h70l9 94Z','#a38d63')+workerHead();
    const bundle=()=>p('M-36-18h72v39h-72Z','#bc6250')+p('M-18-18v39M0-18v39m18-39v39','none','',3)+p('M-3-18q-4-34 20-37','none','',4,'#687b63');
    /* BLAST — a thrown charge, a dive and an explosion moving through the viewer's page. */
    register('blastDouble',[
        '斜角工地全景中，爆破工拉開手臂，把一束卡通炸藥越過掩體拋向對手腳邊',
        '炸藥沿拋物線落地連彈兩次；爆破工縮身撲進左側掩體，畫面底部切出雙手壓下引爆柄的極近景',
        '訊號沿地面長線奔跑，三道爆破由遠而近接連擴大，前景紙面被衝擊撕出巨大鋸齒洞，岩片越過格框',
        '真實傷害印在煙塵留下的黑色破洞中，旁邊的殘紙列出施放次數與下次基礎傷害；抵擋與閃避保留各自圖像',
        '黑洞向內收縮，警戒帶斜掃過鏡頭，爆破工從掩體後起身退場'
    ],7200,[[120,1],[1300,2],[2400,5],[3600,6],[4800,3]],(d={})=>{
        const dodged=d.outcome==='dodged',blocked=d.outcome==='blocked',damage=d.damage??10;
        return `<section class="f28-blast-film" data-film="throw-dive-detonate" data-outcome="${dodged?'dodged':blocked?'blocked':'hit'}">
            <div class="f28-blast-label">爆<span>破</span></div>
            ${svg('f28-blast-ground','0 0 600 850',p('M0 570 600 420V850H0Z','#a7a68d')+p('M0 636 600 471M0 742 600 542','none','',5,'#737e70'),'preserveAspectRatio="none"')}
            ${svg('f28-blast-yard','0 0 600 850',p('M0 444l140-21 46 171L0 644Z','#7f8b7c')+g('f28-blast-target',p('M404 421l-12 76h31l9-46 14 46h32l-20-76Z M401 420l4-73h46l5 73Z','#6e7e7b')+c(428,318,24,'#c4b390'))+g('f28-blast-shield',p('M387 336h90v105l-45 33-45-33Z','#99aaa3')+p('M431 349v106')))}
            ${svg('f28-blast-worker','-95 -150 205 290',workerBody()+g('f28-throw-arm',limb('M34-12 65-49 57-79'))+limb('M-34-12-62 21-22 29'))}
            ${svg('f28-blast-charge','-65 -70 130 135',bundle())}
            ${svg('f28-blast-cable','0 0 600 850',p('M70 684q50 49 87-12t94-50 65-60 70-48l49-23','none','',8,'#566a57')+p('M70 684q50 49 87-12t94-50 65-60 70-48l49-23','none','f28-blast-signal',5,'#f3cb65'))}
            ${svg('f28-blast-trigger','0 0 600 230',p('M0 0H600V230H0Z','#7b8b7b')+p('M198 140h201v90H198Z','#a48b63')+g('f28-trigger-bar',p('M281 141V69h24v72Z','#a9b6a6')+p('M228 67h135','none','',21)+limb('M126 0l64 49 77 20M463 0l-63 45-74 24',27)))}
            ${svg('f28-blast-chain','0 0 600 850',[0,1,2].map(i=>g(`f28-blast-cloud f28-blast-cloud-${i}`,at(428-i*75,475+i*80,.5+i*.55,p('M-80 39q-56-49-20-72-30-59 20-66 8-58 54-29 42-40 66 9 66-6 53 54 48 38-1 67Z',i===1?'#d6a451':'#e8d5a8')))).join('')+g('f28-blast-debris',p('M96 454l-41-45 36-24 38 46Z M513 518l42-40 31 33-43 39Z M309 290l-12-55 38-7 16 54Z','#7a887c')))}
            <div class="f28-blast-verdict f28-result" data-result="blastDouble"><small>${dodged?'對手閃避':blocked?'傷害被抵擋':'造成傷害'}</small><strong>${dodged?'閃':blocked?'擋':e(damage)}</strong><em>${dodged?'攻勢從身旁掠過':blocked?'防線承受衝擊':`造成 ${e(damage)} 傷害`}</em></div>
            <div class="f28-blast-next f28-result"><span>第 ${e(d.count??1)} 次爆破</span><b>${e(d.baseDamage??10)} → ${e(d.nextDamage??20)}</b><small>下次基礎 ${e(d.nextDamage??20)}</small></div>
            <div class="f28-blast-tape"></div>
        </section>`;
    });

    function ninja(pose='stand'){
        return p(pose==='lunge'?'M-25 51-77 94h-25v16h58L0 68l44 42h40V94H62L25 51Z':'M-27 51l-19 58h29L0 69l24 40h31L27 51Z','#475d69')+
            p('M-41 54l6-87h70l9 87Z','#859a7d')+p('M-30-10h21v30h-21Zm39 0h21v30H9Z','#a9b79a')+c(0,-75,34,'#e7c59d')+
            p('M-37-87l-5-24 18 2-1-27 23 15 18-22 9 29 24-3-12 32Z','#c1c9c6')+p('M-34-102l70 11-3 20-70-11Z','#596c75')+
            p('M-33-68l32 7 34-7-7 31h-49Z','#38464e')+p('M13-68h11','none','',5,'#bc6250')+
            (pose==='lunge'?limb('M30-14 68-44 111-48')+limb('M-30-14-15 13 39-26'):limb('M-31-14-47 12-20 26')+limb('M30-14 52-46 24-62'));
    }
    const iris=()=>c(0,0,91,'#bc6250')+c(0,0,30,'#171717')+[0,1,2].map(i=>`<g transform="rotate(${i*120})">${p('M-5-69q43-12 30 24-29 10-30-24Z','#171717')}</g>`).join('');
    /* COPY — the eye is a camera: reflection, frozen time strips, then a reproduced cast. */
    register('momentCopy',[
        '摳屎不累站在墨黑街角，抬手把護額往上推，鏡頭沿灰白刺髮直接推近那隻紅眼',
        '真正的對手角色映在虹膜，三次施術時間取樣在狹長橫切格裡先後停住，紅色眼紋沿記憶畫面展開',
        '鏡頭一頭穿進瞳孔；黑暗裡三道殘像依照同一個動作走位，最後合回弓步施術的摳屎不累',
        '摳屎不累伸出手，剛才記住的動作以紅墨線重新劃出；真實複製技能沿線寫滿畫面，來源與取得者清楚列出',
        '人物收指，紅墨筆畫從技能名回收到眼裡，時間格合為一條黑線'
    ],8300,[[120,1],[1800,2],[3100,5],[4600,6],[5900,3]],(d={})=>`
        <section class="f28-copy-film" data-film="iris-memory">
            <div class="f28-copy-title">寫輪眼<small>摳屎不累</small></div>
            ${svg('f28-copy-watcher','-120 -160 240 300',ninja())}
            ${svg('f28-copy-eye','0 0 800 420',p('M0 0H800V420H0Z','#c1c9c6')+p('M0 90 800 37V335L0 402Z','#e7c59d')+p('M54 230Q396 12 749 190 410 408 54 230Z','#fffdf7')+at(408,205,1,iris())+g('f28-copy-headband',p('M0 18 800 0v144L0 205Z','#596c75')+p('M115 27 653 0v92L115 150Z','#bac5bf')+p('M367 45l50 21-58 26','none','',8))+p('M0 363 800 292v128H0Z','#38464e'))}
            ${svg('f28-copy-reflections','0 0 600 600',[0,1,2].map(i=>g(`f28-copy-memory f28-copy-memory-${i}`,p(`M12 ${45+i*173}l570-25v146l-570 24Z`,i%2?'#a79583':'#d4c4aa')+`<g transform="translate(${i*12} 0) rotate(${(i-1)*7} 310 ${140+i*173})">${global.CharacterArt?.figure?.(d.source||'戰士',{x:310,y:140+i*173,scale:.45})||at(310,159+i*173,.47,ninja(i===2?'lunge':'stand'))}</g>`+p(`M52 ${97+i*173}h105m-105 20h74`,'none','',5,'#7f7770'))).join(''))}
            <div class="f28-copy-pupil"></div>
            ${svg('f28-copy-afterimages','0 0 600 850',[0,1,2].map(i=>g(`f28-copy-echo f28-copy-echo-${i}`,at(110+i*148,430-i*34,.9,ninja('lunge')))).join(''))}
            ${svg('f28-copy-cast','0 0 600 850',at(330,520,1.3,ninja('lunge'))+g('f28-copy-recast',p('M474 459Q710 130 245 161 55 197 94 366','none','',18,'#bc6250')+p('M440 481Q630 274 238 288 92 293 50 459','none','',8,'#d6b38a')))}
            <div class="f28-copy-verdict f28-result" data-result="momentCopy"><small>看見。記住。重現。</small><strong>${e(d.skill||'技能')}</strong><b>複製成功</b><span>${e(d.source||'對手')} → ${e(d.target||'摳屎不累')}</span></div>
        </section>`);

    const leaf=(x,y,s=1)=>at(x,y,s,p('M-20 13q-15-38 35-43 16 39-35 43Z','#8da47c')+p('M-23 22 13-24','none','',3,'#4c6553'));
    const shaker=()=>p('M-67-116H67L48 112Q0 141-48 112Z','#e0d8bd')+p('M-73-125H73v19H-73Z','#819e93')+p('M-54-52H54L39 95Q0 117-39 95Z','#b28c50')+leaf(-15,23,.8)+leaf(20,55,.6)+p('M-34-75l20 7m27-6 20-2','none','',4,'#fff8de');
    /* TEA — hand-to-hand shaker choreography, overhead vortex, then a cup-front reveal. */
    register('tea',[
        '茶店布簾打開，左右兩隻手把茶葉與冰塊拋進透明雪克杯，杯身在空中接住材料',
        '左手把雪克杯拋給右手，再反向拋回；雪克杯在兩手間旋轉三拍，琥珀茶湯撞出斜向水線',
        '鏡頭切成正上方，旋茶佔滿圓形杯口；茶葉沿漩渦捲進中央，整個圓口向下翻成正面的手搖杯',
        '杯底重重落在櫃台，封膜壓上、吸管穿入，真實茶角色與茶名出現在杯身標籤，店內收據同步列出本次抽取結果',
        '手搖杯被推到鏡頭前，收據捲起，茶店布簾左右闔上'
    ],7900,[[120,1],[1500,2],[2700,5],[4300,6],[5500,3]],(d={})=>{
        const name=d.name||'梅子綠茶',art=global.CharacterArt?.markup?.({name})||'';
        return `<section class="f28-tea-film" data-film="shaker-service">
            <div class="f28-tea-shop"><i></i><i></i><i></i><i></i></div>
            <div class="f28-tea-awning">一杯新角色<span>抽茶</span></div>
            ${svg('f28-tea-hands','0 0 600 850',limb('M0 470 102 413 195 426',32)+limb('M600 227 517 267 435 255',32)+p('M192 420l39-19m-39 19 41 10M436 253l-40-20m40 20-42 15','none','',13,'#e7c59d'))}
            ${svg('f28-tea-shaker','-100 -160 200 320',shaker())}
            ${svg('f28-tea-ingredients','0 0 600 850',g('f28-tea-leaves',leaf(154,232)+leaf(217,176,.8)+leaf(338,151,.7))+g('f28-tea-ice',p('M381 131l35-12 12 35-35 12ZM434 176l29 8-8 30-30-9Z','#d8e3d9')))}
            ${svg('f28-tea-overhead','0 0 600 600',p('M0 0H600V600H0Z','#8fa18b')+c(300,300,242,'#ded5b9')+c(300,300,218,'#b58f50')+g('f28-tea-whirl',p('M113 300Q106 71 347 114 527 161 470 375 400 527 210 447 99 369 229 242 342 153 378 286 381 374 296 354 235 337 292 294','none','',18,'#dfc692')+leaf(150,242,1.2)+leaf(417,280,1.3)+leaf(247,447)))}
            <div class="f28-tea-counter"></div>
            ${svg('f28-tea-cup','0 0 600 700',p('M145 166H455L407 610Q300 650 193 610Z','#e0d8ba')+p('M163 214H437L395 588Q300 620 205 588Z','#b38d50')+
                g('f28-tea-film-lid',p('M137 152H463v26H137Z','#e9ddaf')+p('M153 159H447','none','',4,'#8d9f80'))+
                g('f28-tea-straw',p('M344 336 372 48h24l-28 288Z','#7b9181'))+
                g('f28-tea-label',p('M190 266H410V503H190Z','#fffdf7')+(art?`<foreignObject x="196" y="270" width="208" height="185"><div xmlns="http://www.w3.org/1999/xhtml" class="f28-cup-portrait">${art}</div></foreignObject>`:leaf(300,360,2))+tx(300,487,name,'f28-cup-name')))}
            <div class="f28-tea-receipt f28-result" data-result="tea"><small>本次抽茶</small><strong>${e(name)}</strong><span>1 杯角色</span><b>加入備戰區</b><i>謝謝光臨</i></div>
            <div class="f28-tea-curtain curtain-left"></div><div class="f28-tea-curtain curtain-right"></div>
        </section>`;
    });
    global.SignatureMotionV28={descriptions,kinds:Object.keys(descriptions)};
})(window);
