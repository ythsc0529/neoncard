/* Fourth gallery review: thirty individually staged scenes. The shared player
 * only schedules phase changes and removes the layer after the result. */
(function (global) {
    const motion = global.SignatureMotion;
    if (!motion) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const descriptions = {};
    const registry = global.SignatureMotionV10?.registry || [];
    const card = (x, y, name, cls = '') => `<g class="s13-card ${cls}"><rect x="${x}" y="${y}" width="112" height="145" rx="9"/><text x="${x + 56}" y="${y + 78}" text-anchor="middle">${esc(name)}</text></g>`;
    const figure = (x, y, cls = '') => `<g class="s13-figure ${cls}" transform="translate(${x} ${y})"><circle cx="0" cy="-48" r="22"/><path d="M0 -23 L0 48 M0 0 L-35 25 M0 0 L35 25 M0 48 L-28 90 M0 48 L29 90"/></g>`;
    function scene(kind, description, art, verdict, sample = {}, times = [260, 1360, 3150, 5400]) {
        if (!motion.scenes[kind] && !kind.startsWith('moment')) throw new Error(`Missing storyboard: ${kind}`);
        descriptions[kind] = description;
        const old = registry.find(item => item.kind === kind);
        if (old) old.description = description;
        motion.scenes[kind] = {
            character: true, duration: times[3], cues: [[times[0], 1], [times[1], 2], [times[2], 3]],
            markup(input = {}) {
                const d = { ...sample, ...(old?.data || {}), ...input };
                const result = typeof verdict === 'function' ? verdict(d) : verdict;
                const failed = d.fatal || d.success === false || d.name === '空手而回' || /失敗|落空|未命中|失手/.test(d.result || '');
                const branch = kind === 'v10OppenDeath' ? ` s13-plan-${Number(d.plan) < 3 ? 'low' : Number(d.plan) <= 6 ? 'mid' : 'high'}` : '';
                return `<div class="s13-stage s13-${kind}${failed ? ' s13-fail' : ''}${branch}">
                    <div class="s13-grain"></div><header class="s13-heading"><small>NEONCARD / 專屬分鏡</small><b>${esc(old?.title || descriptions[kind].split('｜')[0])}</b></header>
                    <svg class="s13-art" viewBox="0 0 400 400" role="img" aria-label="${esc(old?.title || kind)}動畫">${art(d)}</svg>
                    <div class="s13-verdict"><small>RESULT / 結果揭示</small><strong>${esc(result)}</strong></div>
                </div>`;
            }
        };
    }

    scene('basketball','堯冥・打籃球｜入場：鏡頭從籃框正下方仰望，堯冥持球從畫格底部起跳；蓄勢：背板與敵牌在同一個籃框後對齊；主動作：堯冥雙手灌籃，背板震出漫畫裂紋；揭示：30 傷害，籃球在網下變成備戰卡；退場：堯冥落地、籃網回盪。',d=>`
        <rect class="yb13-backboard" x="92" y="61" width="216" height="143" rx="6"/><path class="yb13-hoop" d="M98 205 H302 L274 262 H126Z M131 261 L158 314 M270 261 L241 314 M164 263 L183 315 M235 263 L216 315"/>
        <path class="yb13-shatter" d="M199 89 L166 125 L186 152 L149 183 M201 90 L239 130 L213 151 L253 187"/>${figure(200,204,'yb13-player')}<circle class="yb13-ball" cx="199" cy="159" r="30"/>
        ${card(269,238,d.name || '籃球','yb13-reward')}<text class="yb13-sfx" x="42" y="139">灌！</text>`,d=>`30 傷害・${d.name || '籃球'}加入備戰區`,{name:'籃球',damage:30});
    scene('photocopy','影印機・複印｜入場：目標角色卡被送入玻璃掃描台；蓄勢：掃描光帶從卡首走到卡尾；主動作：紙張從另一側印出，墨色輪廓逐步變成完整複製卡；揭示：顯示實際複印的角色；退場：原卡與複製卡分向兩側。',d=>`
        ${card(45,112,d.name || '對手','pc13-original')}<rect class="pc13-glass" x="146" y="112" width="110" height="162" rx="8"/><path class="pc13-scan" d="M154 143 H248"/>
        <path class="pc13-paper" d="M274 112 H374 V285 H274Z"/>${card(267,139,d.name || '對手','pc13-copy')}<path class="pc13-arrow" d="M155 304 H282 M261 287 L282 304 L261 321"/>`,d=>`複印完成・${d.name || '對手角色'}加入備戰區`,{name:'魔眼'});
    scene('heroShop','勇者・商店｜入場：流動商人的布棚在勇者面前展開；蓄勢：劍、盾、鞋三件實物逐一亮相；主動作：勇者把選中的裝備從架上取下並裝進背包；揭示：顯示實際取得的裝備；退場：商棚捲起、勇者背包鼓起。',d=>`
        <path class="hs13-awning" d="M35 92 H359 L336 133 H59Z"/><path class="hs13-stall" d="M54 134 V300 H341 V134 M54 243 H341"/>
        <path class="hs13-sword" d="M104 155 V229 M87 198 H121"/><path class="hs13-shield" d="M170 164 L211 173 L205 215 L190 231 L175 215Z"/><path class="hs13-shoe" d="M259 204 L277 181 L290 201 L321 215 L317 232 H258Z"/>
        ${figure(85,241,'hs13-hero')}<path class="hs13-bag" d="M100 235 Q146 213 155 251 L148 303 H109Z"/><text class="hs13-item" x="235" y="300">${esc(d.name || '裝備')}</text>`,d=>`勇者取得 ${d.name || '裝備'}`,{name:'劍'});
    scene('heroShoes','勇者・跑步｜入場：勇者把鞋帶綁緊，起跑線與三座高欄逐一升起；蓄勢：敵方箭矢貼著跑道追來；主動作：勇者連續跨欄，最後一躍讓箭矢撞上欄架；揭示：閃避率增加 5%；退場：勇者越過終點線。',()=>`
        <path class="hr13-track" d="M12 325 H389 M18 365 H385"/><g class="hr13-hurdles"><path d="M71 299 V218 H135 V299 M179 299 V187 H244 V299 M289 299 V216 H353 V299"/></g>
        <g class="hr13-runner">${figure(0,0)}<path class="hr13-shoes" d="M-39 84 L-23 78 L-17 91 L-36 96Z M18 84 L35 78 L42 91 L22 96Z"/></g>
        <path class="hr13-projectile" d="M16 294 H161 M140 276 L161 294 L140 312"/><path class="hr13-prints" d="M58 316 L86 316 M156 316 L184 316 M265 316 L292 316"/><text class="hr13-miss" x="248" y="83">MISS!</text>`, '閃避率 +5%');
    scene('demonPeck','魔王・啄食｜入場：魔王肩上的黑喙魔鳥張翼，魔穢在下方逃散；蓄勢：鳥喙對準第一隻魔穢；主動作：魔鳥連續俯身啄食，紅色生命滴沿翅膀回到魔王；揭示：顯示實際消耗數與回復生命；退場：魔鳥落回肩頭。',d=>`
        <path class="dp13-king" d="M44 140 Q82 79 120 140 L135 311 H27Z"/><circle class="dp13-king-head" cx="82" cy="105" r="29"/>
        <g class="dp13-bird"><path d="M139 150 Q196 66 242 146 Q278 190 226 221 Q178 239 139 150Z"/><path d="M208 132 Q267 91 339 115 Q295 149 230 174Z"/><path d="M228 182 L303 203 L233 213Z"/><circle cx="214" cy="160" r="5"/></g>
        <g class="dp13-minions"><circle cx="68" cy="307" r="22"/><circle cx="151" cy="337" r="22"/><circle cx="325" cy="304" r="22"/></g>
        <path class="dp13-pull" d="M282 218 Q271 268 179 307 M265 214 Q220 251 83 298"/><path class="dp13-pulse" d="M38 252 H59 L72 233 L85 271 L99 241 H125"/><text class="dp13-count" x="200" y="386" text-anchor="middle">吃下 ${esc(d.count ?? 2)} 隻・HP +${esc(d.heal ?? 30)}</text>`,d=>`消耗魔穢 ${d.count ?? 2}・回復 ${d.heal ?? 30} HP`,{count:2,heal:30});
    scene('probabilityPassive','概率學・概率｜入場：一張生存判定表從畫面上方翻下；蓄勢：機率指針停在這次實際的百分比；主動作：骰球滾過生與死兩道門檻；揭示：依實際判定亮起存活或死亡；退場：判定表蓋章歸檔。',d=>`
        <path class="pp13-curve" d="M50 272 Q94 265 120 171 Q153 80 197 156 Q225 246 347 272"/><path class="pp13-axis" d="M45 280 H357 M199 95 V284"/>
        <circle class="pp13-die" cx="92" cy="254" r="26"/><text class="pp13-chance" x="200" y="81" text-anchor="middle">${esc(d.chance ?? 35)}%</text>
        <rect class="pp13-gate alive" x="43" y="299" width="124" height="61"/><text x="105" y="338" text-anchor="middle">存活</text><rect class="pp13-gate dead" x="235" y="299" width="124" height="61"/><text x="297" y="338" text-anchor="middle">死亡</text>
        <path class="pp13-pointer" d="M200 167 L${d.fatal ? 299 : 103} 300"/>`,d=>`生存判定 ${d.chance ?? 35}%・${d.fatal ? '死亡' : '存活'}`,{chance:35,fatal:false});
    scene('probabilityZero','概率學・概率為0｜入場：黑板上寫著三道關於灼燒、暈眩與減益的算式；蓄勢：粉筆在每道算式後乘上 0；主動作：等號右邊依序變成三個巨大的 0，狀態文字被板擦掃去；揭示：實際免疫回合數；退場：黑板只留下 0。',d=>`
        <rect class="pz13-board" x="24" y="55" width="353" height="295" rx="9"/><g class="pz13-equations"><text x="55" y="135">灼燒 × 0 = 0</text><text x="55" y="215">暈眩 × 0 = 0</text><text x="55" y="295">減益 × 0 = 0</text></g>
        <path class="pz13-chalk" d="M231 141 L282 157 M235 221 L286 237 M232 301 L285 316"/><path class="pz13-eraser" d="M46 99 H143 V328 H46Z"/><text class="pz13-turns" x="200" y="386" text-anchor="middle">${esc(d.turns ?? 3)} 回合免疫</text>`,d=>`狀態效果無效・免疫 ${d.turns ?? 3} 回合`,{turns:3});
    scene('ordinary','一般・你也是很一般｜入場：彩色角色肖像站在照相亭一側；蓄勢：一般本人按下單色快門；主動作：閃光過後，出口吐出一張失去造型的灰白證件照；揭示：實際原角色變為一般般，HP 與 ATK 都是 1；退場：相片滑入對手備戰區。',d=>`
        ${card(15,145,d.from || '原角色','od13-source')}<rect class="od13-booth" x="147" y="78" width="110" height="235" rx="11"/><circle class="od13-camera" cx="202" cy="155" r="34"/>
        <path class="od13-shutter" d="M125 107 L161 137 M127 185 L160 167 M274 130 L312 92 M268 171 L313 191"/>${card(275,145,d.name || '一般般','od13-output')}
        <text class="od13-stats" x="327" y="329" text-anchor="middle">HP 1 / ATK 1</text>`,d=>`${d.from || '原角色'} → ${d.name || '一般般'}・HP 1 / ATK 1`,{from:'魔眼',name:'一般般'});
    scene('soccerKick','足球・踢足球｜入場：場邊哨聲與草地白線先入鏡；蓄勢：球員擺腿、對手牌站在球門前；主動作：一記貼地旋球繞過防守擊中對手；揭示：每回合持續傷害貼在目標牌上；退場：球沿邊線滾走。',d=>`
        <path class="sk13-pitch" d="M0 317 H400 M41 317 V126 H365 V317 M254 126 V317"/>${figure(81,199,'sk13-player')}<path class="sk13-kick" d="M81 248 L155 287"/>
        <circle class="sk13-ball" cx="161" cy="293" r="24"/><path class="sk13-curve" d="M157 299 Q245 344 296 240"/>${card(273,143,d.target || '對手','sk13-target')}<text class="sk13-dot" x="328" y="325" text-anchor="middle">−${esc(d.damage ?? 5)}/回合</text>`,d=>`${d.target || '對手'} 每回合 −${d.damage ?? 5}`,{target:'對手',damage:5});

    scene('momentSleepWake','神益州・晚安（甦醒）｜入場：整張夢境畫格仍被深藍色棉被蓋住；蓄勢：天邊透入一道晨光、睡者眼睛張開；主動作：睡者自行掀開棉被，Z 字碎成晨鳥；揭示：顯示實際甦醒角色恢復行動；退場：晨光填滿畫格。',d=>`
        <path class="wk13-window" d="M37 74 H364 V283 H37Z M199 74 V283"/><circle class="wk13-sun" cx="309" cy="122" r="39"/><path class="wk13-blanket" d="M61 279 Q190 215 337 279 V347 H61Z"/>
        ${figure(199,172,'wk13-sleeper')}<path class="wk13-z" d="M67 157 H123 L69 203 H126 M107 113 H143 L111 146 H146"/><path class="wk13-birds" d="M241 97 Q250 89 259 97 M270 78 Q280 70 290 78"/>
        <text class="wk13-name" x="200" y="373" text-anchor="middle">${esc(d.character || '角色')} 醒來</text>`,d=>`${d.character || '角色'} 恢復行動`,{character:'魔眼',awake:true});
    scene('momentReplace','不平凡・註定平凡｜入場：兩位玩家的備戰名冊並排攤開；蓄勢：命運轉輪依序指向各自的舊角色；主動作：兩張新角色卡分別覆蓋舊欄，而不是同一張卡替換全場；揭示：逐一顯示實際替換對照；退場：名冊收起。',d=>`
        <path class="rp13-book" d="M24 95 Q108 66 199 93 Q293 66 376 95 V325 Q280 295 199 329 Q108 295 24 325Z M199 93 V329"/>
        ${(d.changes || []).slice(0,2).map((c,i)=>`<g class="rp13-row row-${i}"><text x="${i ? 285 : 112}" y="140" text-anchor="middle">${esc(c.player || `玩家${i+1}`)}</text><text class="rp13-old" x="${i ? 285 : 112}" y="199" text-anchor="middle">${esc(c.from || '原角色')}</text><path d="M${i ? 258 : 84} 222 H${i ? 313 : 140}"/><text class="rp13-new" x="${i ? 285 : 112}" y="282" text-anchor="middle">${esc(c.to || '新角色')}</text></g>`).join('')}
        <circle class="rp13-wheel" cx="199" cy="211" r="34"/><text class="rp13-wheel-label" x="199" y="221" text-anchor="middle">換</text>`,d=>(d.changes || []).length ? d.changes.map(c=>`${c.player || '玩家'}：${c.from || '原角色'} → ${c.to || '新角色'}`).join('／') : '備戰區沒有可替換角色',{changes:[{player:'玩家1',from:'戰士',to:'魔眼'},{player:'玩家2',from:'勇者',to:'灰塵'}]});
    scene('machine','機器之神合成｜入場：I、II、III 三架不同機體各佔一格；蓄勢：磁軌把三架機體拉向中央空骨架；主動作：四肢、胸甲和頭部依序鎖入成完整巨像；揭示：機器之神現身；退場：合成機庫亮起綠燈。',d=>`
        <g class="mg13-parts"><rect x="20" y="138" width="75" height="101"/><text x="57" y="199" text-anchor="middle">I</text><rect x="303" y="138" width="75" height="101"/><text x="341" y="199" text-anchor="middle">II</text><rect x="162" y="20" width="76" height="93"/><text x="200" y="78" text-anchor="middle">III</text></g>
        <path class="mg13-rails" d="M95 185 L162 192 M303 185 L239 192 M200 113 V155"/><g class="mg13-god"><path d="M148 162 H253 L275 275 H122Z"/><rect x="171" y="104" width="59" height="67" rx="9"/><path d="M139 190 L90 267 M261 190 L310 267 M160 273 L136 352 M241 273 L263 352"/><circle cx="200" cy="210" r="30"/></g><text class="mg13-name" x="200" y="390" text-anchor="middle">${esc(d.to || '機器之神')}</text>`,d=>`${d.to || '機器之神'} 合成完成`,{to:'機器之神'});

    scene('v10ZhouPassive','周瑜・既生瑜何生亮｜入場：周瑜與孔明的影子隔著赤壁河面相望；蓄勢：對岸一封計策信隨箭飛來；主動作：周瑜以羽扇把信與箭分開，箭改道、信落在盾前；揭示：閃避與減傷各 15%；退場：河面上的兩道倒影散開。',()=>`
        <path class="zp13-river" d="M0 266 Q66 245 133 266 T266 266 T400 266 M0 303 Q66 282 133 303 T266 303 T400 303"/>${figure(81,145,'zp13-yu')}${figure(316,145,'zp13-liang')}
        <path class="zp13-fan" d="M84 222 Q136 132 192 182 Q142 219 84 222Z M86 223 L164 174"/><path class="zp13-arrow" d="M369 175 H206 M233 155 L206 175 L233 195"/><rect class="zp13-letter" x="179" y="182" width="58" height="39"/><path class="zp13-divert" d="M205 175 Q164 106 114 99"/>`, '閃避 15%・減傷 15%');
    scene('v10ZhouCall','周瑜・呼喚｜入場：周瑜在船頭點燃一支信號火炬；蓄勢：火光在水面反射成遠方三聲回應；主動作：黃蓋的戰船劃開浪花駛到近景；揭示：黃蓋加入備戰區；退場：周瑜收起火炬，戰船越過畫框。',d=>`
        <path class="zc13-water" d="M0 249 Q50 226 100 249 T200 249 T300 249 T400 249 M0 305 Q50 282 100 305 T200 305 T300 305 T400 305"/>
        ${figure(73,128,'zc13-yu')}<path class="zc13-torch" d="M112 151 L128 79 M119 82 Q99 52 126 29 Q125 55 146 65 Q150 79 119 82Z"/>
        <path class="zc13-boat" d="M167 249 H379 L345 286 H203Z M267 121 V246 M269 130 L345 224 H269Z"/><text class="zc13-flag" x="277" y="194">${esc(d.name || '黃蓋')}</text><path class="zc13-wake" d="M169 294 Q98 268 21 301"/>`,d=>`${d.name || '黃蓋'}加入備戰區`,{name:'黃蓋'});
    scene('v10Royal','英國紳士・皇室｜入場：紳士手持權杖走入宮廷畫框；蓄勢：王室璽印在權杖上亮起；主動作：權杖敲地展開圓形防護，敵方攻擊碎成金色生命刻度；揭示：免傷與轉化的最大生命；退場：紳士收杖鞠躬。',()=>`
        <path class="ry13-palace" d="M25 276 V74 H375 V276 M54 74 V276 M346 74 V276 M89 73 Q200 -15 312 73"/>${figure(187,169,'ry13-gent')}<path class="ry13-hat" d="M148 116 H225 M162 110 V67 H211 V110Z"/>
        <path class="ry13-cane" d="M251 163 V316 M251 163 Q270 147 283 165"/><circle class="ry13-seal" cx="251" cy="197" r="77"/><path class="ry13-hit" d="M377 196 H303 M329 178 L303 196 L329 214"/>
        <g class="ry13-coins"><circle cx="307" cy="256" r="14"/><circle cx="334" cy="283" r="13"/><circle cx="288" cy="304" r="12"/></g><text class="ry13-hp" x="199" y="365" text-anchor="middle">MAX HP ↑</text>`, '下一次免疫傷害・其中 80% 轉為最大生命');
    scene('v10Snipe','赫特・狙擊｜入場：桌面上一枚刻著赫特名字的子彈被推入槍膛；蓄勢：扳機、閉氣線與遠方敵牌分別佔據三個特寫格；主動作：扳機扣下，彈殼跳出，一條彈道貫穿三格；揭示：敵牌只有一處命中孔與 50 傷害；退場：槍膛空轉。',d=>`
        <path class="sn13-panels" d="M25 68 H128 V315 H25Z M147 68 H252 V315 H147Z M271 68 H375 V315 H271Z"/>
        <path class="sn13-cartridge" d="M50 164 H97 L112 180 L97 197 H50Z M44 161 V200"/><text class="sn13-name" x="76" y="236" text-anchor="middle">赫特</text>
        <path class="sn13-trigger" d="M166 103 H234 V187 H216 Q205 230 186 225 L184 190 H166Z M191 184 Q225 173 221 209"/>
        ${card(266,120,d.target || '對手','sn13-victim')}<path class="sn13-bullet" d="M108 179 H320"/><circle class="sn13-hole" cx="321" cy="195" r="12"/><path class="sn13-shell" d="M221 193 Q251 236 231 271"/>`, '狙擊・50 傷害',{target:'對手'});
    scene('v10ChefCook','廚師・煮｜入場：主廚推著空餐車進入畫框；蓄勢：食材依序下鍋、爐火由小轉大；主動作：主廚掀蓋，蒸氣凝成一份可用的食物牌；揭示：食物資源增加；退場：主廚把鍋送上餐車。',()=>`
        <path class="cc13-cart" d="M44 297 H359 M66 297 L80 350 H326 L339 297 M111 353 A16 16 0 1 0 112 353 M289 353 A16 16 0 1 0 290 353"/>
        <path class="cc13-pot" d="M92 190 H303 L282 291 H113Z M69 207 H90 M306 207 H332"/><path class="cc13-lid" d="M102 183 Q198 135 295 183 M184 143 H215"/>
        <g class="cc13-veg"><circle cx="143" cy="107" r="14"/><circle cx="196" cy="92" r="16"/><circle cx="248" cy="112" r="13"/></g><path class="cc13-flame" d="M156 306 Q145 276 168 262 Q167 286 188 296 Q193 274 217 261 Q211 286 233 306Z"/>
        ${card(251,52,'食物','cc13-food')}`, '食物資源 +1');
    scene('v10ChefServe','廚師・吃我的食物啦｜入場：主廚推來裝滿食物的餐盤；蓄勢：餐盤在桌面旋轉，食物數量化成力量刻度；主動作：主廚以單手把餐盤滑過整張長桌，撞上對手；揭示：食物數量乘攻擊力的傷害；退場：空餐盤回彈。',d=>`
        <path class="cs13-table" d="M20 295 H385 M54 295 V359 M350 295 V359"/><path class="cs13-plate" d="M85 240 Q143 273 201 240 M98 243 Q143 207 188 243"/>
        <g class="cs13-food"><circle cx="125" cy="210" r="19"/><circle cx="157" cy="197" r="18"/><circle cx="181" cy="218" r="15"/></g>${figure(55,188,'cs13-chef')}
        <path class="cs13-slide" d="M192 245 H334 M312 225 L334 245 L312 265"/>${card(276,108,d.target || '對手','cs13-target')}<text class="cs13-mult" x="203" y="342" text-anchor="middle">食物 × ATK</text>`, '造成食物數量 × ATK 傷害',{target:'對手'});
    scene('v10FistPassive','拳・爆擊｜入場：五張拳館練習紙貼上牆，拳手站在最後一張前；蓄勢：拳套敲出前四枚爆擊紅印；主動作：最後一拳把第五張練習紙打穿，露出背後的拳王入口；揭示：顯示實際爆擊率與進化準備；退場：拳手走向入口。',d=>`
        <path class="fp13-wall" d="M22 70 H378 V327 H22Z"/><g class="fp13-sheets"><rect x="37" y="117" width="62" height="105"/><rect x="105" y="117" width="62" height="105"/><rect x="173" y="117" width="62" height="105"/><rect x="241" y="117" width="62" height="105"/><rect x="309" y="117" width="62" height="105"/></g>
        <g class="fp13-marks"><circle cx="68" cy="164" r="17"/><circle cx="136" cy="164" r="17"/><circle cx="204" cy="164" r="17"/><circle cx="272" cy="164" r="17"/><circle cx="340" cy="164" r="17"/></g>
        <path class="fp13-glove" d="M126 250 Q149 213 175 233 Q190 214 207 233 Q229 215 243 241 Q267 256 248 285 H154Z"/><path class="fp13-door" d="M309 95 H376 V302 H309Z"/><text class="fp13-king" x="341" y="260" text-anchor="middle">拳王</text><text class="fp13-rate" x="199" y="359" text-anchor="middle">爆擊 ${esc(d.rate ?? 55)}%</text>`,d=>`爆擊率 ${d.rate ?? 55}%・準備進化`,{rate:55});
    scene('v10SunStorm','太陽・太陽風暴｜入場：太陽表面的黑子在畫面左側裂開；蓄勢：磁弧連接黑子並拉成長長的電漿帶；主動作：電漿帶直接掠過右側三張敵方技能牌，逐張燒掉牌面文字；揭示：40 傷害與沉默 2 回合；退場：只剩熄滅的三張牌。',()=>`
        <path class="ss13-surface" d="M0 39 Q199 10 228 188 Q240 286 18 378Z"/><circle class="ss13-spot a" cx="79" cy="124" r="22"/><circle class="ss13-spot b" cx="166" cy="240" r="27"/>
        <path class="ss13-field" d="M79 123 Q153 17 213 94 Q263 159 166 239"/><path class="ss13-wave" d="M166 232 Q267 96 331 194 Q286 176 254 240 Q341 201 396 277"/>
        <g class="ss13-skills"><rect x="264" y="70" width="96" height="72"/><rect x="274" y="163" width="96" height="72"/><rect x="264" y="258" width="96" height="72"/><text x="312" y="114" text-anchor="middle">技能一</text><text x="322" y="207" text-anchor="middle">技能二</text><text x="312" y="302" text-anchor="middle">技能三</text></g>
        <path class="ss13-blackout" d="M254 110 H374 M262 202 H384 M250 297 H378"/>`, '40 傷害・沉默 2 回合');
    scene('v10Steal','小偷・偷｜入場：敵方備戰櫃的每張牌都有不同鎖孔；蓄勢：小偷以一把細鉤撬開真正的目標格；主動作：被選牌沿暗道滑向我方備戰櫃；揭示：顯示實際偷得的牌，空手時留空格；退場：櫃門悄悄合上。',d=>`
        <rect class="st13-enemy" x="25" y="111" width="147" height="210" rx="8"/><rect class="st13-ours" x="241" y="111" width="137" height="210" rx="8"/>
        ${card(46,142,d.name === '空手而回' ? '?' : d.name || '目標','st13-card')}<path class="st13-lock" d="M169 160 V120 Q190 97 210 120 V160 M164 160 H215 V218 H164Z"/><path class="st13-pick" d="M196 234 L218 190 L260 168"/>
        <path class="st13-passage" d="M177 277 H240 M220 260 L240 277 L220 294"/><text class="st13-label" x="99" y="86" text-anchor="middle">敵方備戰</text><text class="st13-label" x="310" y="86" text-anchor="middle">我方備戰</text>`,d=>d.name === '空手而回' ? d.name : `${d.name || '目標'}轉入我方備戰區`,{name:'赫特'});
    scene('v10LiDrink','李白・喝酒｜入場：李白坐在酒肆長桌左側，人物頭與身體完整相連；蓄勢：酒杯在指尖旋轉，右側敵牌成為目標；主動作：李白把杯子沿桌面擲出，命中時杯子撞碎敵牌，失手時沿桌緣反彈回自己；揭示：依實際判定顯示傷害；退場：空桌留下一圈酒漬。',d=>`
        <path class="ld13-tavern" d="M18 84 H381 V142 H18Z M49 84 V142 M351 84 V142"/><path class="ld13-table" d="M28 271 H371 M56 271 V341 M341 271 V341"/>
        ${figure(91,175,'ld13-li')}<path class="ld13-hair" d="M65 127 Q89 96 117 125 L121 151 H65Z"/><path class="ld13-cup" d="M133 203 H174 L168 229 H139Z M153 229 V241"/>
        ${card(266,111,d.target || '對手','ld13-target')}<path class="ld13-shot" d="M174 223 Q223 187 280 219"/><path class="ld13-backfire" d="M175 229 Q125 267 70 242"/><path class="ld13-shatter" d="M281 210 L320 165 M289 226 L336 227 M272 239 L311 268"/>
        <text class="ld13-sfx" x="193" y="370" text-anchor="middle">${/失手/.test(d.result || '') ? '失手！' : '碰！'}</text>`,d=>d.result || '命中！100 傷害',{result:'命中！100 傷害',target:'對手'});
    scene('v10LiPoem','李白・吟詩｜入場：夜湖倒映一輪明月，李白的影子站在岸邊；蓄勢：一句詩化成倒影浮在水面；主動作：詩字墜入倒影，三圈水墨漣漪依序擴大，把對岸敵牌震開；揭示：60 傷害與 ATK +5；退場：湖面恢復平靜。',()=>`
        <circle class="lp13-moon" cx="215" cy="95" r="52"/><path class="lp13-shore" d="M0 274 Q83 250 155 270 Q283 252 400 271"/>${figure(76,164,'lp13-poet')}
        <text class="lp13-verse" x="220" y="177" text-anchor="middle">舉杯邀明月</text><path class="lp13-reflection" d="M215 158 L180 305 M215 158 L250 305"/>
        <circle class="lp13-ripple a" cx="218" cy="294" r="37"/><circle class="lp13-ripple b" cx="218" cy="294" r="77"/><circle class="lp13-ripple c" cx="218" cy="294" r="116"/>
        ${card(280,167,'敵','lp13-target')}<text class="lp13-atk" x="315" y="367" text-anchor="middle">ATK +5</text>`, '60 傷害・ATK +5');
    scene('v10OppenEnergy','奧本海默・質能守恆｜入場：黑板上質量砝碼與能量光球分置兩端；蓄勢：E=mc² 的等號把兩者拉到同一刻度；主動作：砝碼和光球各自壓印一張愛因斯坦牌；揭示：兩張牌分別加入牌組；退場：黑板合起。',()=>`
        <rect class="oe13-board" x="22" y="60" width="356" height="278" rx="8"/><path class="oe13-scale" d="M200 115 V276 M93 278 H308 M100 169 H300 M102 169 L81 225 H124Z M299 169 L278 225 H321Z"/>
        <rect class="oe13-weight" x="86" y="199" width="34" height="30"/><circle class="oe13-energy" cx="300" cy="207" r="23"/><text class="oe13-equation" x="200" y="102" text-anchor="middle">E = mc²</text>
        ${card(46,196,'愛因斯坦','oe13-left')}${card(243,196,'愛因斯坦','oe13-right')}`, '愛因斯坦 ×2 加入牌組');
    scene('v10OppenDeath','奧本海默・死神｜入場：暗房中的老式放映機轉動，膠卷標出本次計畫值；蓄勢：光束穿過一格底片投向銀幕；主動作：低計畫映出爆光，中計畫映出療傷與爆光，高計畫映出護盾包覆原子彈；揭示：本次實際傷害、治療或護盾；退場：膠片燒白，放映機停轉。',d=>`
        <g class="dt13-projector"><circle cx="83" cy="107" r="49"/><circle cx="174" cy="107" r="49"/><circle cx="83" cy="107" r="14"/><circle cx="174" cy="107" r="14"/><path d="M60 154 H201 L231 202 H29Z M80 202 V285 M185 202 V285"/></g>
        <path class="dt13-beam" d="M227 163 L373 85 V316 L227 207Z"/><rect class="dt13-screen" x="229" y="82" width="153" height="244" rx="7"/>
        ${Number(d.plan) < 3 ? `<g class="dt13-effect low"><circle cx="304" cy="203" r="47"/><path d="M304 105 V141 M304 265 V301 M233 203 H264 M345 203 H375 M251 146 L272 168 M340 242 L360 263"/><text x="304" y="211" text-anchor="middle">傷</text></g>` : Number(d.plan) <= 6 ? `<g class="dt13-effect mid"><path d="M272 127 H331 V159 H357 V211 H331 V238 H272 V211 H248 V159 H272Z"/><path d="M252 277 H353 M273 260 L252 277 L273 294"/><text x="304" y="199" text-anchor="middle">癒</text></g>` : `<g class="dt13-effect high"><path d="M304 111 Q355 131 350 209 Q340 267 304 293 Q268 267 258 209 Q253 131 304 111Z"/><path d="M288 151 H319 Q331 172 327 235 L315 262 H291 L280 235 Q276 172 288 151Z M288 251 L272 277 M319 251 L336 277"/><text x="304" y="211" text-anchor="middle">盾</text></g>`}
        <path class="dt13-film" d="M28 325 H217 M51 310 V340 M81 310 V340 M111 310 V340 M141 310 V340 M171 310 V340 M201 310 V340"/><text class="dt13-plan" x="123" y="375" text-anchor="middle">PLAN ${esc(d.plan ?? 2)}</text>`,d=>d.result || '80 傷害',{plan:2,result:'80 傷害'});
    scene('v10Eggplant','變身茄子・變身｜入場：一顆有蒂有光澤的茄子從菜籃跳起；蓄勢：茄子影子先長出目標角色的輪廓；主動作：茄皮沿縫線翻成兩半，內側現出實際變身的角色牌；揭示：顯示真正的目標角色；退場：茄皮像披風往後落。',d=>`
        <path class="eg13-basket" d="M29 273 Q200 363 371 273 L338 351 H62Z"/><path class="eg13-eggplant" d="M168 121 Q233 102 264 144 Q311 216 266 279 Q231 320 188 303 Q148 283 135 214 Q122 155 168 121Z"/>
        <path class="eg13-stem" d="M177 127 Q165 93 199 89 Q231 80 244 121 Q220 110 201 130Z M198 95 Q197 64 224 49"/><path class="eg13-split" d="M199 137 Q219 201 208 286"/>
        ${card(150,137,d.name || '新角色','eg13-reveal')}<path class="eg13-peel left" d="M183 145 Q110 173 144 274 Q151 304 190 298Z"/><path class="eg13-peel right" d="M220 145 Q290 175 266 272 Q253 309 209 297Z"/>`,d=>`變身為 ${d.name || '新角色'}`,{name:'魔眼'});

    /* The two planes are intentionally drawn as aircraft, with different
     * silhouettes and flight paths rather than letter-shaped stand-ins. */
    scene('jet','K型戰機進化｜入場：機庫門打開，俯視一架完整的後掠翼戰機；蓄勢：雙引擎點火、跑道燈依次亮起；主動作：戰機沿跑道加速，抬頭掠過鏡頭；揭示：K型戰機進化完成；退場：兩道尾焰消失在雲中。',d=>`
        <path class="kj13-runway" d="M154 390 L181 39 H219 L246 390 M200 58 V352"/><g class="kj13-plane"><path class="kj13-tail" d="M173 280 L124 328 L182 312 L218 312 L276 328 L227 280Z"/>
        <path class="kj13-body" d="M187 80 Q200 41 213 80 L224 264 L213 325 H187 L176 264Z"/><path class="kj13-wing left" d="M180 168 L53 279 L171 251Z"/><path class="kj13-wing right" d="M220 168 L347 279 L229 251Z"/>
        <path class="kj13-canopy" d="M190 101 Q200 82 210 101 L214 165 H186Z"/><path class="kj13-engine" d="M179 291 H194 V330 H179Z M206 291 H221 V330 H206Z"/></g>
        <path class="kj13-flames" d="M184 329 L189 383 L195 329 M206 329 L211 383 L217 329"/><text class="kj13-mark" x="200" y="248" text-anchor="middle">K</text>`,d=>`${d.to || 'K型戰機'}進化完成`,{to:'K型戰機'});
    scene('jetGuard','L型戰機進化｜入場：薄翼隱形戰機在雷達幕上由側面滑出；蓄勢：敵方飛彈鎖定，戰機機腹開啟誘餌艙；主動作：戰機大角度側翻，誘餌散開讓飛彈改道；揭示：L型戰機進化完成；退場：戰機從雷達外緣飛離。',d=>`
        <circle class="lj13-radar" cx="202" cy="193" r="151"/><path class="lj13-rings" d="M202 42 V344 M51 193 H353 M96 87 L308 299 M308 87 L96 299"/>
        <g class="lj13-plane"><path class="lj13-main" d="M196 56 L218 158 L340 248 L238 238 L225 319 L199 261 L174 319 L162 238 L60 248 L182 158Z"/><path class="lj13-canopy" d="M190 119 L202 96 L213 120 L209 178 H194Z"/><path class="lj13-tail" d="M165 236 L133 306 L185 274 M239 236 L271 306 L219 274"/></g>
        <path class="lj13-missile" d="M350 75 L276 149 M293 126 L276 149 L302 151"/><g class="lj13-decoys"><circle cx="94" cy="278" r="11"/><circle cx="122" cy="318" r="9"/><circle cx="166" cy="341" r="8"/></g><path class="lj13-evade" d="M79 289 Q29 191 104 128"/>`,d=>`${d.to || 'L型戰機'}進化完成`,{to:'L型戰機'});
    scene('v10TeaDraw','大吉・大吉領紅茶｜入場：茶罐標籤「大吉嶺」特寫，茶葉像山稜般層疊；蓄勢：「嶺」字翻成大吉本人，茶壺開始注水；主動作：紅茶壺倒出三道茶流，分別沖出三張紅茶牌；揭示：顯示實際抽到的紅茶牌；退場：茶罐轉回「大吉嶺紅茶」完整標籤。',d=>`
        <path class="td13-hills" d="M0 194 L71 130 L132 187 L203 100 L278 175 L350 115 L400 159"/><rect class="td13-tin" x="99" y="71" width="199" height="249" rx="14"/>
        <text class="td13-pun" x="200" y="142" text-anchor="middle">大吉嶺</text><text class="td13-tea" x="200" y="182" text-anchor="middle">紅茶</text><path class="td13-kettle" d="M144 199 H241 Q264 243 230 286 H156 Q123 245 144 199Z M241 226 Q299 203 322 242 Q292 251 257 247"/>
        <path class="td13-pour" d="M295 245 Q309 278 293 310"/><g class="td13-cups"><path d="M38 300 H130 L115 350 H53Z M150 300 H242 L227 350 H165Z M264 300 H356 L341 350 H279Z"/></g>`,d=>`${d.name || '紅茶・紅茶・紅茶'}加入牌組`,{name:'紅茶・紅茶・紅茶'});
    scene('v10LiReturn','李白・要是能重來｜入場：一張名為《李白》的唱片放上唱盤，歌手拿起麥克風；蓄勢：唱針落下，歌名「李白」隨節拍亮起；主動作：副歌節拍把舞台上的歌手剪影與古代詩人李白的剪影交疊，最後翻出李太白角色牌；揭示：李太白加入手牌；退場：唱針抬起、舞台暗下。',()=>`
        <path class="lr13-panels" d="M19 68 H190 V284 H19Z M210 68 H381 V284 H210Z"/><text class="lr13-song" x="200" y="45" text-anchor="middle">李榮浩〈李白〉</text>
        ${figure(97,139,'lr13-singer')}<path class="lr13-mic" d="M132 150 L154 205 M129 139 A12 12 0 1 0 130 139"/><text class="lr13-caption" x="102" y="266" text-anchor="middle">歌手・舞台</text>
        ${figure(302,137,'lr13-poet')}<path class="lr13-robe" d="M273 178 Q300 151 329 178 L352 247 H249Z"/><path class="lr13-cap" d="M281 99 H322 L316 71 H287Z"/><text class="lr13-caption" x="302" y="266" text-anchor="middle">詩人・李白</text>
        <circle class="lr13-record" cx="84" cy="342" r="45"/><circle class="lr13-label" cx="84" cy="342" r="22"/><circle class="lr13-hole" cx="84" cy="342" r="4"/><path class="lr13-needle" d="M145 293 L131 330 L111 344"/><text class="lr13-title" x="84" y="349" text-anchor="middle">李白</text>
        <path class="lr13-beat" d="M142 345 H177 L187 327 L200 362 L214 336 L226 346 H247"/><g class="lr13-card"><rect x="255" y="289" width="118" height="96" rx="8"/><text x="314" y="346" text-anchor="middle">李太白</text></g>`, '李太白加入手牌');

    global.SignatureMotionV13 = { descriptions };
})(window);
