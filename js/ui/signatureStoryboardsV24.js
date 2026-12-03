/* User-directed reshoots: fully-faired sport wheelie and a new airborne accident. */
(function(global){
    const motion=global.SignatureMotion;
    if(!motion || !global.SportMotorcycleArt) return;
    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const bike=()=>`<g transform="translate(-200 -230)">${global.SportMotorcycleArt.render({wheelClass:'s24-wheel'})}</g>`;
    const descriptions={};
    function reshoot(kind,title,description,beats,art,result){
        descriptions[kind]=description;
        const item=global.SignatureMotionV23?.registry.find(item=>item.kind===kind);
        if(item) item.description=description;
        motion.scenes[kind]={character:true,duration:beats[0],cues:[[beats[1],1],[beats[2],2],[beats[3],3]],markup:(d={})=>
            `<div class="v21-stage s24-stage s24-${kind}${d.success===false?' failed':''}${d.fatal?' fatal':''}"><header>${esc(title)}</header><svg class="v21-art" viewBox="0 0 400 430" stroke="#171717" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${art(d)}</svg><div class="v21-result">${String(d.result??result(d)).split('・').map(s=>`<span>${esc(s)}</span>`).join('・')}</div></div>`};
    }
    reshoot('heavyWheelie','重型摩托車・翹孤輪','入場：藍色整流罩仿賽從遠景直逼畫格，鏡頭切成上下兩道斜格。蓄勢：騎士收腿、拉起車頭，後輪獨自承重。主動作：仿賽以長段翹輪橫越上格，低風鏡與尖車頭劃出氣流；風壓跨格吹散下方對手的出拳架勢，拳套縮扁、手臂垂下。揭示：顯示實際永久降低的攻擊力。退場：車頭緩降，後輪滑向格外，氣流與對手縮小的拳勢留下最後停頓。',[6200,280,1800,3650],()=>`
        <defs><clipPath id="s24-wheelie-top"><path d="M0 0 H400 V270 L0 310Z"/></clipPath><clipPath id="s24-wheelie-bottom"><path d="M0 320 L400 280 V430 H0Z"/></clipPath></defs>
        <g clip-path="url(#s24-wheelie-top)"><path d="M0 0 H400 V270 L0 310Z" fill="#becfdf" stroke="none"/>
        <g class="w24-dashes"><path d="M15 70 H92 M6 110 H73 M318 40 H398 M311 91 H400 M0 265 L400 231" fill="none" stroke="#8ca3bc" stroke-width="7"/></g>
        <path d="M0 303 L400 260" stroke="#6d8296" stroke-width="12"/>
        <g class="w24-bike">${bike()}</g></g>
        <g clip-path="url(#s24-wheelie-bottom)"><path d="M0 320 L400 280 V430 H0Z" fill="#e3caa1" stroke="none"/>
        <g class="w24-opponent"><circle cx="64" cy="337" r="22" fill="#e8bb93"/><path d="M36 365 Q65 348 93 366 L113 429 H18Z" fill="#8d9dad"/><path class="w24-arm" d="M83 378 L143 357 L206 359" fill="none" stroke="#e8bb93" stroke-width="17"/></g>
        <g class="w24-glove"><path d="M196 327 Q223 305 249 317 Q273 303 295 320 Q326 324 324 356 L304 385 H228 L208 364 L183 362 L179 341Z" fill="#cb7153"/><path d="M205 330 L219 350 M232 320 L238 341 M262 321 L263 340 M225 372 H302" fill="none" stroke-width="4"/></g>
        <path class="w24-wind" d="M208 269 Q277 281 280 323 M239 265 Q311 273 315 319 M173 277 Q226 292 234 322" fill="none" stroke="#ecf0df" stroke-width="12"/>
        <path class="w24-loose" d="M240 389 L233 407 M274 390 L278 411 M307 386 L321 402" fill="none" stroke="#8e6d52"/>
        </g><path d="M0 310 L400 270 M0 320 L400 280" fill="none" stroke-width="7"/>`,d=>`對手 ATK ${d.beforeAtk??20} → ${d.afterAtk??15}・永久降低 ${d.loss??5}`);
    reshoot('heavyAccident','重型摩托車・車禍','入場：先以放大的前輪近景壓過積水，水花抹過鏡頭。蓄勢：抓地力突然消失，仿賽從水幕中彈起、車尾甩高。主動作：鏡頭拉遠，人車在空中甩轉；幸運時救援氣墊鼓起接住整車，救援貼片封上整流罩；失敗時擦過氣墊、翻倒在碎石路面。揭示：依實際結果顯示回復量或自身傷害與剩餘生命。退場：救援氣墊緩緩洩壓，修復車站穩；失敗車則倒置熄火。',[6500,260,1800,3950],()=>`
        <path d="M0 346 Q92 328 199 345 T400 347 V430 H0Z" fill="#9aaba8"/><path d="M23 395 L87 384 M130 390 L179 390 M320 391 L375 400" stroke="#dce3ce" stroke-width="7"/>
        <path d="M22 347 Q76 320 134 344 Q82 371 22 347Z" fill="#a0d1db"/>
        <g class="a24-close"><circle cx="200" cy="178" r="91" fill="#263340"/><circle cx="200" cy="178" r="65" fill="#476899"/><circle cx="200" cy="178" r="35" fill="#aebfbe"/><path d="M151 129 L249 227 M249 129 L151 227" stroke="#263340" stroke-width="12"/><path d="M185 20 L209 178" stroke="#a3b8c1" stroke-width="22"/><path d="M103 272 Q200 240 296 272" fill="none" stroke="#90c7d3" stroke-width="20"/></g>
        <g class="a24-splash"><path d="M70 265 L41 201 L101 235 L126 185 L162 235 L196 183 L228 236 L278 200 L284 253 L342 229 L321 278 L354 315 H49Z" fill="#b5dce1"/><path d="M94 270 Q202 248 301 280" fill="none" stroke="#81b5c3" stroke-width="10"/></g>
        <g class="a24-bag"><path d="M95 329 Q96 298 127 298 H329 Q354 301 353 330 L341 361 H108Z" fill="#dda85e"/><path d="M108 326 Q218 346 342 325 M127 300 L144 359 M318 300 L305 359" fill="none" stroke="#9c764e"/><path d="M352 332 H376 V348 H348" fill="#a2b9b2"/></g>
        <g class="a24-airbike">${bike()}</g>
        <g class="a24-patches"><path d="M203 255 L250 236 L258 250 L211 269Z M224 271 L267 254 L273 267 L232 284Z" fill="#fff4d5" stroke-width="3"/><path d="M222 251 L232 247 M240 264 L250 260" stroke="#b96b54" stroke-width="4"/></g>
        <g class="a24-gravel"><path d="M89 386 L103 375 L116 390Z M148 406 L161 396 L170 413Z M202 380 L217 373 L221 388Z M255 402 L267 391 L279 410Z" fill="#6b7f7e"/></g>`,d=>d.success===false?`車禍・自身受到 ${d.damage??70} 傷害・HP ${d.hp??180}/${d.maxHp??250}`:`安全接住・實際回復 ${d.heal??70} HP・HP ${d.hp??250}/${d.maxHp??250}`);
    global.SignatureMotionV24={descriptions,kinds:Object.keys(descriptions)};
})(window);
