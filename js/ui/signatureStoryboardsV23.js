/* Heavy motorcycle: three abilities, no invented passive or gameplay rolls in the artwork. */
(function (global) {
    const motion=global.SignatureMotion;
    if (!motion || !global.SignatureMotionV21) return;
    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const registry=[];
    const text=(x,y,value)=>`<text x="${x}" y="${y}" text-anchor="middle">${esc(value)}</text>`;
    const wheel=(x,y)=>`<g class="h23-wheel"><circle cx="${x}" cy="${y}" r="39" fill="#30373b"/><circle cx="${x}" cy="${y}" r="24" fill="#a6b5b1"/><circle cx="${x}" cy="${y}" r="8" fill="#30373b"/><path d="M${x-18} ${y-18} L${x+18} ${y+18} M${x+18} ${y-18} L${x-18} ${y+18}" stroke-width="4"/></g>`;
    function heavy() {
        return global.SportMotorcycleArt.render({wheelClass:'h23-wheel'});
    }
    const centered=()=>`<g transform="translate(-200 -230)">${heavy()}</g>`;
    const opponent=`<g class="h23-target"><circle cx="312" cy="166" r="28" fill="#e4ba96"/><path d="M283 208 Q312 193 339 210 L355 316 H269Z" fill="#8c9cab"/><path d="M291 220 L266 240 M333 222 L349 248" fill="none" stroke="#e4ba96" stroke-width="14"/></g>`;
    function scene(kind,title,description,beats,draw,result,data) {
        registry.push({kind,title,description,data,group:'character'});
        motion.scenes[kind]={character:true,duration:beats[0],cues:[[beats[1],1],[beats[2],2],[beats[3],3]],markup:(d={})=>
            `<div class="v21-stage h23-stage h23-${kind}${d.success===false?' failed':''}${d.success!==false&&d.connected===false?' avoided':''}${d.outcome==='blocked'?' blocked':''}${d.outcome==='dodged'?' dodged':''}${d.fatal?' fatal':''}"><header>${esc(title)}</header><svg class="v21-art" viewBox="0 0 400 430" stroke="#171717" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${draw(d)}</svg><div class="v21-result">${String(d.result??result(d)).split('・').map(v=>`<span>${esc(v)}</span>`).join('・')}</div></div>`};
    }
    scene('heavyWheelie','重型摩托車・翹孤輪','入場：長軸重車沿後輪煞痕入場，對手舉起兵器。蓄勢：騎士後仰拉住把手，前叉逐漸升起。主動作：前輪挑開兵器，對手手臂被迫垂下，攻勢隨之消退。揭示：顯示真正降低的攻擊力，永久生效。退場：車頭落回地面，後輪拖出短煙。',[5800,240,1750,3350],d=>`
        <path d="M0 355 Q200 333 400 355 V430 H0Z" fill="#bab6a0"/>${opponent}
        <g class="h23-blade"><path d="M295 228 L249 186 L226 150 L264 176 L308 216Z" fill="#d4d8c9"/><path d="M279 229 L306 202" stroke-width="10"/></g>
        <g class="h23-wheelie-bike"><g transform="translate(-80 -285)">${heavy()}</g></g>
        <path class="h23-wheelie-scrape" d="M25 337 H85 M34 350 H96 M40 363 H104" fill="none" stroke="#747e7c"/>
        <path class="h23-parry" d="M236 205 L226 178 M249 198 L261 175 M251 214 L280 216" stroke="#d5ad47" fill="none" stroke-width="8"/>
        <g class="h23-atk"><path d="M248 340 H375 V383 H248Z" fill="#dfc16b"/>${text(311,369,`ATK ${d.afterAtk??15}`)}</g>`,d=>`對手 ATK ${d.beforeAtk??20} → ${d.afterAtk??15}・永久降低 ${d.loss??5}`,{beforeAtk:20,afterAtk:15,loss:5});
    scene('heavyRush','重型摩托車・橫衝直撞','入場：道路標線向遠處收束，重車從彎道外側切入。蓄勢：騎士伏低身體，引擎震動、排氣噴出。主動作：車身沿斜向切線衝向對手；命中時撞開輪廓，失手時從對手前方偏出。揭示：只顯示實際命中、閃避、抵擋與傷害。退場：煞車燈亮起，煙塵向後消散。',[5800,220,1600,3350],()=>`
        <path d="M0 320 L155 70 H245 L400 320 V430 H0Z" fill="#8d9d9e"/><path d="M200 88 V133 M200 165 V211 M200 245 V307 M200 344 V416" stroke="#f4e2a1" stroke-width="9"/>
        <path class="h23-rush-skid" d="M-20 362 Q99 356 199 292" fill="none" stroke="#333d43" stroke-width="14"/>
        ${opponent}<path class="h23-block" d="M286 215 L346 228 L340 288 L313 308 L287 284Z" fill="#ceb768"/>
        <g class="h23-rush-bike">${centered()}</g>
        <g class="h23-exhaust"><path d="M25 293 Q15 267 45 272 Q61 243 82 272 Q114 258 122 295Z" fill="#d8d1b9"/></g>
        <path class="h23-hit" d="M283 246 L264 212 L299 225 L312 196 L324 233 L362 213 L344 251 L374 266 L335 278 L327 315 L305 283 L270 299 L284 269 L253 258Z" fill="#e7bd53"/>`,d=>d.success===false?'衝撞偏出・技能未命中':d.outcome==='dodged'?'對手閃避・未造成傷害':d.outcome==='blocked'?'攻勢被抵擋・未造成傷害':`衝撞命中・造成 ${d.damage??50} 傷害`,{success:true,connected:true,damage:50});
    scene('heavyAccident','重型摩托車・車禍','入場：雨後路面的胎痕突然折向，重車失去抓地力。蓄勢：騎士急煞，車身打橫滑出。主動作：幸運時滑入維修站的升降架，扳手鎖緊引擎並扶正車身；失敗時撞彎護欄，車身側倒熄火。揭示：依實際結果顯示回復或自身傷害、剩餘生命。退場：修復車重新點火，或讓故障車留在護欄旁。',[6200,240,1800,3650],()=>`
        <path d="M0 318 Q155 298 400 330 V430 H0Z" fill="#9aaba9"/><path d="M20 359 L117 352 M197 363 L291 369 M320 374 L390 383" stroke="#e6dcc0"/>
        <path class="h23-accident-skid" d="M-30 352 Q146 367 203 300" fill="none" stroke="#303b40" stroke-width="12"/>
        <g class="h23-workshop"><path d="M35 282 V92 H266 V282" fill="#a3b9ae"/><path d="M57 283 V127 H244 V283" fill="#5b6b70"/><path d="M113 293 H261 L247 314 H126Z" fill="#b77a56"/>${text(151,115,'維修站')}</g>
        <g class="h23-rail"><path d="M282 255 L384 281 L378 305 L278 279Z" fill="#c0ccc2"/><path d="M299 279 V339 M366 296 V354" stroke="#748d8c" stroke-width="12"/></g>
        <g class="h23-accident-bike">${centered()}</g>
        <g class="h23-wrench"><path d="M281 147 L218 230 M263 111 L267 144 L292 160 L319 147 M209 225 L195 246 L212 258 L232 237" fill="none" stroke="#d7c985" stroke-width="15"/></g>
        <g class="h23-repair-light"><path d="M89 198 L68 183 M110 174 L105 151 M258 217 L281 209" fill="none" stroke="#e3bb53" stroke-width="8"/></g>
        <g class="h23-crash-fragments"><path d="M246 344 L226 361 M278 355 L283 380 M316 345 L338 357" stroke="#b75c47" stroke-width="9"/></g>`,d=>d.success===false?`車禍・自身受到 ${d.damage??70} 傷害・HP ${d.hp??180}/${d.maxHp??250}`:`維修完成・實際回復 ${d.heal??70} HP・HP ${d.hp??250}/${d.maxHp??250}`,{success:true,heal:70,hp:250,maxHp:250});

    const skillKinds={'重型摩托車/翹孤輪':'heavyWheelie','重型摩托車/橫衝直撞':'heavyRush','重型摩托車/車禍':'heavyAccident'};
    // Reuse the established post-resolution routes, including its single-roll detection.
    Object.assign(global.SignatureMotionV21.skillKinds,skillKinds);
    global.SignatureMotionV23={registry,skillKinds};
})(window);
