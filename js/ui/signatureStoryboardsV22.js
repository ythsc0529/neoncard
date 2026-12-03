/* Four complete reshoots. V21 owns routing; this file replaces only their art and staging. */
(function (global) {
    const motion = global.SignatureMotion;
    if (!motion) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const registry = global.SignatureMotionV21?.registry;
    const descriptions = {};
    const text = (x,y,value,cls='') => `<text x="${x}" y="${y}" text-anchor="middle" class="${cls}">${esc(value)}</text>`;
    const tire = (x,y,r=28,cls='r22-wheel') => `<g class="${cls}"><circle cx="${x}" cy="${y}" r="${r}" fill="#303a3b"/><circle cx="${x}" cy="${y}" r="${r*.6}" fill="#c8d1c3"/><path d="M${x-r*.45} ${y-r*.45} L${x+r*.45} ${y+r*.45} M${x+r*.45} ${y-r*.45} L${x-r*.45} ${y+r*.45}" fill="none" stroke-width="3"/></g>`;
    function motor(type='dirt') {
        if (type==='heavy') return `<g transform="translate(-12 0) scale(.73)">${global.SportMotorcycleArt.render({wheelClass:'r22-wheel'})}</g>`;
        const rider = `<g class="r22-rider"><path d="M140 95 L173 124 L207 115 M151 143 L130 178 L176 191" fill="none" stroke="#2f3946" stroke-width="14"/><path d="M109 96 L128 83 L158 118 L147 148 L111 132Z" fill="#efc34e"/><path d="M128 85 V70" stroke="#e3b78d" stroke-width="12"/><path d="M101 62 Q96 24 128 25 Q160 26 164 54 L142 75 L111 74Z" fill="#fff5db"/><path d="M128 44 L163 48 L159 61 L132 62Z" fill="#6b8394"/></g>`;
        const hull = type==='water' ? `<path d="M18 195 Q120 158 267 166 L229 203 Q115 236 18 195Z" fill="#e85943"/><path d="M55 182 L90 147 H157 L195 173 M190 153 L207 115 L225 120" fill="#f1cf65"/>`
            : type==='scooter' ? `${tire(51,208,29)}${tire(234,208,29)}<path d="M23 186 Q29 148 91 153 H135 L170 185 L201 121 H226 L250 193 H171 L140 214 H60Z" fill="#97bdac"/><path d="M52 150 H135" stroke-width="12"/><path d="M204 121 L196 110 H225" fill="none"/>`
            : `${tire(46,208,35)}${tire(235,208,35)}<path d="M46 208 L105 149 L176 171 L144 208Z M201 117 L235 208" fill="none" stroke="#ce6847" stroke-width="9"/>${type==='heavy'?'<path d="M127 137 Q151 110 182 133 L184 162 H127Z" fill="#a94d46"/><path d="M124 178 H165 M124 190 H165 M124 202 H165 M152 225 H237" stroke="#899c9b" stroke-width="8"/>':'<path d="M76 143 H148 L164 159 H91Z" fill="#e3b94d"/><path d="M17 173 Q49 149 79 170 M207 172 Q234 153 262 176" fill="none"/>'}<path d="M195 117 H220"/>`;
        return `${rider}${hull}`;
    }
    const centeredMotor = type => `<g transform="translate(-142 -155)">${motor(type)}</g>`;
    function reshoot(kind,title,description,beats,draw,result) {
        descriptions[kind] = description;
        const item = registry?.find(item=>item.kind===kind);
        if (item) item.description = description;
        motion.scenes[kind] = {character:true,duration:beats[0],cues:[[beats[1],1],[beats[2],2],[beats[3],3]],markup:(d={})=>
            `<div class="v21-stage v22-stage v22-${kind}${d.success===false?' failed':''}"><header>${esc(title)}</header><svg class="v21-art" viewBox="0 0 400 430" aria-hidden="true" stroke="#171717" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${draw(d)}</svg><div class="v21-result">${String(d.result??result(d)).split('・').map(s=>`<span>${esc(s)}</span>`).join('・')}</div></div>`};
    }

    reshoot('waterCool','水上摩托車・涼','入場：烈日下騎士急停，先給出滿頭汗的近景。蓄勢：掀起面罩，雙手伸進水中掬水。主動作：捧水抬到臉前，整捧潑向臉頰，水花向鏡頭炸開。揭示：成功時露出舒暢笑臉並顯示實際治療，失敗時水從兩手間漏光。退場：水珠滑落，鏡頭隨漣漪收起。',[5600,260,1850,3250],()=>`
        <g class="c22-establish"><circle cx="332" cy="48" r="29" fill="#efbf4b"/><path d="M332 5 V0 M373 26 L389 17 M370 71 L387 83 M304 17 L292 3" stroke="#d67542"/><path d="M0 356 Q55 334 110 356 T220 356 T330 356 T440 356 V430 H0Z" fill="#8fbfc9"/><g transform="translate(62 145) scale(.95)">${motor('water')}</g></g>
        <g class="c22-closeup"><path d="M80 353 Q83 250 200 242 Q318 250 321 353Z" fill="#e7be50"/><path d="M155 254 L200 284 L244 252 M200 285 V350" fill="none"/><path d="M120 134 Q113 64 200 56 Q285 61 280 135 L269 197 H131Z" fill="#fff6df"/><path d="M132 132 Q160 100 200 111 Q239 104 267 132 L259 207 Q235 241 199 244 Q161 242 139 207Z" fill="#ebbd91"/>
        <g class="c22-visor"><path d="M125 125 Q200 88 276 127 L266 174 Q198 190 134 172Z" fill="#6f8d9c"/><path d="M149 132 L190 116 M187 143 L224 125" stroke="#d9e7de" stroke-width="6"/></g>
        <g class="c22-tired"><path d="M156 164 L176 173 M226 173 L246 164 M179 213 Q200 198 221 213" fill="none"/><path d="M104 143 L94 167 Q105 186 115 166Z M295 169 L287 193 Q299 210 307 191Z" fill="#95c9d2"/></g>
        <g class="c22-fresh"><path d="M154 170 Q167 157 180 170 M221 170 Q234 157 247 170 M172 207 Q200 236 229 207Z" fill="#fff6dc"/><path d="M139 191 L156 196 M247 195 L262 189" stroke="#da8065"/></g>
        <g class="c22-hands"><path d="M91 322 L134 285 L170 298 L200 312 L231 298 L266 285 L309 322 L269 348 L229 347 L200 333 L170 347 L130 348Z" fill="#ebbd91"/><path d="M135 311 L169 326 M265 311 L231 326" fill="none"/><path class="c22-cupped" d="M144 293 Q170 280 200 296 Q230 280 256 293 L231 313 Q200 329 170 313Z" fill="#a7d9df"/></g>
        <g class="c22-splash"><path d="M139 171 L102 131 L119 191 L88 213 L137 217 L153 257 L178 230 L202 262 L223 231 L253 255 L268 215 L312 207 L277 187 L293 139 L253 167 L225 141 L200 174 L174 146Z" fill="#b8e3e4"/><path d="M165 183 Q197 165 235 189 M150 216 L171 203 M234 209 L252 218" fill="none" stroke="#74aebf"/></g>
        <g class="c22-leak"><path d="M171 314 L154 365 M201 323 V391 M233 314 L251 373" stroke="#8abfc9" stroke-width="9"/></g></g>
        <path class="c22-ripple" d="M76 391 Q200 366 324 391 M110 411 Q200 393 290 411" fill="none" stroke="#5d96aa"/>`,d=>d.success===false?'水從指間漏光・治療失敗':`涼下來了！・實際回復 ${d.heal??20} HP`);

    reshoot('dirtTrek','越野摩托車・跋山涉水','入場：近處碎石與遠處山坡展開，越野車衝入河床。蓄勢：騎士壓低重心，前輪劈開水花，避震承受落差。主動作：沿自然起伏的連續斜坡攀爬，抬輪越過最後一道坡肩。揭示：成功插上峰頂旗，顯示真正的生命上限；失敗則陷在河床、後輪空轉。退場：揚塵散去，峰頂旗隨風收束。',[6500,260,1850,3950],()=>`
        <g class="t22-distance"><path d="M0 180 L70 80 L131 152 L197 33 L275 131 L347 60 L400 134 V340 H0Z" fill="#c0ccbf" stroke="none"/><path d="M197 33 L167 91 L197 79 L218 91Z" fill="#fff9e3" stroke="none"/></g>
        <path d="M0 353 Q42 333 84 345 Q130 354 164 320 C185 280 195 246 214 206 C231 169 214 125 252 124 C290 124 347 124 400 124 V430 H0Z" fill="#a88a68"/>
        <path d="M220 291 L243 308 L266 295 M264 240 L294 253 L316 238 M332 173 L359 183 L385 170 M306 340 L331 354 L357 339 M233 385 L260 396" fill="none" stroke="#705b49" stroke-width="6"/>
        <path class="t22-ford" d="M0 343 Q42 326 83 345 T166 345 L192 380 Q123 364 88 382 Q42 400 0 381Z" fill="#88bac6"/><path d="M13 362 Q54 347 88 363 M113 361 L148 359" fill="none" stroke="#d5e8de"/>
        <g class="t22-spray"><path d="M94 328 L64 291 L72 332 L42 325 L77 351 L126 350 L154 324 L128 328 L140 294Z" fill="#b3d9dc"/></g>
        <g class="t22-bike">${centeredMotor('dirt')}</g>
        <g class="t22-summit"><path d="M342 122 V47" fill="none"/><path class="t22-flag" d="M342 48 L306 60 L342 81Z" fill="#e2b94e"/><path d="M330 128 H359"/></g>
        <g class="t22-mud"><path d="M94 368 Q99 342 128 352 Q146 326 165 352 Q195 338 202 370Z" fill="#8a6c53"/><path d="M113 339 L101 323 M171 331 L183 312 M148 326 V309" fill="none" stroke="#8a6c53" stroke-width="8"/></g>`,d=>d.success===false?`陷在河床・生命上限維持 ${d.maxHp??300}`:`攻頂突破！・生命上限 ×2 → ${d.maxHp??600}`);

    reshoot('dirtRoll','越野摩托車・翻滾','入場：低角度看越野車傾身貼地，輪胎壓出第一道濃墨。蓄勢：騎士抱緊車身，第一圈滾動把墨印甩向前方。主動作：人車沿泥地連滾，兩道輪印先構成新車輪圈，再沿胎痕長出真正召喚車的車架與外殼。揭示：新車從平面墨稿立起並停穩；失敗只留下空白胎痕。退場：原車滾出畫格，新車完成交棒。',[6200,240,1850,3650],d=>{
        const type=/水上/.test(d.name)?'water':/狗狗肉/.test(d.name)?'scooter':/重型/.test(d.name)?'heavy':'dirt';
        return `<path d="M0 360 L400 329 V430 H0Z" fill="#c5a17b"/><path d="M0 384 L390 354 M21 406 L397 377" fill="none" stroke="#947151"/>
        <g class="r22-streaks"><path d="M0 128 H82 M10 164 H105 M0 203 H67 M320 113 H400 M341 153 H400" fill="none" stroke="#947151"/></g>
        <path class="r22-tread" d="M-10 354 Q100 343 200 351 T415 349" fill="none" stroke="#272e31" stroke-width="18" stroke-dasharray="4 12"/>
        <g class="r22-source">${centeredMotor('dirt')}</g>
        <g class="r22-blueprint"><g transform="translate(61 123)">${motor(type)}</g></g>
        <g class="r22-product"><g transform="translate(61 123)">${motor(type)}</g></g>
        <g class="r22-empty"><path d="M108 315 L127 303 M184 315 L202 303 M260 315 L278 303" fill="none" stroke="#272e31" stroke-width="9"/></g>
        <g class="r22-ink"><path d="M129 354 L114 329 M171 359 L168 324 M252 353 L270 324 M305 347 L328 326" fill="none" stroke="#272e31" stroke-width="8"/></g>`;
    },d=>d.name||'只留下胎痕・召喚失敗');

    function commuter(x,color,cap=false) {
        return `<g transform="translate(${x} 50)"><g class="e22-commuter"><path class="e22-leg-back" d="M66 243 L84 282 L63 308" stroke="#3e4d58" stroke-width="10" fill="none"/><path d="M51 214 L72 199 L99 229 L79 255 L52 242Z" fill="${color}"/><path d="M70 203 V191" stroke="#e4b78f" stroke-width="11"/><circle cx="68" cy="176" r="22" fill="#e4b78f"/>${cap?'<path d="M45 175 Q45 144 70 151 Q88 151 93 171 H105" fill="#c6a458"/>':'<path d="M44 171 Q46 143 70 147 Q96 149 93 173 L71 166Z" fill="#eee8cf"/>'}<path class="e22-hand" d="M78 219 L105 241 L128 250" stroke="#e4b78f" stroke-width="11" fill="none"/><path class="e22-leg" d="M77 249 L49 283 L80 306" stroke="#3e4d58" stroke-width="11" fill="none"/></g>
        <g class="e22-cycle"><circle cx="38" cy="326" r="29" fill="#fff8df"/><path d="M38 326 L71 267 L106 326Z M71 267 H128 L106 326 M128 267 L153 326 M125 250 H141 M60 264 H82" fill="none" stroke="#638f87" stroke-width="7"/><path d="M38 297 V355 M9 326 H67" stroke="#a3b4a5" stroke-width="2"/></g></g>`;
    }
    reshoot('scooterEco','狗狗肉摩托車・環保','入場：熄火的電動車停在路邊，坐墊垂下、車殼鬆落。蓄勢：兩位騎士牽來各缺一只輪胎的單車，拿出扳手接手零件。主動作：故障車的前後輪各自滾下、沿兩條軌跡裝進不同單車的前叉。揭示：兩人各自踩動踏板，兩台完整單車並肩接棒，顯示實際加入備戰區的角色。退場：故障車留在路旁，騎士騎向下一格。',[6500,280,1900,3900],d=>{
        const count=d.name?Math.min(2,String(d.name).split('・').length):2;
        return `<path d="M0 217 H400 M0 379 H400" stroke="#b9b7a2"/><path d="M8 400 H70 M105 400 H166 M202 400 H263 M299 400 H389" stroke="#b9b7a2" stroke-width="7"/>
        <path d="M181 174 L167 214 H218 L203 175" fill="#8a9891"/>
        <g class="e22-wreck"><path d="M96 153 Q103 109 164 119 L204 153 L242 104 H269 L288 163 H220 L188 181 H137Z" fill="#a9c4b1"/><path d="M117 114 H181" stroke-width="12"/><path d="M244 104 L237 88 H263" fill="none"/><path class="e22-shell" d="M150 124 H182 L208 153 L189 177 H155Z" fill="#71988f"/></g>
        ${commuter(0,'#d3a953')}${count>1?commuter(194,'#8ba2bd',true):''}
        <g class="e22-wrench left"><path d="M112 181 L133 162 M128 147 L123 160 L136 171 L150 166 M118 178 L110 185" fill="none" stroke="#6c8183" stroke-width="9"/></g>
        <g class="e22-wrench right"><path d="M278 180 L257 161 M242 165 L256 170 L267 157 L262 145 M273 175 L281 183" fill="none" stroke="#6c8183" stroke-width="9"/></g>
        <g class="e22-wheel-left">${tire(0,0,29)}</g>${count>1?`<g class="e22-wheel-right">${tire(0,0,29)}</g>`:''}
        <g class="e22-click"><path d="M135 300 L124 289 M172 300 L184 289 M152 289 V276 ${count>1?'M329 300 L318 289 M366 300 L378 289 M346 289 V276':''}" stroke="#d5a646" fill="none" stroke-width="6"/></g>`;
    },d=>`${d.name||'單車・單車'}・加入備戰區`);

    global.SignatureMotionV22 = {descriptions,kinds:Object.keys(descriptions)};
})(window);
