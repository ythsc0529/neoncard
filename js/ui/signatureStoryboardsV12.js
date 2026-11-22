/* Gallery feedback, round three. V10 retains battle routing; these 22 scenes
 * replace the selected visual actions and keep the resolved gameplay values. */
(function (global) {
    const motion = global.SignatureMotion;
    if (!motion || !global.SignatureMotionV10) return;
    const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const registry = global.SignatureMotionV10.registry;
    const phoenix = `<g class="p12-bird">
        <path class="p12-tail" d="M184 242 C141 286 151 338 100 377 C161 361 186 329 198 286 C214 336 242 362 301 378 C251 328 256 281 216 242Z"/>
        <path class="p12-wing left" d="M186 195 C146 139 92 151 30 69 C43 136 53 168 81 190 C56 190 36 182 13 165 C49 229 102 254 169 232Z"/>
        <path class="p12-wing right" d="M214 195 C254 139 308 151 370 69 C357 136 347 168 319 190 C344 190 364 182 387 165 C351 229 298 254 231 232Z"/>
        <path class="p12-inner left" d="M164 204 Q104 168 65 123 Q84 178 136 216 Q91 195 53 188 Q82 228 165 231Z"/>
        <path class="p12-inner right" d="M236 204 Q296 168 335 123 Q316 178 264 216 Q309 195 347 188 Q318 228 235 231Z"/>
        <path class="p12-body" d="M173 175 C185 146 180 126 193 109 C196 132 205 137 216 130 C229 153 223 177 233 190 C241 229 222 258 200 266 C178 258 159 229 167 190Z"/>
        <path class="p12-crest" d="M191 116 C179 92 182 66 178 48 C192 63 201 80 203 94 C210 70 223 55 236 39 C230 72 226 97 214 125Z"/>
        <path class="p12-beak" d="M211 143 L244 154 L215 171 Z"/><circle class="p12-eye" cx="208" cy="143" r="4"/>
        <path class="p12-feather-detail" d="M63 138 Q119 190 174 207 M337 138 Q281 190 226 207 M197 273 Q190 321 150 349 M205 273 Q221 324 256 350"/>
    </g>`;
    const person = (className, label) => `<g class="${className}"><path class="person-legs" d="M178 263 L165 333 M217 263 L234 333"/><path class="person-body" d="M179 191 Q199 179 219 191 L228 265 L171 265Z"/><circle class="person-head" cx="199" cy="165" r="25"/><path class="person-arm left" d="M179 202 L145 236 L122 221"/><path class="person-arm right" d="M218 201 L245 233 L267 215"/><text x="199" y="238" text-anchor="middle">${label}</text></g>`;
    const scene = (kind, description, art, verdict, times = [280, 1350, 2850, 4650]) => {
        const old = motion.scenes[kind];
        if (!old) throw new Error(`Missing storyboard ${kind}`);
        const entry = registry.find(item => item.kind === kind);
        if (entry) entry.description = description;
        motion.scenes[kind] = {
            character: true, duration: times[3], cues: [[times[0],1],[times[1],2],[times[2],3]],
            markup(given = {}) {
                const d = { ...(entry?.data || {}), ...given };
                const failure = /失敗|落空|未命中|熄滅|失手/.test(d.result || '');
                const plan = Number(d.plan || 0);
                const gate = plan < 3 ? 'low' : plan <= 6 ? 'mid' : 'high';
                return `<div class="b12-stage b12-${kind}${failure ? ' b12-fail' : ''}${kind === 'v10OppenPlan' && plan < 8 ? ' b12-locked' : ''} b12-gate-${gate}">
                    <div class="b12-dots"></div><header class="b12-head"><small>NEONCARD / 專屬分鏡</small><b>${escape(entry?.title || kind)}</b></header>
                    <svg class="b12-art" viewBox="0 0 400 400" role="img" aria-label="${escape(entry?.title || kind)}分鏡">${art(d)}</svg>
                    <div class="b12-result"><small>RESULT / 結果揭示</small><strong>${escape(typeof verdict === 'function' ? verdict(d) : verdict)}</strong></div>
                </div>`;
            }
        };
    };

    scene('v10Erosion','入場：不死者的黑色手印蓋上敵牌；蓄勢：五根指骨沿卡面抓緊；主動作：墨色腐蝕從掌心擴成裂紋；揭示：生命被持續侵蝕；退場：手印連同腐蝕向下沉沒。',d=>`
        <rect class="er12-card" x="106" y="76" width="196" height="263" rx="12"/><text class="er12-name" x="204" y="121" text-anchor="middle">${escape(d.target || '對手')}</text>
        <path class="er12-hand" d="M169 224 L147 163 Q142 148 151 145 Q160 141 166 158 L177 187 L170 129 Q168 113 180 112 Q190 111 191 128 L198 180 L198 106 Q198 90 210 90 Q222 90 222 105 L222 178 L233 122 Q236 109 248 113 Q258 118 254 132 L242 193 L261 164 Q271 153 282 161 Q289 169 278 180 L253 215 Q267 251 248 280 L186 285Z"/>
        <circle class="er12-rot" cx="210" cy="220" r="10"/><path class="er12-cracks" d="M210 220 L164 241 L129 285 M210 220 L264 250 L286 300 M210 220 L223 287 M210 220 L168 177"/>
        <g class="er12-hp"><rect x="133" y="305" width="30" height="13"/><rect x="168" y="305" width="30" height="13"/><rect x="203" y="305" width="30" height="13"/><rect x="238" y="305" width="30" height="13"/></g>`, '每回合扣 10% 當前 HP・持續 2 回合');
    scene('v10ZhouPassive','入場：兩面人物剪影畫格同時升起；蓄勢：周瑜望見來襲箭影，另一格先亮出對策；主動作：箭影一分為二，一支偏離、一支被削弱；揭示：閃避與減傷；退場：兩格合成一面軍旗。',()=>`
        <path class="zp12-panel left" d="M34 76 H186 V302 H34Z"/><path class="zp12-panel right" d="M214 76 H366 V302 H214Z"/>
        <path class="zp12-profile a" d="M75 266 Q80 209 111 198 Q97 167 104 145 Q111 125 132 127 Q151 133 148 155 L165 179 Q154 191 143 195 Q173 217 177 266Z"/>
        <path class="zp12-profile b" d="M245 266 Q249 210 274 192 Q267 155 283 139 Q298 122 315 139 L327 165 Q317 188 307 195 Q335 216 342 266Z"/>
        <path class="zp12-arrow" d="M390 212 L222 212 M252 194 L222 212 L252 230"/><path class="zp12-divert" d="M214 212 Q172 150 102 114 M214 212 Q167 275 92 285"/>
        <text class="zp12-word" x="200" y="357" text-anchor="middle">既生瑜・何生亮</text>`, '閃避 15%・減傷 15%');
    scene('v10Royal','入場：宮殿門扉從中央打開；蓄勢：王冠投下光柱罩住角色；主動作：來襲箭雨在光柱外折斷，碎片變成金幣；揭示：生命上限從金幣中升起；退場：宮門重新閉合。',()=>`
        <path class="ro12-door a" d="M20 55 H200 V345 H20Z"/><path class="ro12-door b" d="M200 55 H380 V345 H200Z"/><path class="ro12-light" d="M142 102 H258 L300 341 H100Z"/>
        <path class="ro12-crown" d="M134 128 L148 87 L182 111 L200 68 L218 111 L252 87 L266 128Z"/>
        <path class="ro12-arrows" d="M16 190 L129 190 M31 238 L129 224 M384 198 L270 198 M369 247 L275 225"/>
        <g class="ro12-coins"><circle cx="135" cy="250" r="17"/><circle cx="201" cy="272" r="17"/><circle cx="267" cy="248" r="17"/></g><text class="ro12-gain" x="200" y="310" text-anchor="middle">MAX HP ↑</text>`, '下一次免疫傷害・其中 80% 轉為最大生命');
    scene('v10Snipe','入場：雨夜屋頂先露出狙擊手側影；蓄勢：呼吸波形漸平，準星收成一點；主動作：一發彈道沿屋頂間隙穿出；揭示：目標牌出現命中孔；退場：狙擊手沒入陰影。',d=>`
        <path class="sn12-roof a" d="M0 307 L125 267 L185 282 L185 400 H0Z"/><path class="sn12-roof b" d="M259 301 L400 258 V400 H259Z"/>
        <path class="sn12-silhouette" d="M88 241 Q78 201 108 185 Q133 176 144 207 L159 246 L214 222 L226 237 L169 269Z"/>
        <path class="sn12-rifle" d="M141 220 L300 203 L307 213 L151 236Z"/><path class="sn12-breath" d="M31 121 H85 L97 100 L111 145 L127 121 H180"/>
        <circle class="sn12-reticle" cx="300" cy="208" r="37"/><path class="sn12-bullet" d="M240 213 L348 195"/>
        <rect class="sn12-target" x="300" y="109" width="75" height="91" rx="7"/><text class="sn12-target-name" x="337" y="160" text-anchor="middle">${escape(d.target || '對手')}</text><circle class="sn12-hole" cx="338" cy="165" r="12"/>`, '狙擊・50 傷害');
    scene('v10IceLast','入場：冰淇淋站在斷橋前，身後的回程木板燃起；蓄勢：自己的生命尺收縮到最後一格；主動作：冰浪從橋下抬起，把冰淇淋送向敵方；揭示：1 HP 與反擊傷害；退場：斷橋在身後坍落。',()=>`
        <path class="il12-bridge" d="M0 269 H145 L167 303 L204 260 H400"/><path class="il12-fire" d="M38 267 Q20 229 55 206 Q45 243 83 232 Q71 204 97 190 Q93 236 127 267Z"/>
        <path class="il12-cone" d="M121 170 L198 170 L159 263Z"/><path class="il12-scoop" d="M112 163 Q102 129 128 111 Q135 88 159 98 Q183 83 195 110 Q220 124 202 163Z"/>
        <path class="il12-wave" d="M118 282 Q180 179 241 233 Q288 182 386 222 Q331 217 312 287 Q221 227 152 325Z"/>
        <g class="il12-health"><rect x="263" y="111" width="27" height="25"/><rect x="295" y="111" width="27" height="25"/><rect x="327" y="111" width="27" height="25"/></g><text class="il12-one" x="306" y="177" text-anchor="middle">HP 1</text>`, '生命降至 1・失去生命的 60% 轉為傷害');
    scene('v10BeakerBurn','入場：正面畫出有杯嘴、寬口、刻度與平底的實驗燒杯；蓄勢：敵方傷害滴進杯中；主動作：液面沸騰上升並沿杯嘴流向生命量表；揭示：最大生命增加；退場：燒杯平穩放回實驗台。',()=>`
        <path class="bb12-table" d="M24 333 H376"/><path class="bb12-beaker" d="M99 102 L99 282 Q99 309 121 310 H263 Q286 310 286 282 V102 L267 102 L257 89 H119 L109 102Z"/>
        <path class="bb12-rim" d="M95 102 H290"/><path class="bb12-liquid" d="M111 247 Q143 234 178 247 Q213 260 274 242 V287 Q274 299 259 299 H124 Q111 299 111 287Z"/>
        <path class="bb12-marks" d="M119 159 H144 M119 189 H153 M119 219 H144 M119 249 H153"/>
        <g class="bb12-bubbles"><circle cx="161" cy="233" r="10"/><circle cx="220" cy="212" r="8"/><circle cx="185" cy="184" r="6"/></g>
        <path class="bb12-impact" d="M334 54 L269 122 M302 99 L269 122 L290 132"/><path class="bb12-outflow" d="M284 103 Q335 113 336 179 Q338 228 354 243"/><text class="bb12-hp" x="323" y="288" text-anchor="middle">MAX HP ↑</text>`, '下次受到的傷害轉為最大生命');
    scene('v10PhoenixRise','入場：灰燼旋成鳥形的負空間；蓄勢：心口的火種緩慢搏動；主動作：成功時層層羽翼展開成完整鳳凰，失敗時火光熄滅、只剩灰影；揭示：實際復活結果；退場：火鳥升出畫框。',()=>`
        <g class="pr12-ash"><circle cx="90" cy="300" r="8"/><circle cx="133" cy="325" r="6"/><circle cx="275" cy="312" r="9"/><circle cx="315" cy="293" r="6"/></g><circle class="pr12-seed" cx="200" cy="225" r="23"/>
        ${phoenix}<path class="pr12-aura" d="M53 304 Q62 89 200 52 Q339 89 347 304"/>`,d=>d.result,[280,1590,3260,5200]);
    scene('v10PhoenixFlame','入場：完整鳳凰在敵牌前盤旋；蓄勢：一片尾羽燃成圓環；主動作：鳥翼帶火劃過敵牌，火環反向回捲到自身；揭示：火環封成護盾；退場：鳳凰由畫面上緣飛離。',()=>`
        <rect class="pf12-enemy" x="288" y="152" width="76" height="109" rx="8"/><text class="pf12-enemy-label" x="326" y="215" text-anchor="middle">敵</text>
        ${phoenix}<path class="pf12-orbit" d="M109 242 Q154 75 295 134 Q365 203 285 284 Q214 350 113 280"/><path class="pf12-slash" d="M259 179 L365 236"/>
        <path class="pf12-shield" d="M95 165 Q200 121 305 165 L292 270 Q247 319 200 340 Q153 319 108 270Z"/><text class="pf12-shield-label" x="200" y="252" text-anchor="middle">護盾</text>`, '下次攻擊依造成傷害 ×80% 獲得護盾');
    scene('v10PhoenixDive','入場：敵方牌面先覆上一道鳳凰翼影；蓄勢：鏡頭抬到雲層，完整鳳凰收翼瞄準；主動作：鳳凰沿斜線高速俯衝、翼尖切開畫格；揭示：敵牌被火羽擊穿；退場：鳳凰掠地重新升空。',d=>`
        <path class="pd12-cloud" d="M6 91 Q75 42 140 85 Q207 34 288 79 Q346 53 398 92"/>
        <rect class="pd12-target" x="270" y="241" width="88" height="99" rx="8"/><text class="pd12-target-label" x="314" y="295" text-anchor="middle">${escape(d.target || '對手')}</text>
        <path class="pd12-shadow" d="M52 318 Q118 287 201 319 Q120 342 52 318Z"/><path class="pd12-trail" d="M54 67 Q131 114 201 186 Q265 229 319 279"/>
        ${phoenix}<path class="pd12-cut" d="M240 197 L380 338"/><text class="pd12-sfx" x="300" y="185">俯衝！</text>`, '造成 80–200% ATK 傷害');
    scene('v10PhoenixAge','入場：完整鳳凰站在古老火木上；蓄勢：一圈圈羽色從尾端回流到頭冠；主動作：新金羽逐片生長，雙翼慢慢展開；揭示：攻擊力增加；退場：鳳凰帶著新羽緩緩升空。',()=>`
        <path class="pa12-perch" d="M24 327 Q171 287 379 327"/><circle class="pa12-halo" cx="200" cy="182" r="135"/>
        ${phoenix}<path class="pa12-new-plume a" d="M156 205 Q75 172 41 116 Q47 160 91 198 Q120 216 156 205Z"/><path class="pa12-new-plume b" d="M244 205 Q325 172 359 116 Q353 160 309 198 Q280 216 244 205Z"/>
        <path class="pa12-new-plume c" d="M196 264 Q164 344 132 385 Q210 351 215 273Z"/><text class="pa12-atk" x="200" y="358" text-anchor="middle">ATK +10</text>`, '攻擊力 +10');
    scene('v10FistSuper','入場：拳擊鈴和中央巨大的蓄力拳套出現；蓄勢：拳套像彈簧往後壓縮，兩枚爆擊指針同時升高；主動作：單發超拳把靶牌連同畫框推出；揭示：爆擊率與倍率各 +10%；退場：拳套縮回擂台角落。',()=>`
        <circle class="fs12-bell" cx="84" cy="91" r="35"/><path class="fs12-spring" d="M31 205 L67 180 L88 228 L110 179 L132 230 L154 184"/>
        <path class="fs12-glove" d="M146 174 Q160 136 184 149 Q205 117 232 142 Q261 122 275 159 Q308 160 306 193 Q297 216 268 222 L270 262 H159 V228 Q129 220 146 174Z"/>
        <rect class="fs12-target" x="292" y="154" width="65" height="126" rx="8"/><path class="fs12-shock" d="M233 179 L378 115 M241 216 L396 219 M233 249 L378 321"/>
        <g class="fs12-meters"><circle cx="125" cy="324" r="34"/><circle cx="254" cy="324" r="34"/><path d="M125 324 L148 304 M254 324 L277 304"/></g><text class="fs12-up" x="200" y="385" text-anchor="middle">+10%　+10%</text>`, '爆擊率 +10%・倍率 +10%');
    scene('v10GalileoFar','入場：鏡頭貼近望遠鏡的兩片透鏡；蓄勢：來襲彈道在鏡中被放大，折射出一條安全角度；主動作：伽利略沿安全角度閃避，透鏡把彈道反送；揭示：閃避與反彈；退場：鏡片收合成觀測筒。',()=>`
        <path class="gf12-tube" d="M52 158 L180 130 L180 260 L52 232Z"/><ellipse class="gf12-lens a" cx="175" cy="195" rx="20" ry="75"/><ellipse class="gf12-lens b" cx="255" cy="195" rx="20" ry="75"/>
        <path class="gf12-ray" d="M386 198 L272 198 M236 194 L197 170 L139 120"/><path class="gf12-reflect" d="M171 193 L285 105 L382 71"/>
        ${person('gf12-person','伽')}<path class="gf12-safe" d="M269 250 Q283 296 319 308"/><text class="gf12-word" x="310" y="358" text-anchor="middle">折返！</text>`, '80% 閃避下次攻擊・成功時 60% 反彈');
    scene('v10SunStorm','入場：地球上方的三個技能訊號燈亮起；蓄勢：太陽向外拋出多層環形衝擊波；主動作：衝擊波撞上地球磁場，極光幕布垂下遮住技能訊號；揭示：沉默兩回合與傷害；退場：極光逐漸消散。',()=>`
        <circle class="ss12-sun" cx="86" cy="126" r="58"/><circle class="ss12-earth" cx="300" cy="253" r="94"/>
        <g class="ss12-rings"><circle cx="86" cy="126" r="93"/><circle cx="86" cy="126" r="129"/><circle cx="86" cy="126" r="165"/></g>
        <path class="ss12-aurora" d="M218 45 Q239 144 225 293 Q246 204 268 82 Q283 180 293 298 Q320 180 351 74 Q350 199 372 303"/>
        <g class="ss12-skills"><rect x="246" y="305" width="35" height="35"/><rect x="289" y="305" width="35" height="35"/><rect x="332" y="305" width="35" height="35"/></g><text class="ss12-lock" x="306" y="276" text-anchor="middle">沉默</text>`, '40 傷害・沉默 2 回合');
    scene('v10SunFlare','入場：日食黑盤遮住太陽，只剩一圈耀眼日冕；蓄勢：日冕邊緣一處鼓起弧形閃焰；主動作：閃焰如拋出的火舌抽向敵方生命尺；揭示：生命尺折半；退場：日食盤滑出畫框。',d=>`
        <circle class="sf12-corona" cx="118" cy="165" r="88"/><circle class="sf12-eclipse" cx="124" cy="161" r="76"/>
        <path class="sf12-prominence" d="M149 95 Q242 18 267 84 Q237 66 213 114 Q266 92 279 142 Q240 119 197 162"/>
        <path class="sf12-lash" d="M188 173 Q284 47 365 148 Q321 111 295 182 Q338 158 381 212"/>
        <rect class="sf12-target" x="245" y="257" width="121" height="66" rx="7"/><text class="sf12-label" x="305" y="277" text-anchor="middle">${escape(d.target || '對手')}</text><path class="sf12-bar" d="M261 298 H349"/><path class="sf12-half" d="M310 286 V312"/>`, '造成目標當前 HP ×50% 傷害');
    scene('v10OppenEnergy','入場：質量與能量兩張透明紙在桌上重疊；蓄勢：公式 E=mc² 的等號亮起；主動作：透明紙各自翻到左右，印出兩張不同位置的愛因斯坦卡；揭示：實際加入兩張牌；退場：兩卡滑入牌組。',()=>`
        <rect class="oe12-sheet mass" x="114" y="101" width="121" height="171" rx="7"/><rect class="oe12-sheet energy" x="163" y="101" width="121" height="171" rx="7"/>
        <text class="oe12-mass" x="163" y="183" text-anchor="middle">m</text><text class="oe12-formula" x="220" y="197" text-anchor="middle">E = mc²</text>
        <path class="oe12-fold left" d="M201 111 Q174 193 45 221"/><path class="oe12-fold right" d="M201 111 Q230 193 355 221"/>
        <g class="oe12-card left"><rect x="28" y="195" width="135" height="126" rx="6"/><text x="95" y="262" text-anchor="middle">愛因斯坦</text></g>
        <g class="oe12-card right"><rect x="237" y="195" width="135" height="126" rx="6"/><text x="304" y="262" text-anchor="middle">愛因斯坦</text></g>`, '愛因斯坦 ×2 加入牌組');
    scene('v10OppenDeath','入場：控制室的三支輸出管道亮起；蓄勢：計畫值把旋鈕扭向低、中或高檔；主動作：只有被選管道通電，能量穿過其獨立效果圖示；揭示：該次實際傷害、治療或護盾；退場：控制室燈依序熄滅。',d=>`
        <rect class="ot12-console" x="52" y="84" width="296" height="253" rx="14"/><circle class="ot12-dial" cx="200" cy="157" r="47"/><path class="ot12-needle" d="M200 157 L245 131"/>
        <g class="ot12-lanes"><path class="low" d="M105 214 V280"/><path class="mid" d="M200 214 V280"/><path class="high" d="M295 214 V280"/></g>
        <g class="ot12-gates"><circle class="low" cx="105" cy="289" r="30"/><circle class="mid" cx="200" cy="289" r="30"/><circle class="high" cx="295" cy="289" r="30"/></g>
        <text class="ot12-gate-label" x="105" y="296" text-anchor="middle">傷</text><text class="ot12-gate-label" x="200" y="296" text-anchor="middle">癒</text><text class="ot12-gate-label" x="295" y="296" text-anchor="middle">盾</text>
        <text class="ot12-plan" x="200" y="165" text-anchor="middle">${escape(d.plan)}</text><path class="ot12-pulse" d="M55 350 H115 L132 335 L151 365 L167 350 H345"/>`,d=>d.result);
    scene('v10Orange','入場：由孩子視角看父親的完整背影與車站月台；蓄勢：父親繞過欄杆、吃力跨過鐵道；主動作：他在對岸抱起一袋橘子，再一步步回到孩子面前交出；揭示：吃到或落空的實際判定；退場：父親背影留在遠去的車窗裡。',d=>`
        <path class="or12-platform far" d="M0 115 H400 V183 H0Z"/><path class="or12-tracks" d="M0 237 H400 M0 275 H400 M0 313 H400"/><path class="or12-platform near" d="M0 338 H400 V400 H0Z"/>
        <path class="or12-rail" d="M71 176 V224 M162 176 V224 M253 176 V224 M344 176 V224 M60 186 H352"/>
        <g class="or12-father"><path d="M153 181 Q168 163 186 178 L204 248 L142 248Z"/><circle cx="169" cy="151" r="22"/><path d="M152 192 L123 227 M188 190 L216 224 M153 246 L140 292 M194 246 L211 291"/><path class="or12-pig-ear" d="M151 136 Q137 131 142 116 Q155 118 159 130 M181 130 Q191 115 201 121 Q200 134 188 140"/></g>
        <g class="or12-oranges"><circle cx="228" cy="208" r="13"/><circle cx="251" cy="207" r="13"/><circle cx="239" cy="188" r="13"/><path d="M215 215 Q238 243 265 214"/></g>
        <g class="or12-child"><circle cx="347" cy="253" r="18"/><path d="M333 271 L320 327 H374 L360 271Z"/></g><path class="or12-window" d="M27 25 H373 V373 H27Z M80 25 V373"/>`,d=>`${d.result} ${d.bonus}`,[300,1630,3400,5400]);
    scene('v10LiReturn','入場：舞台上的歌手李白手握麥克風，霓虹字「要是能重來」逐字亮起；蓄勢：黑膠唱針倒轉；主動作：舞台燈沿唱片反轉，歌手的影子變成李太白卡；揭示：李太白加入手牌；退場：舞台聚光熄滅。',()=>`
        <path class="lr12-stage" d="M0 323 H400"/><path class="lr12-spot" d="M198 28 L70 312 H330Z"/>
        ${person('lr12-singer','李白')}<path class="lr12-mic" d="M266 209 L286 127 M278 130 Q267 113 278 106 Q294 104 299 119 Q302 135 286 139Z"/>
        <circle class="lr12-record" cx="99" cy="99" r="53"/><circle class="lr12-record-hole" cx="99" cy="99" r="10"/><path class="lr12-needle" d="M33 29 L78 71"/>
        <text class="lr12-lyric" x="200" y="83" text-anchor="middle">要是能重來</text><path class="lr12-rewind" d="M116 134 Q82 190 159 213"/>
        <g class="lr12-card"><rect x="260" y="155" width="104" height="146" rx="7"/><text x="312" y="231" text-anchor="middle">李太白</text></g>`, '李太白加入手牌');
    scene('v10Curry','入場：三分線外的 30 號球員以完整身形運球；蓄勢：急停收球，防守者撲到身前；主動作：高弧三分越過封蓋、落向籃框；揭示：命中時球員做晚安慶祝，未命中時球彈框且不慶祝；退場：場燈收束。',d=>`
        <path class="cu12-floor" d="M0 318 H400 M54 318 Q200 211 346 318"/><path class="cu12-line" d="M18 335 Q200 115 382 335"/>
        <g class="cu12-player"><path d="M102 214 Q121 191 143 212 L153 279 H94Z"/><circle cx="121" cy="185" r="21"/><path d="M104 224 L77 256 M143 224 L162 195 M104 277 L83 326 M145 277 L160 328"/><text x="121" y="250" text-anchor="middle">30</text></g>
        <g class="cu12-defender"><path d="M209 231 L236 215 L257 280 H206Z"/><circle cx="232" cy="198" r="19"/><path d="M213 235 L184 199 M250 235 L260 178 M218 277 L200 325 M246 278 L270 325"/></g>
        <circle class="cu12-ball" cx="74" cy="285" r="17"/><path class="cu12-arc" d="M151 188 Q269 38 344 159"/><path class="cu12-rim" d="M318 179 H380 M342 180 L351 225 L370 225 L378 180"/>
        <text class="cu12-swsh" x="281" y="112">${/未命中/.test(d.result) ? 'CLANG!' : 'SWISH!'}</text><g class="cu12-night"><path d="M95 191 L120 182 L142 192 M103 223 L121 237 L144 222"/><text x="121" y="151" text-anchor="middle">晚安</text></g>`,d=>d.result,[290,1660,3410,5400]);
    // Detail-only feedback: preserve the drink, poem and Manhattan concepts.
    scene('v10LiDrink','入場：頭、軀幹與四肢相連的李白站在月下舉杯；蓄勢：酒液停在杯口等判定；主動作：命中時酒劍射向右側敵牌，失手時酒液往左回灑到自己；揭示：實際傷害；退場：人物放下酒杯。',d=>`
        <circle class="ld12-moon" cx="316" cy="100" r="47"/>${person('ld12-poet','李白')}
        <path class="ld12-cup" d="M264 201 H300 L294 232 Q282 247 270 232Z"/><path class="ld12-wine" d="M277 208 Q289 180 310 188"/>
        <path class="ld12-success" d="M291 211 Q337 180 389 148 M345 144 L389 148 L368 173"/><path class="ld12-failure" d="M278 211 Q222 152 156 193 M182 169 L156 193 L196 199"/>
        <rect class="ld12-target" x="313" y="237" width="70" height="77" rx="7"/><text class="ld12-target-label" x="348" y="284" text-anchor="middle">敵</text>`,d=>d.result);
    scene('v10LiPoem','入場：竹簡一片片落成詩行；蓄勢：墨滴停在句末；主動作：文字化作一筆寬大的水墨橫掃，如浪潮撞上敵牌；揭示：60 傷害與 ATK +5；退場：墨跡淡成空白竹簡。',()=>`
        <g class="lp12-slats"><rect x="42" y="85" width="52" height="209"/><rect x="99" y="85" width="52" height="209"/><rect x="156" y="85" width="52" height="209"/><rect x="213" y="85" width="52" height="209"/></g>
        <text class="lp12-chars" x="154" y="200" text-anchor="middle">吟　詩</text><circle class="lp12-drop" cx="243" cy="83" r="15"/>
        <path class="lp12-sweep" d="M33 266 Q100 230 158 248 Q216 213 290 248 Q342 232 388 185 Q346 286 272 300 Q203 283 141 318 Q83 309 33 266Z"/>
        <rect class="lp12-target" x="312" y="92" width="63" height="82" rx="7"/><text class="lp12-gain" x="259" y="348">ATK +5</text>`, '60 傷害・ATK +5');
    scene('v10OppenPlan','入場：機密檔案與八格計畫刻度展開；蓄勢：報告逐份歸檔；主動作：達八格時掀開遮布，露出短粗圓柱、鈍圓彈頭與尾翼的原子彈；揭示：實際計畫值；退場：檔案櫃鎖上。',d=>`
        <rect class="op12-file" x="43" y="105" width="314" height="239" rx="9"/><text class="op12-title" x="200" y="144" text-anchor="middle">MANHATTAN PROJECT</text>
        <g class="op12-ticks">${Array.from({length:8},(_,i)=>`<rect class="${i < Number(d.plan) ? 'lit' : ''}" x="${75+i*32}" y="291" width="24" height="26"/>`).join('')}</g>
        <g class="op12-bomb"><path d="M109 122 H270 Q317 122 326 166 Q317 210 270 210 H109 Q88 210 88 191 V141 Q88 122 109 122Z"/><path d="M102 137 L59 107 V139 L88 166 L59 194 V226 L102 195Z"/><path d="M115 124 V209 M262 124 V209"/><circle cx="205" cy="166" r="21"/><path d="M205 145 V187 M184 166 H226"/></g>
        <path class="op12-cloth" d="M137 35 H263 V276 H137Z"/><text class="op12-count" x="200" y="372" text-anchor="middle">${escape(d.plan)} / 8</text>`,d=>Number(d.plan) >= 8 ? `計畫 ${d.plan}・原子彈解鎖` : `計畫值增加至 ${d.plan}`);
})(window);
