/* Two complete reshoots: illustrated cuts, connected hand poses and new action paths. */
(function (global) {
    const motion = global.SignatureMotion;
    if (!motion || !global.SignatureMotionV25) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const descriptions = {};
    const p = (d,fill='none',cls='',stroke='#171717',width=5) => `<path class="${cls}" d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
    const c = (x,y,r,fill,cls='') => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
    const g = (cls,art) => `<g class="${cls}">${art}</g>`;
    const at = (x,y,s,art) => `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`;
    const text = (x,y,value,cls='') => `<text class="${cls}" x="${x}" y="${y}" text-anchor="middle">${esc(value)}</text>`;
    const limb = (d,width=13) => p(d,'none','','#171717',width+5)+p(d,'none','','#e7c59d',width);
    const face = () => `<ellipse cx="0" cy="0" rx="39" ry="47" fill="#e7c59d"/>`+
        p('M-41-12-45-51-24-44-10-73 12-49 32-60 45-16 20-27-3-17-24-27Z','#d9ddd1')+
        p('M-37-14 H37 V11 H-37Z','#39434d')+p('M-10 30 Q3 37 15 28');
    const profile = () => p('M-28-18 Q-32-58 2-60 Q31-62 34-29 L48-11 34-5 V15 Q24 40 0 43 Q-35 34-28-18Z','#e7c59d')+
        p('M-35-14-47-58-24-50-12-80 9-57 28-66 35-32 14-40-7-26Z','#d9ddd1')+
        p('M-30-23 33-31 37-13-28-4Z','#39434d')+p('M18 20 33 17');
    function caster(pose,x,y,s,cls) {
        const legs = pose==='launch'
            ? p('M-24 63-59 103-82 105-86 119 H-44 L2 81 44 109 H79 V95 H55 L26 61Z','#586271')
            : p('M-24 59-32 101 H-50 V114 H-13 L0 69 13 114 H50 V101 H32 L24 59Z','#586271');
        const coat = p('M-43 79-34-28 H34 L46 80 16 73 1 94-19 77Z','#596276')+
            p('M-30-27 V-48 H30 V-27 L0-14Z','#7a8598')+p('M0 11 13 30 0 49-13 30Z','#aaa1bb');
        const arms = pose==='launch'
            ? g('n26-push-arm',limb('M30-13 67-36 108-45')+limb('M100-46 122-50',7)+limb('M103-40 124-36',7))+
              g('n26-brace-arm',limb('M-30-13-12 9 50-26'))
            : g('n26-seal-arms',limb('M-31-14-17-33 8-39 M31-14 17-33-6-39')+
              limb('M-6-39 2-59 11-43 M8-39 17-57',6));
        return g(cls,at(x,y,s,legs+coat+at(0,-83,.86,pose==='launch'?profile():face())+arms));
    }
    const city = () => g('n26-city',p('M0 340 V130 L58 112 V341 M341 341 V104 L400 126 V341','#b6bfbd')+
        p('M12 154 44 147 V176 L12 182Z M12 210 44 204 V231 L12 237Z M354 142 387 149 V176 L354 169Z M354 203 387 210 V237 L354 230Z','#d6d8c7')+
        p('M0 343 174 284 400 343 V470 H0Z','#a8aba1')+p('M0 422 174 284 400 421 M113 470 174 284 250 470','none','','#747e79',3));
    const enemy = cls => g(cls,at(324,296,.7,
        p('M-22 56-32 93 H-47 V105 H-17 L0 67 17 105 H47 V93 H32 L22 56Z','#64757b')+
        p('M-32-15 H32 L39 62 H-39Z','#9ca9a7')+c(0,-48,28,'#e7c59d')+
        p('M-29-53 Q-30-91 0-91 Q30-91 29-53 L0-66Z','#a4afac')+
        p('M-15-46 H-7 M7-46 H15 M-8-28 H8')+
        limb('M-30-2-48-19-27-36 M30-2 48-19 27-36',10)));
    function reshoot(kind,title,beats,timing,art,result) {
        const description = ['入場：','蓄勢：','主動作：','揭示：','退場：'].map((label,i)=>label+beats[i]).join('。')+'。';
        descriptions[kind] = description;
        const item = global.SignatureMotionV25.registry.find(item=>item.kind===kind);
        if (item) item.description = description;
        motion.scenes[kind] = {character:true,duration:timing[0],cues:[[180,1],[timing[1],2],[timing[2],3]],markup:(d={})=>
            `<div class="v21-stage n26-stage n26-${kind}"><header>${esc(title)}</header><svg class="v21-art n26-art" viewBox="0 0 400 470" stroke="#171717" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs><clipPath id="n26-crop-${kind}"><path d="M0 0 H400 V470 H0Z"/></clipPath></defs><g clip-path="url(#n26-crop-${kind})">${art(d)}</g></svg><div class="v21-result">${String(d.result??result(d)).split('・').map(s=>`<span>${esc(s)}</span>`).join('・')}</div></div>`};
    }

    reshoot('wuDomain','嗚條烏・領域展開',[
        '斜切近景中，嗚條烏拉起眼罩一角，露出單眼；下一格切到雙手指印',
        '兩指扣合，腳下墨池向街道外緣漫開，樓影與路面逐漸被黑色領域吞沒',
        '鏡頭拉回全身；巨大的留白天幕張開，來襲刀刃越靠近就越被切成短小殘影，最後停在身前的空隙',
        '嗚條烏收手站穩，三道領域刻痕亮起，顯示原有三回合免疫保護',
        '白色天幕闔成一線，星點與墨潮回收到腳下，人物隨黑頁收起'
    ],[6600,1850,4200],()=>`
        ${p('M0 0 H400 V470 H0Z','#bcc6c9')}${city()}
        <ellipse class="n26-ink-pool" cx="117" cy="391" rx="39" ry="10" fill="#24232e"/>
        ${g('n26-void',p('M0 0 H400 V470 H0Z','#24232e','', '#24232e')+
            p('M28 154 Q139-22 369 120 Q257 40 129 123 Q73 161 28 154Z','#fffdf7','n26-white-vault')+
            p('M30 159 Q176 216 363 126','none','n26-vault-edge','#a29db7',3)+
            [[42,52],[310,42],[351,246],[69,278],[248,177],[208,341],[359,383],[24,422],[288,442],[163,64]].map(([x,y],i)=>
                g(`n26-star n26-star-${i%3}`,p(`M${x-5} ${y} H${x+5} M${x} ${y-5} V${y+5}`,'none','','#e2dcc5',2))).join('')+
            p('M14 395 Q125 364 391 404 M25 420 Q207 397 374 436','none','n26-tide-lines','#726c88',3))}
        ${enemy('n26-domain-enemy')}${caster('seal',116,300,.84,'n26-domain-caster')}
        ${p('M366 250 283 267 366 284 345 267Z','#dfc57d','n26-approach-blade')}
        ${g('n26-distance-slices',p('M211 257 211 278 M224 252 225 281 M245 246 247 287 M277 240 282 294','none','','#e4d7bd',4))}
        ${g('n26-domain-ticks',[0,1,2].map(i=>p(`M${77+i*32} 407 l12-10 10 10-10 10Z`,'#d6c285')).join(''))}
        ${g('n26-domain-close',
            p('M0 0 H400 V470 H0Z','#cec5d2','', '#cec5d2')+
            p('M13 17 H386 V239 L13 267Z','#ced1bd')+
            at(132,146,1.38,p('M-57 78-44 37 H45 L57 78Z','#596276')+`<ellipse cx="0" cy="0" rx="39" ry="47" fill="#e7c59d"/>`+
                p('M-41-12-45-51-24-44-10-73 12-49 32-60 45-16 20-27-3-17-24-27Z','#d9ddd1')+
                g('n26-open-eye',p('M5-3 Q18-16 31-3 Q18 10 5-3Z','#fffdf7')+`<circle cx="19" cy="-3" r="7" fill="#8cadbc" stroke-width="2"/><circle cx="20" cy="-3" r="2" fill="#171717" stroke="none"/>`)+
                p('M-37-14 H37 V11 H-37Z','#39434d','n26-lifted-fold')+p('M-10 30 Q3 37 15 28'))+
            g('n26-lift-hand',limb('M285 234 248 181 198 144',15)+limb('M197 145 184 125 174 127',8))+
            p('M265 63 295 47 326 61 M271 91 299 76 326 88','none','','#8b96a1',3)+
            p('M41 295 353 267 V449 H41Z','#eee3bc')+
            g('n26-seal-close',p('M73 442 108 365 151 381 124 442Z M276 442 246 380 288 363 330 442Z','#596276')+
                limb('M127 391 157 343 202 329 M273 391 242 343 195 327',21)+
                limb('M191 332 210 288 222 299 212 337 M204 331 235 295',10)+
                p('M178 352 196 367 217 352','none','','#bd997f',3))+
            p('M20 279 380 248','none','','#171717',8))}
    `,d=>`領域展開・免疫保護 ${d.turns ?? 3} 回合`);

    reshoot('wuHollow','嗚條烏・虛式',[
        '側臉與雙手佔據上下斜格，紅藍術式以細線纏入兩指間，不再從遠處搬運兩顆光球',
        '指尖彼此抵住，把交纏的術式壓成一點；嗚條烏彎膝側身，後手抵住前臂蓄勢',
        '鏡頭切成低角度全身，角色弓步彈指，紫色高密度核心從身前急速放大射出；攻勢貫穿對手所在的漫畫格，黑框裂片向外飛散',
        '對手仍以受擊姿勢站在碎框後，顯示真正直接扣除的生命值與歸零的順轉／反轉',
        '紫色尾流從裂開的格框抽離，嗚條烏收回指尖，碎框沿斜向翻頁退場'
    ],[6900,1900,4400],d=>`
        ${p('M0 0 H400 V470 H0Z','#d4cbd7')}${city()}
        ${g('n26-impact-panel',p('M263 67 H390 V428 H263Z','#dfd6be')+enemy('n26-hollow-enemy'))}
        ${g('n26-launch-figure',caster('launch',93,320,.86,'n26-launch-caster'))}
        ${p('M163 279 Q251 218 400 177 V326 Q262 324 163 279Z','#ac89b7','n26-shot-wake')}
        ${p('M176 280 Q272 247 400 238','none','n26-wake-core','#f1dfe8',12)}
        ${g('n26-projectile',c(239,254,67,'#a780b3')+
            p('M202 207 Q259 166 295 229 M183 258 Q184 317 252 321','none','','#e7d7e8',9)+
            p('M214 222 247 208 277 239 261 274 224 285 204 257Z','#cab0ce')+
            p('M217 238 242 226 259 244 249 263 228 263Z','#f9e9f0')+
            p('M179 235 145 248 182 268','#8c6497'))}
        ${g('n26-frame-fragments',p('M263 67 V170 L281 151 277 67Z','#171717','n26-frame-a')+
            p('M263 300 V428 H277 V322Z','#171717','n26-frame-b')+
            p('M390 96 375 96 378 193 390 209Z','#171717','n26-frame-c')+
            p('M378 323 375 408 390 428 V304Z','#171717','n26-frame-d'))}
        ${g('n26-hit-ribbons',p('M266 186 281 212 274 243 294 271 283 306 299 329','none','','#faf0d9',10)+
            p('M341 172 331 214 351 244 340 279 361 316','none','','#bd91c4',8))}
        ${g('n26-hollow-stats',text(301,418,`−${d.damage ?? 200} HP`,'n26-damage')+text(191,450,'順轉 0 ／ 反轉 0','n26-resource-zero'))}
        ${g('n26-hollow-close',
            p('M0 0 H400 V470 H0Z','#cec5d2','', '#cec5d2')+
            p('M10 12 H390 V214 L10 246Z','#cabcd0')+
            at(105,143,1.42,p('M-57 78-44 37 H45 L57 78Z','#596276')+profile())+
            p('M218 45 Q287 41 334 95 M224 61 Q278 59 322 107','none','','#9884a2',3)+
            p('M21 272 380 233 V457 H21Z','#ede1c9')+
            g('n26-compress-left',p('M31 452 60 369 97 377 92 452Z','#596276')+
                limb('M75 390 117 342 189 333',24)+limb('M170 331 216 319 231 329',11)+limb('M167 344 211 348 229 340',10))+
            g('n26-compress-right',p('M295 453 292 375 332 362 366 453Z','#596276')+
                limb('M315 389 277 341 233 333',24)+limb('M252 334 219 319',10))+
            p('M68 289 Q139 256 208 324 M330 264 Q263 257 226 324','none','n26-thread-blue','#789fb5',7)+
            p('M76 300 Q152 277 208 334 M327 277 Q275 294 226 334','none','n26-thread-red','#ba706a',7)+
            g('n26-pinpoint',c(222,332,18,'#9c79ad')+c(222,332,6,'#fff3e9'))+
            p('M15 258 385 221','none','','#171717',8))}
    `,d=>`虛式・直接扣除 ${d.damage ?? 200} HP・順轉／反轉歸零`);

    global.SignatureMotionV26 = {descriptions,kinds:['wuDomain','wuHollow']};
})(window);
