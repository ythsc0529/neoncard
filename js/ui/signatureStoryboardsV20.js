/* Selected scenes redrawn after the second screening. Each scene owns its illustration and staging. */
(function (global) {
    const motion = global.SignatureMotion;
    if (!motion) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const descriptions = {};
    function scene(kind, description, beats, draw) {
        if (!motion.scenes[kind]) throw new Error(`Missing signature route: ${kind}`);
        descriptions[kind] = description;
        motion.scenes[kind] = {
            character: true, duration: beats[0], cues: [[beats[1],1],[beats[2],2],[beats[3],3]],
            markup: data => `<div class="v20-stage v20-${kind}">${draw(data || {})}</div>`
        };
    }

    scene('heroShoes', '勇者・跑步｜起跑線被一條從後追來的黑影吞沒；勇者抬頭、彎身衝刺，雙腿交替跨過三道速度線。黑影撲空時他撞斷終點帶，鞋印留在身後，最後顯示閃避率 +5%。', [6400,270,1500,3430], () => `
        <div class="v20-run-sky"></div><div class="v20-run-road"><i></i><i></i><i></i></div>
        <div class="v20-run-shadow"><b>追擊</b></div><div class="v20-run-dust d1"></div><div class="v20-run-dust d2"></div>
        <svg class="v20-run-hero" viewBox="0 0 300 430" aria-hidden="true">
          <path d="M113 88 Q111 29 154 28 Q204 23 209 86 L190 102 L119 104Z" fill="#263d60" stroke="#171717" stroke-width="10"/>
          <path d="M114 75 Q145 38 202 68 L207 118 Q193 151 158 148 Q121 146 108 116Z" fill="#efbd8b" stroke="#171717" stroke-width="10"/>
          <path d="M125 91 L140 89 M176 88 L191 86" stroke="#171717" stroke-width="7" stroke-linecap="round"/>
          <path d="M112 143 Q155 121 205 144 L224 253 L89 255Z" fill="#f6ce52" stroke="#171717" stroke-width="12" stroke-linejoin="round"/>
          <path d="M141 156 L164 177 L184 154" fill="none" stroke="#171717" stroke-width="7"/><path d="M164 177 L164 228" stroke="#171717" stroke-width="8"/>
          <g class="v20-run-arm a"><path d="M106 158 L62 222 L90 241 L132 191" fill="#efbd8b" stroke="#171717" stroke-width="11" stroke-linejoin="round"/></g>
          <g class="v20-run-arm b"><path d="M201 158 L251 204 L232 234 L183 194" fill="#efbd8b" stroke="#171717" stroke-width="11" stroke-linejoin="round"/></g>
          <g class="v20-run-leg a"><path d="M105 252 L98 341 L58 377 L90 398 L157 354 L163 254" fill="#355476" stroke="#171717" stroke-width="12" stroke-linejoin="round"/><path d="M56 373 Q24 378 35 404 L97 408 L94 385" fill="#ed6548" stroke="#171717" stroke-width="10"/></g>
          <g class="v20-run-leg b"><path d="M164 254 L188 341 L228 372 L201 398 L133 359 L117 256" fill="#355476" stroke="#171717" stroke-width="12" stroke-linejoin="round"/><path d="M199 385 Q197 415 267 405 L237 373" fill="#ed6548" stroke="#171717" stroke-width="10"/></g>
        </svg>
        <div class="v20-run-tape">終　點</div><div class="v20-run-cry">追不上！</div>
        <div class="v20-run-reveal">閃避率 <strong>+5%</strong></div>`);

    scene('demonPeck', '魔王・啄食｜紫色殿堂裡只見魔王雙翼與冠角，實際消耗的魔穢向王座聚集。魔王張開真正的尖喙逐隻啄食，紅色生命光沿喉嚨回到心口，按實際消耗數量揭示治療。', [6800,360,1630,3650], d => {
        const count = Math.max(0, Math.min(3, Math.floor(Number(d.count) || 0)));
        return `<div class="v20-peck-arch"></div><div class="v20-peck-throne"></div>
        <svg class="v20-peck-king" viewBox="0 0 520 480" aria-hidden="true">
          <path d="M132 189 Q7 76 31 291 Q74 387 197 341 M385 187 Q508 70 489 291 Q442 386 328 343" fill="#352447" stroke="#171717" stroke-width="17" stroke-linejoin="round"/>
          <path d="M151 109 L122 12 L206 66 L257 9 L310 64 L395 13 L366 114" fill="#e9b84e" stroke="#171717" stroke-width="16" stroke-linejoin="round"/>
          <path d="M125 159 Q131 88 261 78 Q391 89 397 161 L380 313 Q320 399 258 419 Q194 395 137 312Z" fill="#53325e" stroke="#171717" stroke-width="18"/>
          <path d="M150 188 Q203 174 230 216 L172 239 M368 188 Q318 174 290 216 L347 239" fill="#ffe178" stroke="#171717" stroke-width="12" stroke-linejoin="round"/>
          <path d="M242 268 Q260 243 279 268 L261 289Z" fill="#df745c" stroke="#171717" stroke-width="8"/>
          <g class="v20-peck-beak"><path d="M257 270 Q369 243 454 293 Q387 339 282 325Z" fill="#e2a955" stroke="#171717" stroke-width="13" stroke-linejoin="round"/><path d="M278 297 Q362 283 427 297" fill="none" stroke="#8a4d3d" stroke-width="8" stroke-linecap="round"/></g>
          <path d="M175 339 Q260 380 342 340" fill="none" stroke="#251b2c" stroke-width="19"/>
        </svg>
        <div class="v20-peck-group count-${count}">${Array.from({length:count}, (_, i) => `<div class="v20-peck-victim v${i+1}"><i></i><b>魔穢</b></div>`).join('')}</div>
        <div class="v20-peck-stream"></div><div class="v20-peck-heart">♥</div><div class="v20-peck-pulse">啄・啄・啄</div>
        <div class="v20-peck-reveal"><small>吞噬 ${esc(d.count ?? '?')} 隻魔穢</small><strong>回復 ${esc(d.heal ?? '?')} HP</strong></div>`;
    });

    scene('v10ZhouPassive', '周瑜・既生瑜何生亮｜赤壁戰圖先畫出兩支逼近的敵箭，周瑜轉身張開羽扇。第一扇讓箭沿江風偏轉，第二扇掀起水牆擋住餘波；扇面合上後顯示閃避與減傷。', [6600,320,1520,3500], () => `
        <div class="v20-zhou-map"><i class="shore a"></i><i class="shore b"></i><span>赤壁</span></div>
        <svg class="v20-zhou-general" viewBox="0 0 360 520" aria-hidden="true">
          <path d="M121 133 Q113 69 181 53 Q247 68 240 133 L226 183 L133 183Z" fill="#242c36" stroke="#171717" stroke-width="12"/>
          <path d="M128 139 Q175 111 234 139 L226 223 Q206 257 177 254 Q145 250 132 218Z" fill="#efbd8f" stroke="#171717" stroke-width="11"/>
          <path d="M145 178 L160 178 M199 178 L214 178 M165 224 Q179 231 194 223" fill="none" stroke="#171717" stroke-width="6" stroke-linecap="round"/>
          <path d="M96 277 Q170 237 262 281 L324 503 L36 503Z" fill="#e8e5d3" stroke="#171717" stroke-width="13"/>
          <path d="M145 266 L180 309 L218 265 M180 308 L180 492" fill="none" stroke="#3e5261" stroke-width="11"/>
          <path d="M116 308 L20 408 L50 444 L151 374 M245 309 L348 410 L315 448 L210 373" fill="#efbd8f" stroke="#171717" stroke-width="11"/>
        </svg>
        <svg class="v20-zhou-fan" viewBox="0 0 420 310" aria-hidden="true"><path d="M209 286 L24 105 Q95 9 209 24 Q323 9 397 105Z" fill="#fff1cc" stroke="#171717" stroke-width="13" stroke-linejoin="round"/><path d="M209 286 L40 110 M209 286 L104 45 M209 286 L171 25 M209 286 L247 27 M209 286 L315 48 M209 286 L383 110" stroke="#475960" stroke-width="8"/><path d="M71 93 Q208 25 348 94" fill="none" stroke="#c65a43" stroke-width="10"/><circle cx="209" cy="281" r="14" fill="#d9b657" stroke="#171717" stroke-width="7"/></svg>
        <div class="v20-zhou-arrow a">➤</div><div class="v20-zhou-arrow b">➤</div><div class="v20-zhou-water"></div>
        <div class="v20-zhou-brush">借東風！</div><div class="v20-zhou-reveal"><b>閃避 +15%</b><b>減傷 +15%</b></div>`);

    scene('v10ZhouCall', '周瑜・呼喚｜深藍江面上周瑜擊響戰鼓；鼓聲沿河道推開三重浪，遠岸的烽火依序燃起。黃蓋的紅帆戰船穿過火光直抵鏡頭，船旗揭示加入備戰區。', [7000,320,1700,3890], () => `
        <div class="v20-call-sky"></div><div class="v20-call-river"></div><div class="v20-call-shore"></div>
        <div class="v20-call-beacon b1"><i></i></div><div class="v20-call-beacon b2"><i></i></div><div class="v20-call-beacon b3"><i></i></div>
        <div class="v20-call-drum"><i></i><b>咚</b></div><div class="v20-call-ripple r1"></div><div class="v20-call-ripple r2"></div><div class="v20-call-ripple r3"></div>
        <svg class="v20-call-ship" viewBox="0 0 570 430" aria-hidden="true">
          <path d="M60 280 L520 280 L460 382 Q274 423 97 378Z" fill="#a8563d" stroke="#171717" stroke-width="17" stroke-linejoin="round"/>
          <path d="M286 280 L286 42" stroke="#171717" stroke-width="17"/><path d="M286 51 Q399 96 454 251 L288 250Z" fill="#e9bb55" stroke="#171717" stroke-width="14"/>
          <path d="M271 70 Q170 95 126 239 L271 245Z" fill="#df6b4c" stroke="#171717" stroke-width="12"/>
          <path d="M286 52 L286 12 L438 45 L286 67Z" fill="#e25343" stroke="#171717" stroke-width="10"/>
          <path d="M170 268 L167 218 Q185 192 202 218 L205 268 M385 267 L383 217 Q402 192 418 217 L421 267" fill="#2e343d" stroke="#171717" stroke-width="10"/>
          <path d="M33 371 Q95 350 149 376 M398 384 Q492 346 560 365" fill="none" stroke="#fff2cf" stroke-width="15" stroke-linecap="round"/>
        </svg>
        <div class="v20-call-banner">黃蓋</div><div class="v20-call-reveal">黃蓋加入備戰區</div>`);

    scene('v10Snipe', '赫特・狙擊｜赫特的側臉與槍管從暗處慢慢推出；風向帶偏懸掛的標記，準星隨呼吸晃動，吐氣時完全穩住。扳機扣下，一條明亮彈道貫穿目標並留下一個精確的 50 傷害孔。', [7100,440,2040,3940], d => `
        <div class="v20-snipe-haze"></div><div class="v20-snipe-wind">風向　→　→</div>
        <svg class="v20-snipe-figure" viewBox="0 0 540 520" aria-hidden="true">
          <path d="M68 445 Q80 299 237 293 Q356 293 388 458 L69 513Z" fill="#3d544b" stroke="#171717" stroke-width="17"/>
          <path d="M171 181 Q178 68 290 70 Q359 101 353 196 L327 268 Q267 313 208 265Z" fill="#d8ab83" stroke="#171717" stroke-width="14"/>
          <path d="M152 182 Q191 23 299 47 Q354 63 383 129 L353 180 Q302 129 224 166Z" fill="#27342e" stroke="#171717" stroke-width="14"/>
          <path d="M286 187 L312 184 M296 237 Q314 243 331 230" fill="none" stroke="#171717" stroke-width="8" stroke-linecap="round"/>
          <path d="M265 330 L508 269 L519 298 L270 375Z" fill="#636f64" stroke="#171717" stroke-width="14" stroke-linejoin="round"/>
          <path d="M383 285 L385 212 L433 209 L438 273" fill="#282d2c" stroke="#171717" stroke-width="11"/>
          <path d="M206 325 L301 288 L357 334 L249 378" fill="#d8ab83" stroke="#171717" stroke-width="12"/>
        </svg>
        <div class="v20-snipe-reticle"><i></i><b>${esc(d.target || '目標')}</b></div>
        <div class="v20-snipe-tracer"></div><div class="v20-snipe-shell"></div><div class="v20-snipe-hit">50</div>
        <div class="v20-snipe-reveal">${esc(d.target || '目標')}　<strong>50 傷害</strong></div>`);

    scene('v10GalileoFar', '伽利略・望遠｜觀測台的星圖先映出來襲物軌跡，伽利略轉動長筒望遠鏡，鏡片裡的危險物越放越大。他先側身避開，接著用鏡面折射讓攻擊沿星圖原路返回。', [7000,390,1800,3810], () => `
        <div class="v20-galileo-sky"><i></i><i></i><i></i><i></i></div><div class="v20-galileo-floor"></div>
        <svg class="v20-galileo-man" viewBox="0 0 390 540" aria-hidden="true">
          <path d="M86 455 Q97 319 190 311 Q312 321 319 491 L59 512Z" fill="#6b5c8b" stroke="#171717" stroke-width="15"/>
          <path d="M114 111 Q147 48 243 67 Q295 111 278 220 Q252 298 190 303 Q126 277 106 202Z" fill="#e5b78b" stroke="#171717" stroke-width="13"/>
          <path d="M105 173 Q109 48 185 39 Q283 24 294 158 Q258 119 208 127 Q151 120 105 173" fill="#6a564c" stroke="#171717" stroke-width="12"/>
          <path d="M136 181 L154 180 M221 180 L238 178" stroke="#171717" stroke-width="7" stroke-linecap="round"/>
          <path d="M161 240 Q188 304 221 238 Q218 301 190 322 Q158 300 161 240" fill="#d9d0b9" stroke="#171717" stroke-width="10"/>
          <path d="M104 353 L10 401 L21 446 L153 408 M279 352 L359 395 L349 445 L235 412" fill="#e5b78b" stroke="#171717" stroke-width="11"/>
        </svg>
        <svg class="v20-galileo-scope" viewBox="0 0 590 310" aria-hidden="true"><path d="M61 113 L472 60 L498 211 L72 244Z" fill="#bd9b58" stroke="#171717" stroke-width="16" stroke-linejoin="round"/><ellipse cx="477" cy="137" rx="63" ry="93" fill="#82bac5" stroke="#171717" stroke-width="16"/><ellipse cx="477" cy="137" rx="38" ry="62" fill="#d5f1e5" stroke="#345970" stroke-width="8"/><path d="M235 218 L233 300 M325 207 L406 300 M235 218 L146 300" stroke="#171717" stroke-width="13" stroke-linecap="round"/></svg>
        <div class="v20-galileo-comet">✦</div><div class="v20-galileo-orbit"></div><div class="v20-galileo-return">折返！</div>
        <div class="v20-galileo-reveal"><b>閃避 80%</b><b>成功反彈 60%</b></div>`);

    scene('v10SunFlare', '太陽・閃焰｜日面黑子收縮成一點白熱核心，巨大的火焰環從太陽邊緣拱起。閃焰像帶狀浪潮跨越畫面，撞上敵方生命刻度，刻度熄掉一半並揭示按當前生命計算的傷害。', [6550,330,1650,3500], () => `
        <div class="v20-flare-space"></div>
        <svg class="v20-flare-sun" viewBox="0 0 500 500" aria-hidden="true">
          <path d="M253 12 L291 76 L365 31 L359 117 L456 91 L414 169 L493 202 L419 245 L485 315 L396 318 L409 408 L328 374 L290 478 L248 409 L176 481 L165 391 L66 423 L105 337 L12 312 L84 244 L16 188 L112 166 L81 76 L169 112 L177 26Z" fill="#f6a33c" stroke="#171717" stroke-width="15" stroke-linejoin="round"/>
          <circle cx="251" cy="245" r="158" fill="#f8d36b" stroke="#171717" stroke-width="16"/>
          <path d="M272 154 L333 174 L352 227 L317 258 L269 233 L251 191Z M144 293 L183 273 L209 301 L184 339 L139 321Z M216 113 L239 108 L252 133 L236 153 L210 143Z" fill="#ae4c36" stroke="#893e32" stroke-width="8" stroke-linejoin="round"/>
          <path d="M330 336 L369 291 L385 247 M112 241 L141 223 L167 224" fill="none" stroke="#fce8a0" stroke-width="13" stroke-linecap="round"/>
        </svg>
        <svg class="v20-flare-arc" viewBox="0 0 800 580" preserveAspectRatio="none" aria-hidden="true">
          <path class="outer" d="M370 340 C270 30 700 0 673 340 C661 440 565 480 467 424" fill="none" stroke="#171717" stroke-width="72" stroke-linecap="round"/>
          <path class="inner" d="M370 340 C270 30 700 0 673 340 C661 440 565 480 467 424" fill="none" stroke="#f9cd5c" stroke-width="55" stroke-linecap="round"/>
          <path class="core" d="M370 340 C270 30 700 0 673 340 C661 440 565 480 467 424" fill="none" stroke="#fff0a1" stroke-width="24" stroke-linecap="round"/>
        </svg>
        <div class="v20-flare-meter"><span>HP</span><i></i><b></b></div><div class="v20-flare-impact">閃焰！</div>
        <div class="v20-flare-reveal">目標當前 HP <strong>×50% 傷害</strong></div>`);

    scene('v10LiDrink', '李白・喝酒｜李白坐在月下酒肆，葫蘆把酒倒進大杯，杯面映出一輪月亮。他舉杯對月後將酒杯拋向敵人；命中時杯碎留傷害，失手時杯子反彈回來，最後只顯示實際判定。', [6800,340,1670,3640], d => {
        const missed = /失手/.test(d.result || '');
        return `<div class="v20-drink-moon"></div><div class="v20-drink-cloud"></div><div class="v20-drink-table"></div>
          <svg class="v20-drink-poet" viewBox="0 0 430 530" aria-hidden="true">
            <path d="M91 405 Q78 302 180 270 Q322 265 351 461 L66 516Z" fill="#507395" stroke="#171717" stroke-width="15"/>
            <path d="M121 129 Q153 80 242 91 Q306 115 291 210 Q282 273 221 282 Q164 273 135 226Z" fill="#e7b88b" stroke="#171717" stroke-width="13"/>
            <path d="M129 141 Q120 68 193 54 L192 22 L248 22 L248 75 Q311 97 310 173 Q241 121 129 141" fill="#263e5c" stroke="#171717" stroke-width="13"/>
            <path d="M160 180 L176 181 M231 180 L247 181 M183 231 Q207 243 232 228" stroke="#171717" stroke-width="7" stroke-linecap="round" fill="none"/>
            <path d="M118 326 L29 384 L45 428 L158 375" fill="#e7b88b" stroke="#171717" stroke-width="11"/>
            <g class="v20-drink-hand"><path d="M303 331 L388 264 L408 300 L326 389" fill="#e7b88b" stroke="#171717" stroke-width="11"/></g>
            <path d="M187 290 L210 326 L238 290 M210 326 L210 472" fill="none" stroke="#f2deb5" stroke-width="10"/>
          </svg>
          <div class="v20-drink-gourd"><i></i></div><div class="v20-drink-pour"></div>
          <div class="v20-drink-cup ${missed ? 'missed' : 'hit'}"><i></i></div><div class="v20-drink-shards">${missed ? '鏘？' : '鏘！'}</div>
          <div class="v20-drink-reveal">${esc(d.result || '酒杯擊中對手')}</div>`;
    });

    scene('v10LiPoem', '李白・吟詩｜江邊的李白將長卷鋪向月色，毛筆先點出一滴濃墨，再寫下「詩」字；最後一撇離開紙面，變成橫渡江水的墨色劍氣。敵方受傷，卷尾顯示攻擊成長。', [7100,390,1800,3900], () => `
        <div class="v20-poem-moon"></div><div class="v20-poem-hills"></div><div class="v20-poem-water"></div>
        <div class="v20-poem-scroll"><i></i><b>詩</b><em>劍氣自筆端起</em></div>
        <svg class="v20-poem-brush" viewBox="0 0 150 430" aria-hidden="true"><path d="M60 10 L98 16 L77 312 L45 311Z" fill="#9b6443" stroke="#171717" stroke-width="11"/><path d="M43 302 Q72 330 82 305 L63 414Z" fill="#171717" stroke="#171717" stroke-width="10"/><path d="M43 301 L84 301" stroke="#d7c7a1" stroke-width="12"/></svg>
        <svg class="v20-poem-sword" viewBox="0 0 560 170" aria-hidden="true"><path d="M25 85 Q149 25 420 58 L538 85 L422 111 Q157 149 25 85" fill="#27394c" stroke="#171717" stroke-width="13"/><path d="M76 84 Q219 57 408 84" fill="none" stroke="#fff7d9" stroke-width="8"/><path d="M58 33 L58 139" stroke="#171717" stroke-width="17" stroke-linecap="round"/></svg>
        <div class="v20-poem-ink">墨！</div><div class="v20-poem-reveal"><strong>60 傷害</strong><span>ATK +5</span></div>`);

    scene('v10OppenDeath', '奧本海默・死神｜戴禮帽的人影站在核試驗地平線前，沙漏落下本次計畫值；地面亮起同心波，閃光後蘑菇雲升起。煙雲裂出實際造成的傷害、回復或護盾，是否有原子彈也以真實結果為準。', [7350,450,2020,4130], d => {
        const plan = Number(d.plan) || 0;
        const tier = plan < 3 ? 'low' : plan <= 6 ? 'mid' : 'high';
        return `<div class="v20-oppen-horizon"></div><div class="v20-oppen-sand"></div>
          <svg class="v20-oppen-man" viewBox="0 0 340 520" aria-hidden="true">
            <path d="M46 485 Q48 300 162 291 Q299 300 305 504Z" fill="#2b3235" stroke="#171717" stroke-width="15"/>
            <path d="M91 98 L88 50 L256 50 L252 101 L317 115 L314 143 L36 143 L34 116Z" fill="#343435" stroke="#171717" stroke-width="12"/>
            <path d="M96 150 Q170 125 251 150 L246 267 Q212 312 171 311 Q122 299 99 268Z" fill="#ddad86" stroke="#171717" stroke-width="12"/>
            <path d="M111 194 L144 195 M199 195 L232 194 M151 255 Q171 264 193 253" stroke="#171717" stroke-width="7" stroke-linecap="round" fill="none"/>
            <path d="M126 315 L170 374 L215 315 M170 375 L170 497" fill="none" stroke="#d1d0bf" stroke-width="12"/>
          </svg>
          <div class="v20-oppen-hourglass"><i></i><b>${esc(d.plan ?? '?')}</b></div>
          <div class="v20-oppen-flash"></div>
          <svg class="v20-oppen-cloud ${tier}" viewBox="0 0 600 510" aria-hidden="true">
            <path d="M225 234 Q258 292 247 362 L215 438 Q280 460 343 439 L319 355 Q306 285 364 235Z" fill="#a7654e" stroke="#171717" stroke-width="17" stroke-linejoin="round"/>
            <path d="M234 302 Q287 330 341 297 M232 375 Q290 399 335 368" fill="none" stroke="#e3a56a" stroke-width="12" stroke-linecap="round"/>
            <path d="M105 400 Q151 382 187 414 Q226 385 269 419 Q318 386 359 418 Q411 383 453 415 Q494 397 545 425 L570 473 Q304 511 35 473Z" fill="#d59a69" stroke="#171717" stroke-width="16" stroke-linejoin="round"/>
            <path d="M85 233 Q42 207 67 171 Q80 151 110 151 Q100 116 133 100 Q160 85 186 104 Q188 54 238 51 Q267 28 302 55 Q349 25 375 70 Q421 49 443 95 Q485 87 497 126 Q546 131 542 181 Q576 208 545 239 Q560 273 519 288 Q467 308 433 277 Q388 300 346 278 Q300 306 250 276 Q198 305 160 275 Q107 287 85 233Z" fill="#e8ad73" stroke="#171717" stroke-width="19" stroke-linejoin="round"/>
            <path d="M109 186 Q140 206 175 184 Q198 224 238 206 Q283 237 317 204 Q355 235 396 202 Q434 220 472 188 M144 126 Q182 148 212 124 M263 86 Q303 107 346 84 M395 141 Q438 162 475 142" fill="none" stroke="#b77457" stroke-width="12" stroke-linecap="round"/>
            <path d="M101 257 Q174 272 234 239 M370 241 Q435 274 514 250" fill="none" stroke="#fff0c7" stroke-width="10" stroke-linecap="round"/>
          </svg>
          <div class="v20-oppen-words">我成了死神</div><div class="v20-oppen-reveal ${tier}"><small>計畫 ${esc(d.plan ?? '?')}</small><strong>${esc(d.result || `計畫 ${d.plan ?? '?'}・效果結算`)}</strong></div>`;
    });

    scene('v10PhoenixFlame', '鳳凰・焰｜完整鳳凰從火中展翼，細長冠羽與三束尾羽依序亮起；牠拔下一枚火羽射向敵人。火羽飛回時化為左右兩片羽翼，沿中心交織成帶金邊與寶石的羽盾，揭示下次攻擊可獲護盾。', [7100,320,1780,3940], () => `
        <div class="v20-phoenix-sky"></div><div class="v20-phoenix-glow"></div>
        <svg class="v20-phoenix-bird" viewBox="0 0 620 510" aria-hidden="true">
          <defs><linearGradient id="v20-ph-feather" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#fff4b5"/><stop offset=".5" stop-color="#f2a954"/><stop offset="1" stop-color="#d95740"/></linearGradient></defs>
          <path d="M283 305 Q208 339 76 466 Q105 377 180 319 Q115 357 39 356 Q117 290 247 276" fill="#c84c44" stroke="#171717" stroke-width="14" stroke-linejoin="round"/>
          <path d="M286 316 Q209 404 212 495 Q261 438 304 346" fill="#f6bc60" stroke="#171717" stroke-width="14" stroke-linejoin="round"/>
          <path d="M315 321 Q309 423 384 490 Q388 400 353 328" fill="#e97546" stroke="#171717" stroke-width="14" stroke-linejoin="round"/>
          <g class="v20-phoenix-left-wing"><path d="M307 255 Q212 175 95 24 Q103 118 171 196 Q93 145 18 145 Q75 241 196 267 Q107 238 36 299 Q160 339 316 310Z" fill="url(#v20-ph-feather)" stroke="#171717" stroke-width="17" stroke-linejoin="round"/><path d="M294 275 Q172 215 95 24 M289 292 Q170 268 18 145 M270 305 Q151 297 36 299" fill="none" stroke="#a64f3f" stroke-width="8" stroke-linecap="round"/></g>
          <g class="v20-phoenix-right-wing"><path d="M338 242 Q469 111 563 26 Q556 114 488 179 Q562 137 608 136 Q573 232 455 267 Q539 242 597 293 Q484 346 347 307Z" fill="url(#v20-ph-feather)" stroke="#171717" stroke-width="17" stroke-linejoin="round"/><path d="M357 268 Q484 178 563 26 M368 290 Q515 214 608 136 M367 307 Q496 296 597 293" fill="none" stroke="#a64f3f" stroke-width="8" stroke-linecap="round"/></g>
          <path d="M265 276 Q282 226 340 223 Q362 196 370 160 Q390 132 429 142 Q455 145 467 171 Q438 187 427 212 Q432 268 376 322 Q319 362 269 321Z" fill="#f5bd64" stroke="#171717" stroke-width="17" stroke-linejoin="round"/>
          <path d="M348 229 Q378 249 380 304 Q344 331 293 315" fill="none" stroke="#d76743" stroke-width="13" stroke-linecap="round"/>
          <path d="M388 145 Q377 94 393 59 Q412 97 416 120 Q433 66 461 43 Q453 103 443 143" fill="#df6544" stroke="#171717" stroke-width="13" stroke-linejoin="round"/>
          <path d="M462 169 Q505 168 534 190 Q502 201 463 194" fill="#ffe9a4" stroke="#171717" stroke-width="11" stroke-linejoin="round"/><circle cx="438" cy="170" r="8" fill="#171717"/>
        </svg>
        <div class="v20-phoenix-shot"><i></i></div><div class="v20-phoenix-impact">焰！</div>
        <svg class="v20-phoenix-shield" viewBox="0 0 490 550" aria-hidden="true">
          <defs><linearGradient id="v20-sh-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff3ba"/><stop offset=".48" stop-color="#f6c569"/><stop offset="1" stop-color="#e87549"/></linearGradient></defs>
          <path d="M245 35 Q313 88 418 101 Q431 340 245 511 Q59 340 72 101 Q177 88 245 35Z" fill="#b44945" stroke="#171717" stroke-width="19" stroke-linejoin="round"/>
          <path d="M245 69 Q316 111 389 126 Q394 324 245 467 Q96 324 101 126 Q174 111 245 69Z" fill="#f5c875" stroke="#171717" stroke-width="12"/>
          <path d="M218 424 Q103 380 63 280 Q139 296 208 346 Q102 306 44 201 Q138 224 210 302 Q113 223 75 116 Q180 159 239 256 L244 403Z" fill="url(#v20-sh-gold)" stroke="#171717" stroke-width="13" stroke-linejoin="round"/>
          <path d="M272 424 Q387 380 427 280 Q351 296 282 346 Q388 306 446 201 Q352 224 280 302 Q377 223 415 116 Q310 159 251 256 L246 403Z" fill="url(#v20-sh-gold)" stroke="#171717" stroke-width="13" stroke-linejoin="round"/>
          <path d="M245 157 Q293 221 289 278 Q280 333 245 379 Q210 333 201 278 Q197 221 245 157Z" fill="#a94a4b" stroke="#171717" stroke-width="12"/>
          <path d="M245 181 L283 254 L245 315 L207 254Z" fill="#88cdd6" stroke="#171717" stroke-width="13"/><path d="M244 203 L263 253 L244 284" fill="none" stroke="#fff9e8" stroke-width="8" stroke-linecap="round"/>
          <path d="M189 106 Q204 37 245 15 Q286 37 301 106" fill="#e76e46" stroke="#171717" stroke-width="12" stroke-linejoin="round"/>
        </svg>
        <div class="v20-phoenix-reveal"><span>下次攻擊依傷害</span> <strong>×80%</strong> 獲得護盾</div>`);

    global.SignatureMotionV20 = { descriptions, kinds: Object.keys(descriptions) };
})(window);
