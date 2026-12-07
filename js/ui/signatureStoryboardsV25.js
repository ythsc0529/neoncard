/* Five illustrated casts, nineteen ability-specific storyboards. Artwork never rolls gameplay RNG. */
(function (global) {
    const motion = global.SignatureMotion;
    if (!motion || !global.SignatureMotionV21) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const registry = [];
    const p = (d, fill='none', cls='', color='#171717', width=5) => `<path class="${cls}" d="${d}" fill="${fill}" stroke="${color}" stroke-width="${width}"/>`;
    const circle = (x,y,r,fill,cls='') => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
    const text = (x,y,value,cls='') => `<text class="${cls}" x="${x}" y="${y}" text-anchor="middle">${esc(value)}</text>`;
    const group = (cls, art) => `<g class="${cls}">${art}</g>`;
    const placed = (x,y,scale,art) => `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
    // Reuse approved silhouettes, clothing and proportions; props and motion are staged per ability.
    const actor = (name,x,y,scale=1,cls='') => group(cls,global.CharacterArt?.figure(name,{x,y,scale}) || global.CharacterArtRoster201?.figure(name,{x,y,scale}) || global.ChronicleArt?.figure(name,{x,y,scale}) || '');
    const floor = p('M10 364 Q200 340 390 364 M30 380 H370','none','','#8d9384',3);
    const skull = (x,y,s=1) => placed(x,y,s, p('M-27 8 Q-42-38 0-39 Q42-38 27 8 L19 13 V30 H-19 V13Z','#d9d7bb')+circle(-12,-8,7,'#171717')+circle(12,-8,7,'#171717')+p('M-7 10 0 0 7 10 M-9 19 V30 M4 19 V30'));
    const hand = (cls,x,y) => group(cls,placed(x,y,1,p('M-21 23 L-35 1 Q-39-11-29-11 L-17 1 V-36 Q-17-48-8-44 L-4-13 V-46 Q-2-58 7-48 L10-14 L15-39 Q23-48 27-36 L24-6 L33-20 Q46-25 43-11 L28 25Z','#e7c59d')));
    const needle = cls => group(cls,p('M89 203 H243 V239 H89Z','#d9e7d8')+p('M113 207 H235 V235 H113Z','#88af85')+p('M66 221 H89 M66 197 V245 M244 221 H303 M303 221 L332 216 M121 204 V219 M148 204 V219 M175 204 V219 M202 204 V219'));
    const ghost = (x,y,s,cls) => group(cls,placed(x,y,s,p('M-31 34 V-5 Q-32-46 0-46 Q32-46 31-5 V34 L17 22 3 37-12 23Z','#c2d8bd')+circle(-10,-10,4,'#171717')+circle(10,-10,4,'#171717')+p('M-7 9 Q0 18 7 9')));
    const target = (cls='q25-enemy') => actor('戰士',302,252,.63,cls);
    // Ability poses keep the approved white hair, blindfold and coat, with only two connected arms.
    const wu = (pose,x,y,scale,cls) => {
        const arm = (d,width=12) => p(d,'none','','#171717',width+5)+p(d,'none','','#e7c59d',width);
        const arms = pose==='domain'
            ? arm('M-36-7-23-27 6-38 M36-7 23-27-5-38')+arm('M-5-38 3-53 10-41 M6-38 14-51',6)
            : pose==='hollow'
            ? arm('M-36-7-60 14-84-18 M36-7 60 14 84-18')
            : arm('M-36-7-51 16-65 25 M36-7 83-53 115-113')+arm('M113-107 106-127 M115-113 118-134 M115-110 127-128',6);
        return group(cls,placed(x,y,scale,
            p('M-27 58-34 102 H-51 V114 H-13 L0 62 13 114 H51 V102 H34 L27 58Z','#586271')+
            p('M-48 89-37-25 H37 L49 89 16 78 0 96-16 78Z','#596276')+
            p('M-30-25 V-45 H30 V-25 L0-10Z','#7a8598')+
            `<ellipse cx="0" cy="-75" rx="31" ry="39" fill="#e7c59d"/>`+
            p('M-34-85-38-116-18-112-7-139 13-117 31-126 38-90 17-99-4-91-21-98Z','#d9ddd1')+
            p('M-31-86 H31 V-63 H-31Z','#39434d')+p('M-10-39 Q1-30 12-41')+
            group('q25-casting-arms',arms)+p('M0 14 15 34 0 54-15 34Z','#aaa1bb')));
    };
    const impact = cls => p('M280 213 272 181 298 195 310 165 321 199 353 183 338 215 371 230 335 238 340 270 313 251 290 279 288 245 258 249 275 229 251 217Z','#edbe55',cls);
    const jet = cls => group(cls,p('M200 44 217 146 307 218 307 239 220 212 217 280 246 304 246 322 200 307 154 322 154 304 183 280 180 212 93 239 93 218 183 146Z','#8196a2')+p('M188 163 179 261 188 282 M212 163 221 261 212 282 M183 257 H217')+p('M200 104 Q177 150 200 174 Q223 150 200 104Z','#cadad8')+p('M172 269 165 306 H180 L188 269 M228 269 235 306 H220 L212 269','#59687b')+p('M188 308 187 349 199 332 212 349 211 308','#e0b054','q25-exhaust'));
    const resultDamage = d => d.outcome==='dodged' ? '對手閃避・傷害 0' : d.outcome==='blocked' ? '攻擊被抵擋・傷害 0' : `實際傷害 ${d.damage ?? 80}`;
    const names = d => String(d.name || '').split('・').filter(Boolean);
    const cardName = name => `<text class="q25-card-name" text-anchor="middle">${Array.from(name).reduce((lines,c,i)=>{if(i%6===0)lines.push('');lines[lines.length-1]+=c;return lines;},[]).map((line,i)=>`<tspan x="0" y="${58+i*18}">${esc(line)}</tspan>`).join('')}</text>`;
    const thumbnail = name => {
        const id = Object.entries(global.CharacterArt?.specs || {}).find(([,spec])=>spec.name===name)?.[0];
        const svg = id && global.CharacterArt.render(id);
        return svg ? svg.replace('<svg ', '<svg x="-47" y="-51" width="94" height="98" preserveAspectRatio="xMidYMid meet" ') : actor(name,0,11,.28);
    };
    const cards = d => names(d).map((name,i) => placed(76+i*124,192,1,
        group(`q25-file q25-file-${i}`,p('M-53-85 H53 V83 H-53Z','#fffdf7')+p('M-53-85 H53 V-58 H-53Z','#e7c969')+thumbnail(name)+cardName(name)))).join('');
    function scene(kind,title,beats,draw,result,data={},duration=5800) {
        const description = ['入場：','蓄勢：','主動作：','揭示：','退場：'].map((label,i)=>label+beats[i]).join('。')+'。';
        registry.push({kind,title,description,data,group:'character'});
        motion.scenes[kind] = {character:true,duration,cues:[[220,1],[1550,2],[3400,3]],markup:(d={})=>
            `<div class="v21-stage q25-stage q25-${kind}${d.success===false?' failed':''}${d.outcome==='dodged'?' dodged':''}${d.outcome==='blocked'?' blocked':''}"><header>${esc(title)}</header><svg class="v21-art q25-art" viewBox="0 0 400 410" aria-hidden="true" stroke="#171717" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${draw(d)}</svg><div class="v21-result">${String(d.result ?? result(d)).split('・').map(s=>`<span>${esc(s)}</span>`).join('・')}</div></div>`};
    }

    scene('greenSmoke','綠褲子・煙幕',[
        '綠褲子側身把煙幕罐拉出','手臂甩動，罐子沿拋物線落地','煙罐旋開，三股厚煙遮斷敵方瞄準線，人物沿煙後側步移位','80% 閃避持續兩回合','煙層分開，只留一道遠去腳印'],()=>`
        ${floor}${actor('綠褲子',137,249,.87,'q25-smoke-man')}
        ${p('M354 167 161 258 M354 181 169 279','none','q25-sight','#bc6250',4)}
        ${group('q25-can',p('M194 290 H222 V333 H194Z','#8b9d7a')+p('M199 283 H218 V290 M195 305 H220'))}
        ${group('q25-smoke',p('M20 341 Q-5 286 41 277 Q19 217 84 216 Q104 169 145 214 Q198 183 217 234 Q269 216 285 268 Q351 244 376 306 L389 352Z','#a6b49a')+p('M72 283 Q38 247 84 239 M143 280 Q113 239 151 229 M240 309 Q281 267 314 298','none','','#67795c'))}
        ${p('M101 362 116 357 M145 373 161 368','none','q25-footprints','#53654b',9)}`,()=> '閃避率 +80%・持續 2 回合');

    scene('greenInjection','綠褲子・激素針',[
        '醫療包展開，鏡頭切向前臂','針管刻度特寫，拇指抵住活塞','針尖進入手臂，活塞壓下；兩枚定時治療貼隨脈搏亮起','實際立即回復量與每回合治療','拔出針管，貼布蓋住針口'],d=>`
        ${actor('綠褲子',83,153,.54,'q25-medic')}${p('M5 307 Q79 276 146 284 L390 284 V363 H149 Q78 365 5 344Z','#e7c59d','q25-arm')}
        ${needle('q25-syringe')}${p('M58 207 V236','none','q25-plunger','#819583',14)}${hand('q25-thumb',60,170)}
        ${[0,1].map(i=>placed(233+i*89,119,1,group(`q25-patch q25-patch-${i}`,p('M-31-30 H31 V30 H-31Z','#d3dfbc')+p('M-14 0 H14 M0-14 V14','none','','#bc6250',7)+text(0,59,`第 ${i+1} 回合`,'q25-small')))).join('')}
        ${p('M289 290 H346 V340 H289Z','#f0e5bd','q25-bandage')}`,d=>`立即回復 ${d.heal ?? 60} HP・每回合治療 ${d.regen ?? 30} HP ×${d.turns ?? 2}`,{heal:60,regen:30,turns:2});

    scene('greenTaunt','綠褲子・唐',[
        '對手舉劍擺出攻勢，綠褲子從側格探頭','眼鏡歪斜、嘴角拉開，向對方做誇張鬼臉','鏡頭突然推近歪臉，對手愣住，武器連同肩膀一起垂下','顯示對手真正永久降低的攻擊力','綠褲子扶正眼鏡縮回格外'],d=>`
        ${floor}${target('q25-taunt-enemy')}${p('M26 68 H191 V304 H26Z','#b8c59f')}
        ${actor('綠褲子',104,211,.64,'q25-taunter')}
        ${group('q25-face',p('M49 122 Q51 61 103 68 Q153 61 159 122 L143 167 Q101 201 61 166Z','#e7c59d')+p('M51 105 62 67 137 67 156 105','#56553f')+p('M52 110 94 101 99 128 57 137 M109 107 151 117 146 144 104 134 M97 117 H108')+p('M81 154 Q116 138 135 162 Q119 185 94 168Z','#bc6250')+p('M116 160 122 177','#e4a998'))}
        ${p('M236 112 222 96 M254 105 V80 M274 113 290 94','none','q25-surprise','#bc6250',7)}`,d=>`對手 ATK ${d.beforeAtk ?? 30} → ${d.afterAtk ?? 20}・永久降低 ${d.loss ?? 10}`,{beforeAtk:30,afterAtk:20,loss:10});

    scene('greenHornet','綠褲子・虎頭蜂',[
        '四支用過的針筒依序扣入腰包','第四格鎖定，蜂翼影子在背後展開','綠褲子蹬地躍起，墨線沿雙臂拉成蜂刺，整個身影刺穿上方畫格','攻擊力設為實際的 100','蜂翼折回，落地收勢'],d=>`
        ${floor}${[0,1,2,3].map(i=>placed(-3+i*98,285,.27,group(`q25-dose q25-dose-${i}`,needle('')+text(195,302,i+1)))).join('')}
        ${group('q25-wings',p('M192 233 Q21 72 31 185 Q40 252 181 265 M208 233 Q379 72 369 185 Q360 252 219 265','#edda97')+p('M190 243 65 176 M210 243 335 176','none','','#a7904f'))}
        ${actor('綠褲子',200,237,.84,'q25-hornet-man')}${p('M147 230 107 155 149 194 M254 230 294 155 251 194','#d8b64f','q25-stingers')}
        ${text(200,77,`ATK ${d.atk ?? 100}`,'q25-hornet-atk')}`,d=>`激素針累積 ${d.count ?? 4} 次・ATK 設為 ${d.atk ?? 100}`,{count:4,atk:100});

    scene('necroSummon','死靈法師・召喚',[
        '墓園地面升起裂縫，死靈法師翻開法典','骷髏杖點地，地下手指扣住棺蓋','棺蓋被推開，不死者從土中坐起再站穩','本次真正召喚的不死者加入備戰區','棺蓋蓋回，亡靈走出墓穴'],d=>`
        ${p('M0 345 40 323 111 337 163 312 247 331 330 307 400 331 V410 H0Z','#a8a994')}
        ${actor('死靈法師',91,208,.61,'q25-summoner')}${p('M201 369 190 239 H338 L349 369Z','#333b39')}
        ${actor(d.name || '不死者',269,269,.68,'q25-undead')}${group('q25-coffin',p('M190 239 H338 L349 369 H201Z','#8e7a66')+p('M258 270 H279 M269 256 V324','none','','#d9c599',8))}
        ${hand('q25-grave-hand',316,242)}${p('M169 363 149 348 M354 334 378 312 M177 292 155 281','none','q25-soil','#706e58',8)}`,d=>`${d.name || '不死者'} 加入備戰區`,{name:'不死者'});

    scene('necroMend','死靈法師・亡靈治癒',[
        '殘破長袍與法典特寫，三隻亡魂沿地面靠近','死靈法師牽出魂線，線頭對準胸前裂口','亡魂繞身穿針，三道縫線由下往上縫合長袍與生命','只顯示實際回復的 HP','魂線解結，亡魂鑽回書頁'],d=>`
        ${floor}${actor('死靈法師',200,252,1,'q25-mender')}${p('M177 225 203 246 184 268 207 291','none','q25-wound','#bc6250',8)}
        ${ghost(65,242,.65,'q25-soul-a')}${ghost(334,181,.7,'q25-soul-b')}${ghost(323,316,.55,'q25-soul-c')}
        ${p('M63 250 Q84 137 185 230 L211 243 182 253 211 266 182 279 211 292 Q285 365 328 318 M333 182 Q238 130 183 230','none','q25-suture','#96b99b',7)}
        ${text(200,75,`HP +${d.heal ?? 80}`,'q25-mend-number')}`,d=>`亡靈治癒・實際回復 ${d.heal ?? 80} HP`,{heal:80});

    scene('necroAscend','死靈法師・進化',[
        '死靈法師站上骨階，王冠懸在上方','法典翻到王座頁，骨骸一節節築成高背王座','成功時冠冕下降、長袍翻開顯出骷髏王；失敗時骨階崩落、冠冕化灰','依真正的 10% 判定揭示進化或維持原形','王座退入墓門，失敗則法典闔上'],()=>`
        ${p('M57 368 H343 V392 H57Z','#9b9b8c')}${group('q25-throne',p('M106 344 V130 L135 98 162 126 200 90 238 126 265 98 294 130 V344Z','#6c6975')+p('M123 155 H277 V319 H123Z','#4d4358')+p('M86 316 H314 V356 H86Z','#a5ac97'))}
        ${actor('死靈法師',200,258,.89,'q25-ascend-old')}${actor('骷髏王',200,251,.9,'q25-ascend-new')}
        ${group('q25-crown',p('M150 80 144 39 174 54 200 20 226 54 256 39 250 80Z','#e0c66a')+circle(200,61,7,'#bc6250'))}
        ${p('M115 137 147 181 126 223 165 270 M286 150 263 192 287 245','none','q25-bone-cracks','#dfd7bb',7)}`,d=>d.success===false?'進化未成功・維持死靈法師':'進化成功・骷髏王',{success:true},6100);

    scene('necroPact','死靈法師・邪術',[
        '倒下的死靈法師與即將闔起的墓門','一縷靈魂被拉向門縫，法典上的一次契約燃起','復活成功時魂線拉回靈魂、身軀直立；失敗時線斷、墓門完全合攏','揭示本次復活結果，成功只剩 1 HP','成功者收起燒盡的契約，失敗者隨墓影退場'],d=>`
        ${p('M62 365 V111 Q62 24 200 24 Q338 24 338 111 V365Z','#4b4352')}${group('q25-tomb-left',p('M62 365 V111 Q62 25 198 25 V365Z','#a6a398'))}${group('q25-tomb-right',p('M202 25 Q338 25 338 111 V365 H202Z','#a6a398'))}
        ${actor('死靈法師',200,266,.86,'q25-return-body')}${ghost(200,116,.85,'q25-escaping-soul')}
        ${p('M200 240 Q113 188 198 117','none','q25-pact-thread','#b5c795',7)}${group('q25-contract',p('M44 303 H136 V379 H44Z','#e1c890')+text(90,334,'契約','q25-small')+p('M61 355 74 364 117 340','none','','#bc6250',6))}
        ${text(292,350,`HP ${d.hp ?? 1}`,'q25-pact-hp')}`,d=>d.success===false?'邪術失敗・未能復活':`邪術成功・以 ${d.hp ?? 1} HP 復活・限一次`,{success:true,hp:1},6100);

    scene('kDive','K型戰機・俯衝轟炸',[
        '高空雲層與地面對手上下分格','寬翼雙尾 K 型戰機翻轉機腹，投彈艙打開','戰機沿陡斜線俯衝後拉起，炸彈獨自落向地面，衝擊波沿地面展開','顯示 35–60 擲值及真正造成的傷害','飛機爬升離開，煙柱向兩側散去'],d=>`
        ${p('M5 109 Q36 65 82 94 Q113 48 151 88 M259 88 Q285 52 319 81 Q365 53 397 102','none','','#a0b9c3',12)}
        ${p('M0 309 73 293 143 317 231 301 400 325 V410 H0Z','#b3b6a2')}${target('q25-bomb-enemy')}
        ${placed(0,-5,.7,jet('q25-dive-jet'))}${group('q25-bomb',p('M232 187 Q247 169 260 187 V222 L247 239 232 222Z','#555f66')+p('M232 187 220 174 H274 L260 187','#d5bb74'))}
        ${p('M178 342 Q209 262 250 324 Q292 233 328 324 Q362 301 378 353Z','#d7b963','q25-bomb-cloud')}${impact('q25-bomb-hit')}`,d=>`轟炸擲值 ${d.rolled ?? 48}・${resultDamage(d)}`,{rolled:48,damage:48});

    scene('kJam','K型戰機・雷達干擾',[
        'K 型戰機掠過敵方雷達站','機腹天線轉向地面，雷達掃線追蹤機影','三層鋸齒電波下壓，雷達指針失控，敵方技能線路逐條斷訊','對手技能禁用兩回合','飛機離開，雷達停在滿屏雜訊'],()=>`
        ${placed(61,-8,.65,jet('q25-jam-jet'))}${group('q25-radar',p('M43 359 H177 L162 337 H58Z','#687c83')+p('M106 337 V277 M63 236 Q89 290 146 265 L63 236Z','#a8b9ad')+p('M101 252 130 208','none','','#171717',7))}
        ${[0,1,2].map(i=>p(`M${148-i*18} ${164+i*37} l18-16 18 28 18-28 18 28 18-16`,'none',`q25-jam-wave q25-jam-wave-${i}`,'#b07770',8)).join('')}
        ${group('q25-circuit',p('M198 251 H368 V365 H198Z','#c4d2bd')+[0,1,2].map(i=>p(`M210 ${273+i*35} H247 L259 ${259+i*35} H353`,'none',`q25-signal q25-signal-${i}`,'#596c72',7)).join(''))}
        ${p('M226 266 251 280 273 263 301 285 325 267 349 285 M219 312 243 293 265 321 290 298 320 321 352 300','none','q25-static','#bc6250',5)}`,()=> '雷達斷訊・對手技能禁用 2 回合');

    scene('kFlares','K型戰機・誘餌彈',[
        '敵方瞄準框鎖住 K 型戰機尾端','戰機側傾，兩側誘餌艙同時打開','六枚誘餌沿扇面散開，瞄準框追錯軌跡，敵方攻擊指針隨之下降','顯示真正永久降低的攻擊力','戰機從誘餌之間穿出，熱焰逐一熄滅'],d=>`
        ${placed(-6,10,.78,jet('q25-flare-jet'))}${[0,1,2,3,4,5].map(i=>group(`q25-flare q25-flare-${i}`,p('M200 264 191 284 200 277 209 284Z','#e3b350')+p('M200 267 V239','none','','#bc6250',4))).join('')}
        ${group('q25-lock',p('M137 209 V192 H155 M244 192 H262 V209 M137 291 V308 H155 M244 308 H262 V291','none','','#bc6250',7)+circle(200,251,46,'none'))}
        ${group('q25-attack-gauge',p('M269 364 A57 57 0 0 1 383 364 L326 364Z','#ddcc91')+p('M326 364 358 321','none','q25-gauge-needle','#bc6250',6))}`,d=>`對手 ATK ${d.beforeAtk ?? 25} → ${d.afterAtk ?? 20}・永久降低 ${d.loss ?? 5}`,{beforeAtk:25,afterAtk:20,loss:5});

    scene('devRewrite','開發者・程式改寫',[
        '開發者打開筆電，敵方攻擊剖面投映在空中','游標選取攻擊欄，手指壓下確認鍵','巨型插入游標切開攻擊數值，舊數字被抽走，零值釘入欄位','對手攻擊歸零三回合','改寫視窗縮回筆電，保留三格倒數'],d=>`
        ${actor('開發者',96,271,.75,'q25-coder')}${group('q25-editor',p('M170 67 H378 V264 H170Z','#c1d2c4')+p('M170 67 H378 V102 H170Z','#748f8d')+text(274,92,'ATK / 攻擊','q25-small')+text(274,171,d.beforeAtk ?? 30,'q25-code-old')+text(274,171,'0','q25-code-zero')+[0,1,2].map(i=>p(`M${200+i*55} 207 h37 v29 h-37Z`,'#e2c76b')).join(''))}
        ${p('M231 122 V186 M220 122 H242 M220 186 H242','none','q25-caret','#bc6250',9)}${hand('q25-enter',93,258)}
        ${p('M119 299 H167 V329 H119Z','#e4cb79','q25-enter-key')}`,d=>`對手 ATK ${d.beforeAtk ?? 30} → 0・持續 ${d.turns ?? 3} 回合`,{beforeAtk:30,turns:3});

    scene('devSilence','開發者・skill=false',[
        '開發者沿資料線找到敵方技能插頭','雙手抓住接頭，筆電上開關落到 false','兩半接頭實際拔開，電流在斷口熄滅，三個技能燈依序暗下','對手技能禁用兩回合','線纜垂下，筆電闔起'],()=>`
        ${actor('開發者',82,154,.53,'q25-disconnector')}${p('M17 207 Q67 168 122 226 M278 226 Q347 154 388 207','none','','#657e82',13)}
        ${group('q25-plug-left',p('M117 196 H190 V256 H117Z','#879d96')+p('M190 209 H213 M190 243 H213','none','','#171717',9))}${group('q25-plug-right',p('M215 196 H285 V256 H215Z','#879d96')+p('M216 209 H230 M216 243 H230','none','','#171717',8))}
        ${hand('q25-unplug-hand-a',128,159)}${hand('q25-unplug-hand-b',275,159)}
        ${[0,1,2].map(i=>group(`q25-skill-lamp q25-skill-lamp-${i}`,p(`M${66+i*107} 304 h65 v55 h-65Z`,'#b1bfaa')+circle(98+i*107,332,13,'#e7bd5f'))).join('')}
        ${text(270,82,'skill=false','q25-switch-label')}`,()=> 'skill=false・對手技能禁用 2 回合');

    scene('devDouble','開發者・*=2',[
        '攻擊資料被開發者送進雙齒輪壓印機','齒輪咬合，左右兩份拳勢同時成形','兩個拳印沿傳動軸合成一隻更大的實心拳套，數字翻倍','顯示此次永久翻倍前後的攻擊力','壓印機開啟，拳套收回角色手臂'],d=>`
        ${actor('開發者',69,252,.5,'q25-operator')}${p('M127 155 H373 V342 H127Z','#8caaa5')}
        ${[0,1].map(i=>group(`q25-gear q25-gear-${i}`,circle(208+i*96,210,43,'#dfc778')+circle(208+i*96,210,16,'#697d7b')+p(`M${208+i*96} 166 V254 M${164+i*96} 210 H${252+i*96}`))).join('')}
        ${group('q25-fist-a',p('M154 289 V270 Q154 248 173 252 L197 257 Q216 260 213 285 L207 311 H162Z','#bc6250'))}${group('q25-fist-b',p('M284 289 V270 Q284 248 303 252 L327 257 Q346 260 343 285 L337 311 H292Z','#bc6250'))}
        ${group('q25-big-fist',p('M206 303 V267 Q203 229 242 238 L289 245 Q328 249 320 294 L306 341 H224Z','#d27658')+p('M222 255 V279 M244 249 V278 M267 253 V282 M289 257 V285'))}${text(255,108,`${d.beforeAtk ?? 55} ×2 → ${d.atk ?? 110}`,'q25-double-number')}`,d=>`ATK ${d.beforeAtk ?? 55} → ${d.atk ?? 110}・永久 ×2`,{beforeAtk:55,atk:110});

    scene('devStorage','開發者・localstorage',[
        '開發者轉身拉開本機資料櫃，三格回合時鐘走滿','鎖扣依序彈開，三個抽屜向不同方向推出','真正抽到的三張角色從抽屜升起，逐張翻面排齊','逐張顯示本次角色及實際數量','角色牌收進備戰槽，抽屜關上'],d=>`
        ${actor('開發者',331,311,.46,'q25-archivist')}${group('q25-cabinet',p('M21 84 H278 V361 H21Z','#7f9893')+[0,1,2].map(i=>group(`q25-drawer q25-drawer-${i}`,p(`M36 ${104+i*76} H262 V${166+i*76} H36Z`,'#b6c6b0')+p(`M133 ${127+i*76} H166`,'none','','#171717',7))).join(''))}
        ${group('q25-storage-cards',cards(d))}${text(200,53,`${names(d).length} 張角色卡`,'q25-storage-count')}`,d=>`${names(d).length} 張加入備戰區・${d.name || '本次未抽到角色'}`,{name:'戰士・魔眼・火車'},6400);

    scene('wuForward','嗚條烏・術式順轉',[
        '白髮眼罩的嗚條烏抬手，街道由兩側展開','藍色核心縮在兩指之間，街邊碎石開始逆向滾動','兩側牆體與敵方輪廓被拉向核心，空間像布料般向內收束','實際傷害、攻擊成長與順轉累積','核心收進掌心，碎石落定'],d=>`
        ${p('M12 56 103 95 V353 L12 389Z M388 56 297 95 V353 L388 389Z','#99b2ba','q25-inward-wall')}
        ${wu('forward',108,272,.68,'q25-forward-caster')}${target('q25-pulled-enemy')}
        ${circle(216,189,34,'#86adbf','q25-blue-core')}${p('M357 84 Q222 105 216 189 Q229 277 373 318 M282 27 Q195 97 216 189 Q189 301 248 382','none','q25-pull-lines','#7299b0',6)}
        ${p('M319 311 337 297 352 321 332 331Z M261 355 283 340 293 362 271 373Z','#979c94','q25-stones')}`,d=>`${resultDamage(d)}・ATK +${d.atkGain ?? 5} → ${d.atk ?? 55}・順轉 ${d.forward ?? 1}`,{damage:80,atkGain:5,atk:55,forward:1});

    scene('wuReverse','嗚條烏・術式反轉',[
        '嗚條烏反手攤掌，胸口一道破損清楚可見','紅色核心向外鼓起，細線回流到胸口','一道圓弧從掌心推出對手，回流的細線同時補好衣服與傷勢','實際傷害、實際回復與反轉累積','掌心收攏，圓弧向遠處消散'],d=>`
        ${floor}${wu('reverse',114,260,.77,'q25-reverse-caster')}${target('q25-repelled-enemy')}
        ${p('M95 225 114 240 103 255','none','q25-chest-cut','#bc6250',7)}${circle(225,181,29,'#c97768','q25-red-core')}
        ${p('M241 119 Q326 183 241 273 M267 98 Q375 188 267 297','none','q25-repulse','#bc6250',13)}
        ${p('M222 185 Q203 298 109 242 Q171 260 213 221','none','q25-repair-thread','#9cb99b',6)}${text(102,396,`HP +${d.heal ?? 30}`,'q25-reverse-heal')}`,d=>`${resultDamage(d)}・回復 ${d.heal ?? 30} HP・反轉 ${d.reverse ?? 1}`,{damage:80,heal:30,reverse:1});

    scene('wuDomain','嗚條烏・領域展開',[
        '手指交疊的近景從黑色畫格中抬起','紙面四角向內摺，走廊門框沿消失點連續展開','嗚條烏站在無盡走廊中心，來襲的刃影被拉長並停在無法到達的位置','領域保護持續三回合','走廊門框逐層關回，人物仍完整站立'],()=>`
        ${p('M0 0 H400 V410 H0Z','#353849')}${[0,1,2,3,4].map(i=>group(`q25-domain-frame q25-domain-frame-${i}`,p(`M${15+i*32} ${20+i*25} H${385-i*32} V${390-i*25} H${15+i*32}Z`,'none','','#c8c9be',4))).join('')}
        ${p('M0 0 200 205 400 0 M0 410 200 205 400 410','none','','#738499',3)}${wu('domain',200,261,.76,'q25-domain-caster')}
        ${p('M12 190 146 200 27 211Z','#d7bd6d','q25-frozen-blade')}`,()=> '領域展開・免疫保護 3 回合');

    scene('wuHollow','嗚條烏・虛式',[
        '兩側分格分別浮起順轉藍核與反轉紅核','左右雙手將兩核拉到同一軸線，兩個累積刻度同時歸零','紅藍核碰合成紫色旋流，沿地面推出一道挖空道路的巨大螺旋波','顯示被動真正直接扣除的生命值','旋流離場，破開的地面留下長條負空間'],d=>`
        ${p('M0 337 188 256 400 337 V410 H0Z','#a8aaa0')}${wu('hollow',97,231,.67,'q25-hollow-caster')}
        ${circle(92,114,32,'#819fb8','q25-hollow-blue')}${circle(301,114,32,'#bc6250','q25-hollow-red')}
        ${p('M92 114 Q194 34 301 114','none','q25-hollow-orbit','#9a87ad',4)}
        ${group('q25-purple-wave',circle(245,227,66,'#a28bb0')+p('M199 227 Q201 170 257 189 Q293 211 259 250 Q229 273 219 235 Q222 210 244 216','none','','#e5d8e4',8)+p('M189 217 119 234 198 260','#8d739b'))}
        ${p('M146 368 400 284 V370 L228 401Z','#fffdf7','q25-hollow-trench')}${text(200,54,'順轉 0 ／ 反轉 0','q25-zero-count')}`,d=>`虛式・直接扣除 ${d.damage ?? 200} HP・順轉／反轉歸零`,{damage:200},6100);

    const skillKinds = {
        '綠褲子/煙幕':'greenSmoke','綠褲子/激素針':'greenInjection','綠褲子/唐':'greenTaunt',
        '死靈法師/亡靈治癒':'necroMend','死靈法師/進化':'necroAscend',
        'K型戰機/俯衝轟炸':'kDive','K型戰機/雷達干擾':'kJam','K型戰機/誘餌彈':'kFlares',
        '開發者/程式改寫':'devRewrite','開發者/skill=false':'devSilence','開發者/*=2':'devDouble',
        '嗚條烏/術式順轉':'wuForward','嗚條烏/術式反轉':'wuReverse','嗚條烏/領域展開':'wuDomain'
    };
    Object.assign(global.SignatureMotionV21.skillKinds,skillKinds);
    const previousCombat = motion.combat.bind(motion);
    motion.combat = args => args.attacker?.name==='死靈法師' && args.skill?.name==='召喚' ? Promise.resolve() : previousCombat(args);
    const previousReveal = motion.cardRevealKind.bind(motion);
    motion.cardRevealKind = (attacker,skill) => attacker?.name==='死靈法師' && skill?.name==='召喚' ? 'necroSummon' : previousReveal(attacker,skill);
    const previousEvolution = motion.evolution.bind(motion);
    motion.evolution = data => data.from==='死靈法師' && data.to==='骷髏王'
        ? motion.event('necroAscend',{...data,success:true}) : previousEvolution(data);
    global.SignatureMotionV25 = {registry,skillKinds};
})(window);
