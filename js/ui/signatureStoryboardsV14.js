/* Fifth review pass: individually drawn comic actions. Shared code schedules beats only. */
(function (global) {
    const motion = global.SignatureMotion;
    if (!motion) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const registry = global.SignatureMotionV10?.registry || [];
    const descriptions = {};
    const txt = (x,y,value,cls='') => `<text class="${cls}" x="${x}" y="${y}">${esc(value)}</text>`;
    const card = (x,y,value,cls='') => `<g class="s14-card ${cls}"><rect x="${x}" y="${y}" width="104" height="134" rx="6"/>${txt(x+52,y+76,value,'s14-card-name')}</g>`;
    const person = (x,y,cls='') => `<g class="${cls}"><g class="s14-person" transform="translate(${x} ${y})">
        <path class="s14-leg left" d="M-20 37 L-4 43 L-15 79 L-37 84 L-36 72Z"/><path class="s14-leg right" d="M2 43 L21 36 L39 73 L31 85 L15 73Z"/>
        <path class="s14-arm left" d="M-21 -9 Q-39 -4 -43 22 L-30 30 L-12 9Z"/><path class="s14-arm right" d="M21 -9 Q40 -6 44 19 L29 29 L10 8Z"/>
        <path class="s14-body" d="M-21 -15 Q0 -25 22 -15 L28 43 Q0 55 -27 43Z"/>
        <path class="s14-neck" d="M-8 -23 V-13 H8 V-23Z"/><circle class="s14-face" cx="0" cy="-40" r="23"/>
        <path class="s14-hair" d="M-22 -44 Q-23 -69 3 -64 Q24 -61 22 -43 L10 -52 L-2 -47 L-16 -51Z"/>
        <path class="s14-eyes" d="M-11 -39 H-5 M6 -39 H12"/>
    </g></g>`;
    const effects = {
        basketball:'唰！',heroShop:'鏘！',heroShoes:'咻！',demonPeck:'啄！',probabilityPassive:'喀！',ordinary:'平！',soccerKick:'砰！',
        momentSleepWake:'撕啦！',momentReplace:'換！',v10ZhouPassive:'呼！',v10ZhouCall:'援軍！',v10Royal:'鏗！',v10Snipe:'砰！',
        v10ChefCook:'掀！',v10ChefServe:'啪！',v10IceLast:'破！',v10FistPassive:'鐺！',v10GalileoFar:'折返！',
        v10SunStorm:'轟！',v10SunFlare:'閃！',v10Steal:'得手！',v10LiDrink:'乾杯！',v10LiPoem:'吟！',
        v10OppenDeath:'臨界！',v10Eggplant:'變！',v10LiReturn:'重來！',machine:'合體！',v10PhoenixFlame:'焰！',v10TeaDraw:'嘩！'
    };
    const resultTags = {
        basketball:'終場記分板',heroShop:'冒險商店收據',heroShoes:'終點判定',demonPeck:'魔穢獻祭',probabilityPassive:'生死判定',
        ordinary:'標準化檢驗',soccerKick:'射門紀錄',momentSleepWake:'晨間甦醒',momentReplace:'命運名冊',
        v10ZhouPassive:'赤壁防線',v10ZhouCall:'援軍戰報',v10Royal:'皇室敕令',v10Snipe:'命中確認',
        v10ChefCook:'出餐完成',v10ChefServe:'料理傷害',v10IceLast:'最後一擊',v10FistPassive:'拳館紀錄',
        v10GalileoFar:'天文觀測報告',v10SunStorm:'磁暴警報',v10SunFlare:'日冕觀測',v10Steal:'贓物清單',
        v10LiDrink:'酒肆勝負',v10LiPoem:'詩卷落款',v10OppenDeath:'機密實驗報告',v10Eggplant:'變身揭牌',
        v10LiReturn:'舞台安可',machine:'合體出擊',v10PhoenixFlame:'火羽護盾',v10TeaDraw:'茶單'
    };
    const rhythms = {
        basketball:[170,950,2450,4550],heroShop:[260,1270,2850,5250],heroShoes:[200,820,2450,4550],demonPeck:[400,1500,3350,5800],
        probabilityPassive:[230,1380,2890,5300],ordinary:[250,1230,2900,5300],soccerKick:[160,850,2400,4500],
        momentSleepWake:[450,1680,3300,5750],momentReplace:[420,1450,3350,5900],v10ZhouPassive:[260,1220,2900,5300],
        v10ZhouCall:[280,1510,3600,6100],v10Royal:[390,1530,3360,5800],v10Snipe:[600,2020,3780,6500],
        v10ChefCook:[230,1260,2870,5350],v10ChefServe:[140,820,2530,4700],v10IceLast:[320,1370,3260,5700],
        v10FistPassive:[300,1370,3250,5750],v10GalileoFar:[360,1570,3440,5950],v10SunStorm:[360,1510,3420,6000],
        v10SunFlare:[320,1460,3230,5700],v10Steal:[480,1740,3580,6200],v10LiDrink:[270,1330,3040,5600],
        v10LiPoem:[480,1780,3650,6250],v10OppenDeath:[500,1890,3820,6600],v10Eggplant:[300,1410,3320,5800],
        v10LiReturn:[470,1760,3680,6450],machine:[350,1480,3450,6150],v10PhoenixFlame:[270,1250,3130,5650],v10TeaDraw:[420,1700,3700,6450]
    };
    // Each scene now cuts between a close-up, its own preparation prop and the
    // full action. The labels are shot directions, not generic phase names.
    const shots = {
        basketball:['切入禁區','籃框封死'],heroShop:['推開店門','抽屜選物'],heroShoes:['綁緊鞋帶','飛箭追來'],demonPeck:['王座陰影','鎖定魔穢'],
        probabilityPassive:['硬幣落桌','生死分岔'],ordinary:['舊卡入框','尺規下壓'],soccerKick:['罰球點','門將預判'],
        momentSleepWake:['夢頁未醒','鬧鐘將響'],momentReplace:['兩方舊卡','命運指針'],v10ZhouPassive:['赤壁相望','箭越江面'],
        v10ZhouCall:['船首火令','烽台回應'],v10Royal:['踏上紅毯','權杖敲地'],v10Snipe:['子彈入膛','鏡片鎖定'],
        v10ChefCook:['食材落鍋','爐火升高'],v10ChefServe:['端上餐盤','力量刻度'],v10IceLast:['退路崩落','只剩一滴'],
        v10FistPassive:['拳館入場','爆擊刻度'],v10GalileoFar:['天文台開頂','鏡中彈道'],v10SunStorm:['黑子相連','磁弧蓄勢'],
        v10SunFlare:['日食黑盤','日冕鼓起'],v10Steal:['敵方備戰櫃','萬能鑰匙'],v10LiDrink:['酒肆舉杯','命中或失手'],
        v10LiPoem:['宣紙展開','筆尖懸停'],v10OppenDeath:['計畫檔案','三道效果門'],v10Eggplant:['茄子躍起','目標投影'],
        v10LiReturn:['現代舞台','唱片倒轉'],machine:['三機分格','機庫召集令'],v10PhoenixFlame:['尾羽展翼','火矢蓄能'],
        v10TeaDraw:['大吉嶺茶罐','壺嘴對杯']
    };
    function add(kind, title, description, draw, result, sample = {}, pace = [280, 1350, 3150, 5350]) {
        if (!motion.scenes[kind]) throw new Error(`Missing signature scene: ${kind}`);
        descriptions[kind] = `${title}｜${description}`;
        const entry = registry.find(item => item.kind === kind);
        if (entry) entry.description = description;
        const beats = rhythms[kind] || pace;
        motion.scenes[kind] = {
            character: true, duration: beats[3], cues: [[beats[0],1],[beats[1],2],[beats[2],3]],
            markup(input = {}) {
                const d = {...sample,...(entry?.data || {}),...input};
                const failed = d.fatal || d.success === false || /失敗|落空|失手|空手|未命中/.test(d.result || d.name || '');
                const art = draw(d);
                const [first, second] = shots[kind] || ['登場', '蓄勢'];
                return `<div class="s14-stage s16-comic s14-${kind}${failed ? ' s14-failed' : ''}">
                    <div class="s14-inkdots"></div><div class="s14-speed"></div>
                    <header class="s14-header"><small>NEONCARD / 墨線分鏡</small><strong>${esc(title)}</strong></header>
                    <div class="s16-strip" aria-hidden="true">
                        <div class="s16-shot s16-shot-entry"><span>01 · ${esc(first)}</span><svg class="s14-art" viewBox="0 0 400 420">${art}</svg></div>
                        <div class="s16-shot s16-shot-prep"><span>02 · ${esc(second)}</span><svg class="s14-art" viewBox="0 0 400 420">${art}</svg></div>
                    </div>
                    <div class="s14-panel"><div class="s14-panel-noise"></div><div class="s14-panel-corner">03 / ${esc(effects[kind] || '出手！')}</div>
                        <svg class="s14-art" viewBox="0 0 400 420" role="img" aria-label="${esc(title)}分鏡">${art}</svg>
                    </div><div class="s14-impact-word">${effects[kind] || '砰！'}</div>
                    <div class="s14-result"><small>${esc(resultTags[kind] || '結果揭示')}</small><strong>${esc(typeof result === 'function' ? result(d) : result)}</strong></div>
                </div>`;
            }
        };
    }
    add('basketball','堯冥・打籃球','入場：球場地板從腳下翻起，堯冥運球切入。蓄勢：防守者封住籃框，球在指尖短暫停住。主動作：從防守者身側穿越、反手上籃，球擦板入網。揭示：30 傷害與籃球加入備戰區。退場：球網晃動，堯冥滑出底線。',d=>`
        <path class="s14-base" d="M18 338 H380 M47 363 Q200 257 353 363 M67 275 H333"/>
        ${person(76,206,'s14-entry y14-player')}${person(270,201,'s14-prep y14-guard')}
        <g class="s14-action y14-ball"><circle cx="160" cy="270" r="26"/><path d="M136 264 Q161 269 185 275 M159 245 Q151 272 161 294"/></g>
        <path class="s14-action y14-arc" d="M157 277 Q247 60 315 206"/><path class="s14-base y14-rim" d="M304 130 H379 V217 H303 M289 211 H350 L330 265 H310Z"/>
        <g class="s14-proof">${card(266,266,d.name || '籃球','y14-prize')}${txt(36,106,'唰！','s14-sfx')}</g>`,d=>`30 傷害・${d.name || '籃球'}加入備戰區`,{name:'籃球'});
    add('heroShop','勇者・商店','入場：勇者推開雜貨店木門。蓄勢：店主在三個抽屜間轉動鑰匙。主動作：選中的抽屜彈出裝備，勇者接住。揭示：實際取得的劍、盾或鞋。退場：收據蓋章，店門關上。',d=>`
        <path class="s14-base" d="M39 94 H360 V334 H39Z M43 138 H357 M122 139 V331 M234 139 V331"/>
        ${txt(70,125,'冒險商店','s14-label')}${person(64,218,'s14-entry hs14-hero')}
        <g class="s14-prep hs14-drawers"><rect x="135" y="175" width="70" height="66"/><rect x="245" y="175" width="70" height="66"/>${txt(151,214,'劍')}${txt(263,214,'盾')}${txt(252,301,'鞋')}</g>
        <g class="s14-action hs14-pick"><path d="M178 250 L116 254 M126 240 L111 254 L128 266"/>${card(163,202,d.name || '裝備')}</g>
        <g class="s14-proof">${txt(73,324,'已付款','s14-stamp')}</g>`,d=>`勇者取得 ${d.name || '裝備'}`,{name:'劍'});
    add('heroShoes','勇者・跑步','入場：鞋帶被拉緊，跑道起點亮燈。蓄勢：追擊飛箭鎖定勇者。主動作：勇者急停變向、滑過箭下方再衝過終點。揭示：閃避率 +5%。退場：飛箭插進空跑道。',()=>`
        <path class="s14-base" d="M26 345 H381 M26 372 H381 M323 290 V391 M331 290 V391"/>
        <g class="s14-entry hr14-laces"><path d="M60 185 L133 222 L95 263 L45 222Z M73 204 L115 238 M113 202 L72 244"/></g>
        <path class="s14-prep hr14-arrow" d="M20 284 H178 M158 268 L178 284 L158 301"/>
        <g class="s14-action hr14-runner">${person(183,210)}<path d="M155 285 Q184 307 223 278"/></g>
        <g class="s14-proof">${txt(234,131,'MISS!','s14-sfx')}${txt(235,173,'+5% 閃避','s14-label')}</g>`, '閃避率 +5%');
    add('demonPeck','魔王・啄食','入場：魔王的影子遮住成群魔穢。蓄勢：王冠變成尖喙，鎖定祭品。主動作：黑影連續啄掉魔穢，血色光滴回流心口。揭示：實際消耗數與回復生命。退場：黑影縮回王冠。',d=>`
        <path class="s14-base dp14-throne" d="M69 295 L44 118 L88 149 L123 79 L160 153 L204 116 L184 299Z"/>
        ${person(125,193,'s14-entry dp14-king')}
        <g class="s14-prep dp14-minions"><circle cx="277" cy="231" r="25"/><circle cx="333" cy="259" r="22"/><circle cx="259" cy="302" r="18"/></g>
        <g class="s14-action dp14-beak"><path d="M175 119 Q240 87 295 162 L225 181 L204 220Z"/><path d="M248 181 L321 213 L235 210Z"/></g>
        <path class="s14-action dp14-flow" d="M301 245 Q244 165 139 219"/>
        <g class="s14-proof">${txt(222,125,`×${d.count ?? '?'}`,'s14-sfx')}</g>`,d=>`消耗 ${d.count ?? '?'} 魔穢・HP +${d.heal ?? '?'}`,{count:2,heal:30});
    add('probabilityPassive','概率學・概率','入場：一枚硬幣落在生死分岔的棋盤。蓄勢：機率門依本次數值收窄。主動作：硬幣沿斜坡滾入存活或死亡出口。揭示：本次機率與實際生死判定。退場：分岔門關閉。',d=>`
        <path class="s14-base" d="M52 112 H350 V320 H52Z M199 137 V235 L115 290 M199 235 L283 290"/>
        <g class="s14-entry pp14-coin"><circle cx="196" cy="116" r="27"/>${txt(188,124,'%')}</g>
        <g class="s14-prep">${txt(132,191,`${d.chance ?? '?'}%`,'s14-number')}<path d="M89 292 H161 M238 292 H310"/></g>
        <g class="s14-action pp14-roll"><circle cx="199" cy="234" r="22"/><path d="M183 234 H215"/></g>
        <g class="s14-proof">${txt(78,333,'存活','s14-label')}${txt(245,333,'死亡','s14-label')}${txt(d.fatal ? 258 : 93,263,'✓','s14-sfx')}</g>`,d=>`${d.chance ?? '?'}% 判定・${d.fatal ? '死亡' : '存活'}`,{chance:35,fatal:false});
    add('ordinary','一般・你也是很一般','入場：敵方華麗角色站上展示台。蓄勢：一般拉下標準化測量尺。主動作：多餘的輪廓被尺規刮去，角色壓成素面卡。揭示：實際原角色變一般般，HP／ATK 變為 1。退場：素面卡滑回備戰區。',d=>`
        <path class="s14-base" d="M42 321 H363 M75 300 V132 H214 V300 M219 174 H349 V300"/>
        <g class="s14-entry od14-original">${card(92,149,d.from || '對手')}<path d="M80 164 L96 122 L113 148 M163 144 L189 113 L200 154"/></g>
        <g class="s14-prep od14-ruler"><rect x="213" y="103" width="36" height="218"/>${txt(251,136,'1')}${txt(251,194,'1')}</g>
        <g class="s14-action od14-press"><path d="M116 278 H307 M116 292 H307"/>${txt(125,265,'平！','s14-sfx')}</g>
        <g class="s14-proof od14-plain">${card(248,166,'一般般')}${txt(256,319,'HP 1  ATK 1','s14-small')}</g>`,d=>`${d.from || '目標'} → ${d.name || '一般般'}・HP 1 / ATK 1`,{from:'魔眼',name:'一般般'});
    add('soccerKick','足球・踢足球','入場：裁判哨響，足球放上罰球點。蓄勢：門將向左預判，踢球者站在球後。主動作：球繞過門將踢進右下角並擊中敵牌。揭示：目標每回合持續傷害。退場：球停在網內。',d=>`
        <path class="s14-base" d="M31 327 H370 M257 122 H368 V307 H257Z M257 184 H368 M288 122 V308 M337 122 V308"/>
        ${person(96,196,'s14-entry sk14-kicker')}
        <g class="s14-prep sk14-keeper">${person(287,171)}</g>
        <path class="s14-action sk14-curve" d="M159 283 Q210 145 284 218 Q332 248 348 284"/>
        <g class="s14-action sk14-ball"><circle cx="160" cy="283" r="23"/><path d="M153 272 L170 277 L164 294 L147 289Z"/></g>
        <g class="s14-proof">${txt(247,343,`${d.target || '對手'} -${d.damage ?? 5}/回合`,'s14-small')}</g>`,d=>`${d.target || '對手'}每回合 -${d.damage ?? 5}`,{target:'對手',damage:5});
    add('momentSleepWake','神益州・晚安（甦醒）','入場：夢境中的角色仍被夜色包住。蓄勢：鬧鐘指針接近晨間刻度。主動作：角色親手撕開黑色夢頁，陽光從裂口湧出。揭示：實際甦醒角色可再次行動。退場：夢頁被晨風吹走。',d=>`
        <path class="s14-base sw14-night" d="M28 88 H370 V336 H28Z"/>
        <g class="s14-entry">${person(201,203,'sw14-sleeper')}${txt(278,150,'Z z z','s14-label')}</g>
        <g class="s14-prep sw14-clock"><circle cx="318" cy="253" r="47"/><path d="M318 253 V217 M318 253 L344 265"/></g>
        <g class="s14-action sw14-tear"><path d="M30 100 L203 181 L176 224 L370 328 M41 338 L185 225 L230 205 L364 91"/></g>
        <g class="s14-proof">${txt(68,154,'早安！','s14-sfx')}</g>`,d=>`${d.character || '角色'}甦醒・恢復行動`,{character:'魔眼'});
    add('momentReplace','不平凡・註定平凡','入場：兩位玩家各有一條獨立命運軌。蓄勢：指針分別指向兩張舊角色。主動作：兩軌交錯，各自抽走舊卡並落下新卡。揭示：逐一列出真實替換對照。退場：兩條軌道收回命運書。',d=>`
        <path class="s14-base" d="M26 105 H373 V331 H26Z M26 218 H373 M192 105 V331"/>
        ${card(51,135,d.changes?.[0]?.from || '舊角色','s14-entry')}${card(239,135,d.changes?.[1]?.from || '舊角色','s14-entry')}
        <g class="s14-prep"><path d="M107 117 V137 M294 117 V137"/>${txt(54,83,d.changes?.[0]?.player || '玩家1','s14-small')}${txt(252,83,d.changes?.[1]?.player || '玩家2','s14-small')}</g>
        <g class="s14-action"><path d="M130 281 Q201 355 269 279 M268 139 Q201 66 130 139"/></g>
        <g class="s14-proof">${card(51,228,d.changes?.[0]?.to || '新角色')}${card(239,228,d.changes?.[1]?.to || '新角色')}</g>`,d=>(d.changes || []).map(c=>`${c.player}：${c.from}→${c.to}`).join('；') || '角色替換完成',{changes:[{player:'玩家1',from:'戰士',to:'魔眼'},{player:'玩家2',from:'勇者',to:'灰塵'}]});
    add('v10ZhouPassive','周瑜・既生瑜何生亮','入場：赤壁兩岸，周瑜與對岸軍旗相望。蓄勢：敵箭越過江面。主動作：周瑜以羽扇捲起江風使箭偏航，餘波化成屏障。揭示：閃避與減傷各 15%。退場：水霧遮住兩岸。',()=>`
        <path class="s14-base" d="M20 333 Q90 314 155 331 Q224 352 290 323 Q350 301 380 325 M13 361 Q88 341 161 363 Q229 379 290 350 Q352 337 390 354"/>
        ${person(95,181,'s14-entry zp14-zhou')}${txt(302,188,'亮','s14-prep s14-label')}
        <path class="s14-prep zp14-arrow" d="M353 232 H174 M191 218 L174 232 L191 245"/>
        <g class="s14-action zp14-fan"><path d="M117 218 Q157 111 232 174 Q224 236 117 218Z M117 218 L190 143 M117 218 L220 174"/></g>
        <g class="s14-proof">${txt(213,265,'閃 15%','s14-small')}${txt(215,299,'減 15%','s14-small')}</g>`, '閃避 15%・減傷 15%');
    add('v10ZhouCall','周瑜・呼喚','入場：周瑜在船首點燃火令。蓄勢：三座江上烽台依序回應。主動作：黃蓋的戰船從遠處逆流切開畫格。揭示：黃蓋加入備戰區。退場：船尾浪花蓋過烽火。',d=>`
        <path class="s14-base" d="M8 304 H390 M20 335 Q180 315 383 333 M33 367 Q205 348 373 368"/>
        <g class="s14-entry"><path d="M44 266 L80 161 L111 266Z M155 243 L181 178 L205 243Z M268 233 L288 190 L309 233Z"/></g>
        <g class="s14-prep">${txt(72,150,'火','s14-sfx')}${txt(180,173,'火','s14-sfx')}${txt(282,183,'火','s14-sfx')}</g>
        <g class="s14-action zc14-ship"><path d="M118 259 H354 L318 321 H152Z M219 256 V101 L310 180 H220Z"/>${txt(247,275,d.name || '黃蓋','s14-label')}</g>
        <g class="s14-proof">${txt(40,115,'援軍到！','s14-sfx')}</g>`,d=>`${d.name || '黃蓋'}加入備戰區`,{name:'黃蓋'});
    add('v10Royal','英國紳士・皇室','入場：宮廷走廊的紅毯向遠處延伸。蓄勢：王室護衛以權杖敲地，地面徽章點亮。主動作：來襲傷害撞上拱形護壁，碎成金幣回流生命。揭示：下一次免傷與 80% 最大生命轉化。退場：護壁留下一枚王冠印。',()=>`
        <path class="s14-base" d="M29 330 L177 132 H224 L373 330 M55 328 H350 M180 131 V75 H220 V131"/>
        ${person(204,193,'s14-entry ry14-guard')}
        <g class="s14-prep ry14-cane"><path d="M236 155 V314 M220 154 Q234 136 249 153"/></g>
        <path class="s14-action ry14-barrier" d="M90 304 Q91 104 201 92 Q310 104 311 304Z"/>
        <path class="s14-action ry14-hit" d="M24 214 H130 M111 196 L130 214 L111 231"/>
        <g class="s14-proof">${txt(168,125,'♛','s14-sfx')}${txt(240,343,'80% → MAX HP','s14-small')}</g>`, '下一次免傷・其中 80% 轉為最大生命');
    add('v10Snipe','赫特・狙擊','入場：子彈被手指推進彈匣。蓄勢：瞄準鏡先對焦敵牌的移動路徑。主動作：鏡頭跟隨子彈從槍口穿越畫格，命中目標中心。揭示：50 傷害與實際目標。退場：彈殼落地。',d=>`
        <path class="s14-base" d="M23 101 H374 V337 H23Z M159 101 V337 M23 220 H374"/>
        <g class="s14-entry sn14-rifle"><path d="M43 218 H181 L221 196 H256 V226 H214 L179 245 H43Z"/></g>
        <g class="s14-prep sn14-scope"><circle cx="296" cy="197" r="76"/><path d="M296 112 V282 M208 197 H382"/></g>
        <g class="s14-action sn14-shot"><path d="M148 215 H344 M325 202 L344 215 L325 228"/><circle cx="317" cy="216" r="11"/></g>
        <g class="s14-proof">${txt(207,328,d.target || '對手','s14-label')}${txt(52,161,'砰！','s14-sfx')}</g>`,d=>`${d.target || '對手'}受到 50 傷害`,{target:'對手'});
    add('v10ChefCook','廚師・煮','入場：主廚挑選食材投入空鍋。蓄勢：三味食材在鍋中翻滾，火焰升高。主動作：主廚掀蓋，熱氣凝成一張食物牌。揭示：食物資源 +1。退場：鍋蓋落回原位。',()=>`
        <path class="s14-base" d="M45 310 H361 M95 311 L111 355 H291 L308 311"/>
        <g class="s14-entry ck14-food"><circle cx="104" cy="118" r="20"/><circle cx="177" cy="101" r="20"/><circle cx="251" cy="118" r="20"/></g>
        <g class="s14-prep ck14-pot"><path d="M88 205 H312 L283 309 H119Z M80 198 H318"/></g>
        <g class="s14-action ck14-lid"><path d="M98 184 Q200 135 302 184Z M184 155 H217"/><path d="M154 147 Q143 100 163 79 M200 140 Q190 92 209 70 M244 146 Q232 100 252 79"/></g>
        <g class="s14-proof">${card(243,199,'食物')}${txt(70,171,'香！','s14-sfx')}</g>`, '食物資源 +1');
    add('v10ChefServe','廚師・吃我的食物啦','入場：主廚把堆滿料理的托盤端上桌。蓄勢：餐桌刻度量出食物數量與 ATK。主動作：主廚掀桌把整盤料理甩向對手。揭示：食物數量 × ATK 的傷害。退場：空盤在桌面旋轉停下。',d=>`
        <path class="s14-base" d="M27 314 H374 M65 315 L51 365 M335 315 L350 365"/>
        <g class="s14-entry sv14-platter"><ellipse cx="113" cy="232" rx="79" ry="26"/><path d="M46 225 Q49 125 113 119 Q178 126 180 225Z"/></g>
        <g class="s14-prep">${txt(55,116,'食物 × ATK','s14-label')}${person(291,191,'sv14-target')}</g>
        <g class="s14-action sv14-food"><circle cx="124" cy="164" r="25"/><circle cx="165" cy="155" r="20"/><circle cx="135" cy="203" r="18"/><path d="M177 187 Q231 122 286 203"/></g>
        <g class="s14-proof">${txt(262,273,'啪！','s14-sfx')}${txt(241,304,d.target || '對手','s14-small')}</g>`, '食物數量 × ATK 傷害', {target:'對手'});
    add('v10IceLast','冰淇淋・破釜沉舟','入場：冰淇淋站在融化的杯沿，身後退路崩落。蓄勢：生命量尺只剩最後一格。主動作：冰淇淋把碎杯化成冰刃推向敵方。揭示：HP 降至 1，失去生命的 60% 轉傷害。退場：冰刃融成一道水線。',()=>`
        <path class="s14-base" d="M21 335 H377 M69 252 L103 350 H226 L257 252"/>
        <g class="s14-entry ic14-scoop"><circle cx="166" cy="196" r="74"/><path d="M107 223 Q168 163 226 225"/></g>
        <g class="s14-prep ic14-health"><rect x="46" y="95" width="238" height="35"/>${txt(296,124,'HP 1','s14-label')}</g>
        <g class="s14-action ic14-shards"><path d="M206 194 L357 116 L271 222Z M217 223 L376 237 L270 258Z M201 254 L343 329 L249 285Z"/></g>
        <g class="s14-proof">${txt(245,187,'60%','s14-sfx')}</g>`, 'HP 降至 1・失去生命的 60% 轉為傷害');
    add('v10FistPassive','拳・爆擊','入場：拳手站在爆擊量表前。蓄勢：指針升向這次實際的爆擊率。主動作：拳手一拳敲響門檻銅鐘，震出拳王門。揭示：實際爆擊率與進化資格。退場：拳手走向門。',d=>`
        <path class="s14-base" d="M32 334 H373 M280 331 V103 H363 V331"/>
        ${person(102,205,'s14-entry fp14-boxer')}
        <g class="s14-prep fp14-meter"><path d="M49 116 H238 M49 107 V126 M104 107 V126 M160 107 V126 M216 107 V126"/>${txt(55,99,`${d.rate ?? 0}%`,'s14-number')}</g>
        <g class="s14-action fp14-bell"><path d="M279 175 Q316 95 355 175 L368 205 H267Z"/><circle cx="318" cy="226" r="13"/><path d="M130 228 H286"/></g>
        <g class="s14-proof">${txt(293,300,'拳王','s14-label')}${txt(174,250,'鐺！','s14-sfx')}</g>`,d=>`爆擊率 ${d.rate ?? 0}%・拳王進化準備`,{rate:55});
    add('v10GalileoFar','伽利略・望遠','入場：天文台圓頂打開，望遠鏡對準遠處。蓄勢：鏡片中顯現來襲彈道。主動作：望遠鏡轉向把彈道折回，伽利略閃開。揭示：80% 閃避與成功時 60% 反彈。退場：圓頂合攏。',()=>`
        <path class="s14-base" d="M30 327 Q32 93 200 83 Q368 93 371 327Z M30 327 H371"/>
        <g class="s14-entry gf14-scope"><path d="M88 255 L255 143 L278 180 L111 290Z M215 157 L239 119 L278 152 L253 185Z"/><circle cx="109" cy="272" r="28"/></g>
        <g class="s14-prep gf14-threat"><path d="M360 241 L230 216 M251 205 L230 216 L250 227"/></g>
        <path class="s14-action gf14-return" d="M231 212 Q305 183 356 112 M335 119 L356 112 L350 133"/>
        <g class="s14-proof">${txt(145,335,'80% 閃避','s14-small')}${txt(270,335,'60% 反彈','s14-small')}</g>`, '80% 閃避・成功時反彈 60%');
    add('v10SunStorm','太陽・太陽風暴','入場：太陽黑子在表面相連。蓄勢：磁力線扭成巨弧。主動作：電漿波掃過敵方三格技能欄，把字跡燒空。揭示：40 傷害與沉默 2 回合。退場：光浪消退，只留下焦黑技能欄。',()=>`
        <g class="s14-entry ss14-sun"><circle cx="104" cy="199" r="75"/><circle cx="84" cy="181" r="13"/><circle cx="124" cy="219" r="14"/></g>
        <path class="s14-prep ss14-magnet" d="M65 120 Q102 25 155 112 Q186 194 115 237"/>
        <g class="s14-action ss14-plasma"><path d="M140 215 Q222 51 292 168 Q344 254 379 183"/><path d="M142 230 Q219 116 280 216 Q327 295 374 243"/></g>
        <g class="s14-proof ss14-skills"><rect x="235" y="284" width="44" height="62"/><rect x="288" y="284" width="44" height="62"/><rect x="341" y="284" width="44" height="62"/>${txt(243,321,'×')}${txt(296,321,'×')}${txt(349,321,'×')}</g>`, '40 傷害・沉默 2 回合');
    add('v10SunFlare','太陽・閃焰','入場：太陽被日食黑盤遮住。蓄勢：外側日冕鼓出亮點。主動作：閃焰成弧鞭抽向敵方生命尺。揭示：目標當前 HP 的 50% 傷害。退場：黑盤滑離，日冕收束。',d=>`
        <g class="s14-entry sf14-eclipse"><circle cx="123" cy="180" r="84"/><circle cx="139" cy="174" r="76"/></g>
        <path class="s14-prep sf14-rim" d="M42 180 A81 81 0 1 1 198 210"/>
        <path class="s14-action sf14-whip" d="M171 139 Q268 64 330 143 Q371 207 302 272"/>
        <g class="s14-proof sf14-health"><rect x="208" y="286" width="163" height="33"/><path d="M289 286 V319"/>${txt(221,347,d.target || '對手','s14-small')}${txt(286,267,'−50%','s14-sfx')}</g>`,d=>`${d.target || '對手'}當前 HP ×50% 傷害`,{target:'對手'});
    add('v10Steal','小偷・偷','入場：敵方備戰櫃亮出多把鎖。蓄勢：小偷摸出一把萬能鑰匙，對準真正目標。主動作：櫃門微開，目標卡沿繩索滑到我方。揭示：實際偷到的牌，或空手而回。退場：櫃門無聲合上。',d=>`
        <path class="s14-base" d="M36 121 H362 V331 H36Z M202 121 V331 M36 269 H362"/>
        <g class="s14-entry">${card(57,150,d.name || '目標')}${txt(64,109,'敵方','s14-label')}${txt(250,109,'我方','s14-label')}</g>
        <g class="s14-prep st14-key"><circle cx="213" cy="203" r="19"/><path d="M231 203 H293 L307 191 M280 203 L292 216"/></g>
        <g class="s14-action st14-slide"><path d="M140 240 H280 M261 226 L280 240 L261 255"/>${card(248,160,d.name || '目標')}</g>
        <g class="s14-proof">${txt(226,302,d.name === '空手而回' ? '空！' : '得手！','s14-sfx')}</g>`,d=>d.name === '空手而回' ? '空手而回' : `${d.name || '目標'}轉入我方備戰區`,{name:'赫特'});
    add('v10LiDrink','李白・喝酒','入場：李白在酒肆抬起酒葫蘆。蓄勢：酒杯擺在桌邊，目標出現在對岸。主動作：李白把酒杯沿桌面滑出；命中撞敵，失手反彈回自己。揭示：實際命中或失手結果。退場：桌上留下酒漬。',d=>`
        <path class="s14-base" d="M33 294 H366 M54 295 L41 354 M350 295 L362 354"/>
        ${person(84,171,'s14-entry ld14-li')}
        <g class="s14-prep ld14-gourd"><path d="M118 127 Q157 123 158 174 Q153 209 131 212 Q99 197 111 160Z"/>${txt(125,181,'酒')}</g>
        <g class="s14-action ld14-cup"><path d="M153 229 H206 L195 269 H165Z M174 270 V286"/></g>
        <g class="s14-proof">${card(253,133,d.target || '對手')}${txt(200,111,d.result || '命中！','s14-sfx')}</g>`,d=>d.result || '喝酒結果揭示',{target:'對手',result:'命中！100 傷害'});
    add('v10LiPoem','李白・吟詩','入場：宣紙由湖面展開。蓄勢：李白落筆寫下詩句。主動作：最後一筆化成墨龍穿過紙邊，撲向敵牌。揭示：60 傷害與 ATK +5。退場：墨龍散成字跡。',()=>`
        <path class="s14-base lp14-scroll" d="M31 110 Q202 131 372 110 L350 313 Q199 295 52 318Z"/>
        <g class="s14-entry">${txt(88,180,'明 月','s14-poem')}${txt(104,232,'照 劍','s14-poem')}</g>
        <g class="s14-prep lp14-brush"><path d="M278 87 L223 202 L235 212 L293 95Z M222 205 L214 234 L241 216Z"/></g>
        <path class="s14-action lp14-dragon" d="M126 252 Q195 168 260 252 Q315 317 379 216 M353 217 L379 216 L370 241"/>
        <g class="s14-proof">${txt(248,350,'60 DMG','s14-label')}${txt(76,350,'ATK +5','s14-label')}</g>`, '60 傷害・ATK +5');
    add('v10OppenDeath','奧本海默・死神','入場：曼哈頓計畫檔案展開，顯示本次計畫值。蓄勢：三道效果門只亮起符合數值的一道。主動作：原子核心穿過亮起的門，釋放對應效果。揭示：本次真實傷害、治療或護盾。退場：檔案封存。',d=>`
        <path class="s14-base" d="M33 81 H367 V341 H33Z M33 123 H367 M139 123 V340 M253 123 V340"/>
        <g class="s14-entry">${txt(52,111,`PLAN ${d.plan ?? 1}`,'s14-label')}</g>
        <g class="s14-prep op14-gates">${txt(48,176,'低')}${txt(164,176,'中')}${txt(285,176,'高')}<circle cx="84" cy="241" r="37"/><circle cx="195" cy="241" r="37"/><circle cx="309" cy="241" r="37"/></g>
        <g class="s14-action op14-core"><circle cx="195" cy="241" r="25"/><path d="M195 195 V287 M149 241 H241"/></g>
        <g class="s14-proof">${txt(63,321,'傷害')}${txt(172,321,'治療')}${txt(284,321,'護盾')}</g>`,d=>d.result || '原子效果揭示',{plan:8,result:'護盾 50・80 傷害・原子彈 +50'});
    add('v10Eggplant','變身茄子・變身','入場：菜籃裡的茄子跳起。蓄勢：茄子在聚光燈下投出目標角色的影子。主動作：紫色外皮像戲服左右拉開，角色牌從中心走出。揭示：實際變身結果或無目標。退場：茄子皮落回籃中。',d=>`
        <path class="s14-base" d="M27 315 Q202 381 373 315 M72 318 V352 M331 318 V352"/>
        <g class="s14-entry eg14-fruit"><path d="M148 143 Q219 109 255 168 Q286 266 218 304 Q129 311 127 224 Q121 173 148 143Z"/><path d="M160 143 Q180 98 230 135 M194 125 Q194 78 223 70"/></g>
        <g class="s14-prep eg14-shadow"><path d="M272 223 Q328 182 355 237 L349 313 H275Z"/></g>
        <g class="s14-action eg14-peel"><path d="M175 144 Q82 204 121 312 L194 303Z M225 143 Q314 207 277 308 L208 303Z"/></g>
        <g class="s14-proof">${card(150,180,d.name || '新角色')}</g>`,d=>String(d.name || '').startsWith('變身失敗') ? d.name : `變身為 ${d.name || '新角色'}`,{name:'黃蓋'});
    add('v10LiReturn','李白・要是能重來','入場：現代舞台的麥克風與《李白》歌名霓虹燈一同亮起，明確致敬李榮浩的〈李白〉。蓄勢：歌手剪影站在聚光燈中，唱片反轉。主動作：聚光燈轉成古代書頁，舞台剪影翻成詩人角色牌。揭示：李太白加入手牌。退場：舞台落幕、唱片停住。',()=>`
        <path class="s14-base" d="M18 92 H382 V332 H18Z M200 92 V332"/>
        <g class="s14-entry lr14-stage"><path class="lr14-spotlight" d="M87 113 Q122 93 157 113 L190 310 H57Z"/>${person(108,196,'lr14-singer')}<path class="lr14-mic" d="M143 209 L161 279 M136 204 Q125 188 137 176 Q155 174 153 193 Q151 202 136 204"/>${txt(52,292,'現代歌手','s14-small')}${txt(34,79,'李榮浩〈李白〉','s14-label')}</g>
        <g class="s14-prep lr14-record"><circle cx="117" cy="268" r="49"/><circle cx="117" cy="268" r="15"/><path d="M161 216 L125 265"/></g>
        <g class="s14-action lr14-page"><path d="M197 105 Q284 139 372 105 V316 Q279 292 197 316Z"/><path d="M235 200 Q285 154 338 200"/>${txt(254,248,'李 白','s14-poem')}</g>
        <g class="s14-proof">${card(245,171,'李太白')}${txt(48,350,'要是能重來','s14-small')}</g>`, '李太白加入手牌');
    add('machine','機器之神合成','入場：機器人 I／II／III 分佔三個漫畫格。蓄勢：中央召集令蓋章，格框向內折。主動作：三機零件衝破格框，臂、胸、頭依序鎖合成巨像。揭示：機器之神現身。退場：巨像踏碎最後一道畫格線。',d=>`
        <path class="s14-base" d="M30 95 H370 V310 H30Z M143 95 V310 M257 95 V310"/>
        <g class="s14-entry mc14-parts">${txt(72,154,'I','s14-number')}${txt(171,154,'II','s14-number')}${txt(273,154,'III','s14-number')}<path d="M62 176 H117 V251 H62Z M164 176 H222 V251 H164Z M277 176 H333 V251 H277Z"/></g>
        <g class="s14-prep mc14-seal"><circle cx="199" cy="258" r="48"/>${txt(172,269,'合','s14-label')}</g>
        <g class="s14-action mc14-giant"><path class="mc14-helm" d="M165 117 L177 85 H223 L236 117 L224 157 H177Z"/><path class="mc14-eyes" d="M180 125 H193 M208 125 H221"/>
        <path class="mc14-shoulders" d="M154 168 L118 175 L108 210 L150 221 M246 168 L282 175 L292 210 L250 221"/>
        <path class="mc14-chest" d="M154 162 H246 L261 267 L235 287 H166 L139 267Z"/><path class="mc14-core" d="M180 191 H220 L227 225 L200 246 L173 225Z"/>
        <path class="mc14-arm left" d="M108 206 L144 215 L121 286 L86 276Z"/><path class="mc14-arm right" d="M256 215 L292 206 L314 276 L279 286Z"/>
        <path class="mc14-leg left" d="M161 285 H194 L182 349 H136Z"/><path class="mc14-leg right" d="M206 285 H239 L265 349 H219Z"/></g>
        <g class="s14-proof">${txt(34,83,'合體！','s14-sfx')}${txt(121,383,d.to || '機器之神','s14-label')}</g>`,d=>`${d.to || '機器之神'}合成完成`,{to:'機器之神'});
    add('v10PhoenixFlame','鳳凰・焰','入場：鳳凰尾羽在畫面上方展開。蓄勢：一根金羽凝成攻擊火矢。主動作：火矢擊中敵方後折返回身，羽枝在身前編成漂亮的三層翼形護盾。揭示：下次攻擊依傷害 80% 獲得護盾。退場：盾面羽紋仍微微發光。',()=>`
        <g class="s14-entry ph14-bird"><path d="M154 129 Q198 74 244 129 L212 191 H181Z M181 145 L82 91 Q90 184 164 203Z M218 145 L316 91 Q309 184 235 203Z"/></g>
        <path class="s14-prep ph14-arrow" d="M193 196 Q301 147 351 229 M329 215 L351 229 L330 242"/>
        <path class="s14-action ph14-return" d="M349 238 Q303 319 204 267"/>
        <g class="s14-proof ph14-shield"><path d="M199 211 Q263 228 289 268 Q266 332 200 366 Q133 331 109 268 Q138 226 199 211Z"/><path d="M199 224 Q239 252 255 272 Q235 314 199 347 Q164 315 145 272 Q162 246 199 224Z"/><path d="M199 241 Q217 260 231 278 L199 324 L168 278Z"/></g>`, '下次攻擊依造成傷害 ×80% 獲得護盾');
    add('v10TeaDraw','大吉・大吉領紅茶','入場：茶罐翻面，標籤從「大吉」接成「大吉嶺紅茶」。蓄勢：大吉握壺柄，壺嘴正對三只茶杯。主動作：茶壺向杯子自然傾斜，單股茶流依序注滿三杯。揭示：實際抽得紅茶牌。退場：茶壺放平，蒸氣升起。',d=>`
        <g class="s14-entry td14-tin"><rect x="29" y="85" width="112" height="176" rx="10"/>${txt(47,145,'大吉','s14-label')}${txt(41,189,'嶺紅茶','s14-small')}</g>
        ${person(188,185,'s14-prep td14-host')}
        <g class="s14-action td14-pot"><path d="M218 172 H305 Q311 250 264 263 Q220 254 218 172Z M305 187 Q337 177 349 198 L312 213 M228 173 Q230 148 259 147 Q288 148 296 173"/><path d="M349 199 Q354 234 333 266"/></g>
        <g class="td14-cups"><path class="td14-tea-fill cup-a" d="M163 295 H202 L195 325 H170Z"/><path class="td14-tea-fill cup-b" d="M245 295 H284 L277 325 H252Z"/><path class="td14-tea-fill cup-c" d="M327 295 H366 L359 325 H334Z"/><path class="td14-cup-lines" d="M153 279 H210 L201 333 H163Z M235 279 H292 L283 333 H245Z M317 279 H374 L365 333 H327Z"/></g>
        <g class="s14-proof">${txt(157,367,'紅茶 ×3','s14-label')}</g>`,d=>`${d.name || '紅茶・紅茶・紅茶'}加入牌組`,{name:'紅茶・紅茶・紅茶'});
    global.SignatureMotionV14 = { descriptions, kinds: Object.keys(descriptions) };
})(window);
