/* Original SVG card compositions. Actors retain their Chronicle silhouettes. */
(function (root) {
    const ink = '#171717', paper = '#fffdf7';
    const specs = Object.freeze({
        1: { name:'戰士', color:'#bcc9b7', caption:'鋼盔、直劍與樸實鎧甲。', direction:'沿用編年史的灰鋼盔與胸甲，以斜向劍勢和盾形背景建立首發戰士的輪廓。' },
        2: { name:'魔眼', color:'#c6b2dc', caption:'紫色虹膜，黑色直瞳。', direction:'保留杏仁眼與紫色血絲，以幾何護盾、放射刻線與凝視形成壓迫感。' },
        3: { name:'伊魯帕恩', color:'#dfb391', caption:'傷疤、鐐銬與不屈的身體。', direction:'沿用短黑刺髮、棕色上身和雙腕鐐銬；左右斷鏈襯出寬肩與傷疤。' },
        4: { name:'火車', color:'#b0c6cd', caption:'煤煙、連桿輪與紅色底盤。', direction:'沿用劇情蒸汽火車，以低處鐵軌與斜向速度線呈現前進；不使用高鐵造型。' },
        5: { name:'卡德', color:'#ddc798', caption:'破邊兜帽，三張命運。', direction:'保留小個子、褐色斗篷與露出的笑臉，讓三張牌環繞手勢，延續抽卡員之外的獨立造型。' },
        6: { name:'赫特', color:'#b6c4aa', caption:'壓低帽簷，守住瞄準線。', direction:'沿用編年史的灰綠頭盔、戰術背心與單支狙擊槍；斜向掩體與遠處準星襯出冷靜的射手。' },
        7: { name:'鯊魚鞋子', color:'#b2cdd4', caption:'三角尖牙，雙腳厚底。', direction:'沿用灰藍鯊魚、背鰭與一白一紅的厚底鞋，以張嘴前衝的橫向輪廓搭配貼地速度線。' },
        9: { name:'小圓盾', color:'#c4cbb8', caption:'小小一面，硬是不退。', direction:'新繪矮壯圓盾，金屬包邊、鉚釘與中央盾臍保留實物辨識；短手短腳踩穩，迎住側面碎石。' },
        10: { name:'玻璃心', color:'#e4bec6', caption:'心碎有聲，眼淚也有稜角。', direction:'新繪帶表情的玻璃心，以平塗切面、一道側裂與淚滴表現脆弱；主體仍是心形玻璃，不另塞一名人物。' },
        ...(root.CharacterArtRoster?.specs||{})
    });
    const path = (d, fill='none', width=4, stroke=ink) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const circle = (x,y,r,fill=paper,width=4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ink}" stroke-width="${width}"/>`;
    function playingCard(x,y,angle,fill=paper) {
        return `<g transform="translate(${x} ${y}) rotate(${angle})">${path('M-22-32h44v64h-44Z',fill,3)}${path('M-13-21h9m8 42h9','none',2)}${path('M0-12l8 12-8 12-8-12Z',fill===ink?paper:ink,2,fill===ink?paper:ink)}</g>`;
    }
    function figure(name, {x=0,y=0,scale=1,pose=''}={}) {
        let art='';
        const rosterActor=root.CharacterArtRoster?.figure(name,{x,y,scale,pose});
        if(rosterActor)return rosterActor;
        if(name==='小圓盾') art=
            path('M-65 6l-34 21 2 27M64 6l33 23-1 26','none',11)+circle(-99,56,9,'#b8bdb3',4)+circle(97,56,9,'#b8bdb3',4)+
            path('M-33 69l-8 36m74-36 9 36','none',13)+path('M-43 106h-20m106 0h19','none',10)+
            circle(0,0,80,'#8e9c97',6)+circle(0,0,67,'#c3cbc3',4)+
            path('M-54-38l17-17 83 84-18 18Z','#e5e8dd',0)+
            Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return circle(Math.cos(a)*73,Math.sin(a)*73,3.5,'#e5e8dd',2);}).join('')+
            circle(0,12,24,'#83918d',4)+path('M-40-20l16 6m49 0 16-6M-18 48h36','none',5)+
            path('M-47 10l7 9-6 12','none',3)+path('M-10-1l12-6 9 10','none',3,paper);
        if(name==='玻璃心') art=
            path('M-76 0l-29 29 13 20m166-49 29 29-13 20','none',10)+
            path('M-26 64l-10 44m62-44 10 44','none',11)+path('M-37 109h-18m92 0h18','none',8)+
            path('M0 87L-79 14Q-121-31-81-73-36-108 0-61 37-109 81-73 121-31 79 14Z','#bcdce1',6)+
            path('M-77-62q-30 28-2 58l16 15 2-63Z',paper,0)+path('M10-58q30-38 58-12l-35 15-6 78Z','#e5f1e9',0)+
            path('M-47 22L0 75l25-66-29 25Z','#96bdc6',0)+
            path('M-61-67l15 29-17 20 20 26-14 17','none',4)+
            path('M-45-28l19 7m48 0 20-7M-44-9q10 9 20 0m28 0q10 9 20 0M-16 31q16-19 32 0','none',4)+
            `<path d="M-37 7q-11 15-1 20 12-3 1-20Z" fill="#78b6c6" stroke="${ink}" stroke-width="3"/>`+
            path('M-88 36l9-7 13 14-8 12Z',paper,3);
        if(art) return `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
        return root.ChronicleArt?.figure(name,{x,y,scale,pose}) || null;
    }
    function render(id) {
        const spec=specs[id], actors={figure};
        if (!spec || !root.ChronicleArt?.figure) return null;
        const dots=Array.from({length:42},(_,i)=>circle(18+(i%7)*14,24+Math.floor(i/7)*14,1.3,ink,0)).join('');
        const common=`<rect width="360" height="320" fill="${paper}"/>${path('M0 64L360 0V229L0 302Z',spec.color,0)}<g opacity=".18">${dots}</g>${path('M15 301H345','none',3)}`;
        let scene='';
        if (+id===1) scene=path('M182 33l94 37-14 107-80 60-80-60L88 70Z','#e2e7dc',5)+path('M182 48v169M105 82l77 24 77-24','none',3)+path('M20 227l60-35m-52 61 38-15m218-125 45-43','none',4)+actors.figure(spec.name,{x:172,y:172,scale:1.12})+path('M104 209l-19 49m-5-3 22 9','none',10)+path('M58 180l45-19 22 18-9 60-34 16-30-35Z','#899b92',5)+path('M62 191l30-14 21 11-7 42-23 12-21-25Z','#cbd5c6',3)+path('M258 76l6-14 3 14 14 6-14 3-3 14-6-14-14-3Z',paper,2);
        if (+id===2) scene=path('M180 24L309 89 326 233 180 294 34 233 51 89Z','none',4)+path('M180 41L295 99 310 222 180 277 50 222 65 99Z','none',2)+path('M180 43v38m0 166v29M66 108l28 18m172 2 30-18M56 221l33-13m180-2 37 17','none',4)+circle(180,164,102,'none',2)+actors.figure(spec.name,{x:180,y:163,scale:.91})+path('M19 60l30 18M316 45l-20 31M23 272l31-19m260 15 23 16','none',4);
        if (+id===3) scene=path('M36 289L66 76l74 27L178 16l55 87 61-39 34 225Z','#d39375',0)+path('M24 107l57 35m198-12 58-31M29 228l39-9m229 3 38 12','none',5)+[0,1,2].map(i=>`<g transform="translate(${25+i*13} ${242-i*9}) rotate(-38)">${path('M-10-6h20v12h-20Z','#c8cbc6',3)}</g><g transform="translate(${302+i*13} ${223+i*8}) rotate(37)">${path('M-10-6h20v12h-20Z','#c8cbc6',3)}</g>`).join('')+actors.figure(spec.name,{x:180,y:170,scale:1.12})+path('M34 289l23-22 16 20m212 1 18-19 21 20','none',4);
        if (+id===4) scene=path('M0 241l360-19v98H0Z','#d8dbd5',0)+path('M3 298L324 236M60 320L347 244','none',6)+path('M38 275l17 20m23-28 17 21m28-28 17 18m26-26 16 16m26-24 12 13m20-21 10 10','none',5)+path('M13 160h62m-54 27h43m221-58 53-12m-40 37 39-10','none',4)+`<g transform="rotate(-5 185 180)">${actors.figure(spec.name,{x:206,y:193,scale:.83})}</g>`+path('M247 236l40-8 24 10-49 14Z','#667078',3)+circle(286,192,9,'#f3c644',3)+path('M305 191h25m-20-13 14-7m-12 33 14 6','none',3);
        if (+id===5) scene=path('M33 263Q180 11 327 263','none',3)+path('M39 267q145 53 285-4','none',3)+circle(180,162,106,'none',2)+actors.figure(spec.name,{x:180,y:179,scale:1.04,pose:'triple'})+playingCard(84,109,-23)+playingCard(280,52,12,ink)+playingCard(284,144,25,'#ee533c')+path('M62 177l-10 17 15 9m228-21 16 13-7 16M114 52l5-15m128 19 11-12','none',3)+path('M160 219q16-17 34-7','none',4);
        if (+id===6) scene=path('M28 245l50-95 53 11-17 99Z','#8f9e87',0)+path('M242 282l33-97 54 18 17 79Z','#9ba78d',0)+circle(278,74,35,'none',3)+path('M278 26v26m0 44v25m-47-47h26m43 0h26','none',3)+path('M22 112h57m-49 18h38','none',3)+actors.figure(spec.name,{x:157,y:177,scale:1.08})+path('M31 254l62-13 12 38-65 11Z','#b6b5a2',4)+path('M41 259l7 22m12-26 7 21m13-25 7 21','none',3)+path('M21 296l39-10m206 10 45-9','none',4);
        if (+id===7) scene=path('M14 250q47-34 83-11t79-3 78-7 92-5','none',4)+path('M31 273h90m-65 15h48m155-14h74m-52 15h31','none',4)+actors.figure(spec.name,{x:189,y:169,scale:.78,pose:'bite'})+path('M18 109h41m-29 17h26m241-17 34-12','none',4)+path('M68 47l-6 22m18-18-3 19M304 239l10-11 7 16','none',3)+path('M122 287q16-14 34-2m72 1q17-13 34-1','none',3);
        if (+id===8) scene=root.CharacterArtRoster?.scene(id,figure)||'';
        if (+id===9) scene=path('M58 233Q18 153 64 85M41 246Q-2 161 39 108','none',3)+path('M267 88q61 59 39 145','none',3)+actors.figure(spec.name,{x:181,y:172,scale:1.04})+path('M33 202l21-11 13 15-20 13Zm275 42 20-7 9 20-22 5Z','#a7aaa0',4)+path('M68 259l12-19m224-44 23-10M96 293h169','none',4);
        if (+id===10) scene=path('M42 44l50 16-16 61-40-9ZM283 224l37-14 12 41-35 17Z','#f0d4d4',0)+path('M281 50l20-12 7 26-22 10ZM44 207l-14 15 21 9 8-16Z','#c1e0e1',3)+path('M48 143l25 8m220-48 21 8M68 266l20-11m205 24 18-15','none',3)+actors.figure(spec.name,{x:179,y:170,scale:1.03})+path('M116 295h129','none',3);
        if (+id>=11) scene=root.CharacterArtRoster?.scene(id,figure)||'';
        if(!scene)return null;
        return `<svg class="character-art" viewBox="0 0 360 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${common}${scene}</svg>`;
    }
    const escape=value=>String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const idsByName=new Map(Object.entries(specs).map(([id,spec])=>[spec.name,+id]));
    function markup(card,className='') {
        if(!card)return '';
        // Transformed cards may retain the instance ID of their earlier form.
        const id=specs[card.id]?.name===card.name?card.id:idsByName.get(card.name);
        const svg=render(id);
        return svg?`<div class="battle-character-art ${escape(className)}" role="img" aria-label="${escape(card.name)}角色插畫">${svg}</div>`:'';
    }
    root.CharacterArt={specs,render,figure,markup};
    if(typeof module!=='undefined' && module.exports) module.exports={specs,render,figure,markup};
})(typeof window!=='undefined'?window:globalThis);
