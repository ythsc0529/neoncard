/* Five authored shot sequences. All selections and damage arrive from gameplay. */
(function (global) {
    const motion = global.SignatureMotion;
    if (!motion) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const p = (d,fill='none',cls='',stroke='#171717',w=5) => `<path class="${cls}" d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
    const c = (x,y,r,fill,cls='') => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
    const g = (cls,art) => `<g class="${cls}">${art}</g>`;
    const at = (x,y,s,art) => `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`;
    const tx = (x,y,t,cls='') => `<text class="${cls}" x="${x}" y="${y}" text-anchor="middle">${esc(t)}</text>`;
    const skillText = value => {
        const lines=Array.from(String(value||'技能')).join('').match(/.{1,11}/gu)||['技能'];
        return lines.map((line,i)=>tx(200,lines.length===1?397:390+i*28,line,'n27-skill-name')).join('');
    };
    const limb = (d,w=13) => p(d,'none','','#171717',w+5)+p(d,'none','','#e7c59d',w);
    const registry = [], descriptions = {};
    function scene(kind,title,beats,timing,art,result,data={}) {
        descriptions[kind] = ['入場：','蓄勢：','主動作：','揭示：','退場：'].map((s,i)=>s+beats[i]).join('。')+'。';
        registry.push({kind,title,description:descriptions[kind],data,group:'character'});
        motion.scenes[kind] = {character:true,duration:timing[0],cues:[[180,1],[timing[1],2],[timing[2],3]],markup:(d={})=>
            `<div class="v21-stage n27-stage n27-${kind}"><header>${esc(title)}</header><svg class="v21-art n27-art" viewBox="0 0 400 460" stroke="#171717" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs><clipPath id="n27-crop-${kind}"><path d="M0 0H400V460H0Z"/></clipPath></defs><g clip-path="url(#n27-crop-${kind})">${art(d)}</g></svg><div class="v21-result">${String(d.result??result(d)).split('・').map(t=>`<span>${esc(t)}</span>`).join('・')}</div></div>`};
    }
    const tire = (x,y,r=36) => g('n27-wheel',c(x,y,r,'#303a3b')+c(x,y,r*.7,'#c7cebf')+p(`M${x-r*.5} ${y-r*.5}l${r} ${r}m0-${r}l-${r} ${r}`,'none','','#171717',3));
    function motorcycle(name) {
        if (/重型/.test(name) && global.SportMotorcycleArt) return at(-4,-30,1,global.SportMotorcycleArt.render());
        const rider = p('M140 95l33 29 34-9 M151 143l-21 35 46 13','none','','#2f3946',14)+
            p('M109 96l19-13 30 35-11 30-36-16Z','#efc34e')+p('M128 85V70','none','','#e3b78d',12)+
            p('M101 62Q96 24 128 25q32 1 36 29l-22 21h-31Z','#fff5db')+p('M128 44l35 4-4 13-27 1Z','#6b8394');
        const hull = /水上/.test(name)
            ? p('M18 195Q120 158 267 166l-38 37Q115 236 18 195Z','#e85943')+p('M55 182l35-35h67l38 26M190 153l17-38 18 5','#f1cf65')
            : /狗狗肉/.test(name)
            ? tire(51,208,29)+tire(234,208,29)+p('M23 186Q29 148 91 153h44l35 32 31-64h25l24 72h-79l-31 21H60Z','#97bdac')+p('M52 150h83','none','','#171717',12)+p('M204 121l-8-11h29')
            : tire(46,208,35)+tire(235,208,35)+p('M46 208l59-59 71 22-32 37ZM201 117l34 91','none','','#ce6847',9)+p('M76 143h72l16 16H91Z','#e3b94d')+p('M17 173q32-24 62-3M207 172q27-19 55 4M195 117h25');
        return at(20,0,1.25,rider+hull);
    }
    scene('bicycleMotor','單車・單車變摩托',[
        '單車滑進長街，鏡頭切到齒盤與踩踏曲柄的巨大近景',
        '曲柄越轉越快，鏈條把動力送往雙輪，車架向兩邊撐開',
        '齒盤變成引擎；油箱、前叉與外殼分方向扣上，原本單車沿街變成真正抽到的車型',
        '新車煞停，完整呈現水上、越野、仿賽或狗狗肉的輪廓與本次車名',
        '車尾煙塵捲起街道，車身沿右側駛出畫格'
    ],[6500,1650,4100],d=>`
        ${p('M0 358 400 321V460H0Z','#bcbbaa')}${p('M0 397l400-37M24 435l100-10m70-6 100-10','none','','#fffdf7',8)}
        ${g('n27-cycle',at(50,205,1.05,tire(40,100,39)+tire(250,100,39)+p('M40 100l62-92 57 92H40ZM102 8l97-22-40 114M199-14l51 114-35-126h-40M102 8 88-17H65','none','','#6b8c82',7)+c(159,100,17,'#bcc7b4')+g('n27-small-crank',p('M159 100l22 17m-3 0h18','none','','#171717',6))))}
        ${g('n27-fit-tank',p('M154 242q40-48 89-12l22 37H154Z','#bc6250'))}
        ${g('n27-fit-engine',p('M150 274h79v56h-79Z','#7b8985')+p('M159 287h61m-61 14h61m-61 14h61'))}
        ${g('n27-fit-fork',p('M285 204l39 107m-48-107h40','none','','#c9b16c',12))}
        ${g('n27-new-motor',at(0,52,1,motorcycle(d.name||'越野摩托車')))}
        ${g('n27-motor-dust',p('M23 367q-22-38 17-48 4-43 45-22 33-35 59 9 40-7 40 35Z','#e1c99f'))}
        ${g('n27-crank-close',p('M0 0H400V460H0Z','#dfd9bb')+p('M-10 344 410 254','none','','#6b8c82',28)+p('M-10 73 410 207','none','','#6b8c82',24)+
            c(200,241,104,'#697e76')+c(200,241,73,'#dce0ce')+p('M-5 158H199Q289 159 289 241T199 324H-5','none','','#171717',11)+
            g('n27-crank',c(200,241,18,'#cbb36d')+p('M200 241l62 53','none','','#171717',14)+p('M246 296h59','none','','#475d69',18))+tx(200,66,'踩到引擎醒來！','n27-sfx'))}
    `,d=>`${d.name||'摩托車'}・加入備戰區`,{name:'重型摩托車'});

    const planetColors = {'太陽':'#dbad58','水星':'#a6aaa0','金星':'#d2b873','地球':'#819eaa','火星':'#bc7560','木星':'#bc9d7c','土星':'#c8b980','天王星':'#a5c4bd','海王星':'#7189ad','冥王星':'#a89d9f','北極星':'#d7cb99'};
    function planet(name,x,y,r) {
        return at(x,y,r/90,c(0,0,90,planetColors[name]||'#a6aaa0')+
            (name==='地球'?p('M-63-60-18-73 10-42-3-13 24 11 3 30-16 11-36 42-28 13-62-8-84-13M40 38l29-7 12 23-39 21Z','#8da47c')
            :name==='土星'?`<ellipse cx="0" cy="0" rx="135" ry="26" transform="rotate(-22)" fill="none" stroke="#9c8e68" stroke-width="16"/>`
            :name==='北極星'?p('M0-69 15-16 67 0 15 16 0 70-15 16-67 0-15-16Z','#fff1c2')
            :p('M-58-43Q-4-14 66-34M-77 12Q-4 44 79 22M-41 65l34-3','none','','#171717',6)));
    }
    scene('planetDeath','星球死亡・星塵新生',[
        '舊星球佔滿鏡頭，表面裂縫沿大陸與條帶伸展',
        '上下兩半錯開，碎星殼散落，只有一小點星種留在中央',
        '鏡頭退入深空；碎片沿收束螺旋回到星種，擠成新星球，再由中心膨脹展開',
        '真正抽到的新星球轉正停穩，舊星球與繼承名稱清楚分列',
        '星塵退往深空，新的星球沿上方離開'
    ],[6600,1850,4200],d=>`
        ${p('M0 0H400V460H0Z','#303642')}${[[37,54],[329,74],[70,341],[349,351],[208,34],[29,219],[371,220]].map(([x,y])=>p(`M${x-4} ${y}h8m-4-4v8`,'none','','#d6d2ba',2)).join('')}
        ${g('n27-old-top',`<svg x="0" y="0" width="400" height="235" viewBox="0 0 400 235" overflow="hidden">${planet(d.from||'地球',200,227,143)}</svg>`)}
        ${g('n27-old-bottom',`<svg x="0" y="235" width="400" height="225" viewBox="0 235 400 225" overflow="hidden">${planet(d.from||'地球',200,227,143)}</svg>`)}
        ${p('M75 180l67 23 37-34 31 61 44-19 68 58','none','n27-planet-crack','#fff0cf',9)}
        ${g('n27-star-debris',[0,1,2,3,4,5].map((n)=>g(`n27-debris n27-debris-${n}`,at(200,227,1,p(`M${-15+n*6} ${-125+n*43}l22-10 17 24-26 10Z`,'#b5ae92')))).join(''))}
        ${p('M45 177C8 371 361 453 365 218S63 54 91 213 309 346 308 215 152 106 160 219 250 275 239 225','none','n27-star-spiral','#d3bd80',5)}
        ${c(200,227,13,'#fff1c2','n27-star-seed')}
        ${g('n27-new-planet',planet(d.name||'火星',200,227,d.name==='土星'?99:126))}
        ${g('n27-planet-labels',tx(200,49,`${d.from||'原星球'} 殞落`,'n27-light')+tx(200,423,`星塵繼承 → ${d.name||'新星球'}`,'n27-light'))}
    `,d=>`${d.from||'原星球'} 殞落・${d.name||'新星球'} 加入備戰區`,{from:'地球',name:'火星'});

    const worker = () => p('M-29 55l-12 62h36L0 70l12 47h36L29 55Z','#756e54')+
        p('M-42 64l7-94h70l9 94Z','#a38d63')+c(0,-76,36,'#e7c59d')+
        p('M-39-87q0-44 39-44t39 44Z','#c2ad67')+p('M-47-87h94v11h-94Z','#cbb36d')+
        p('M-29-71h23v20h-23Zm35 0h23v20H6ZM-6-61H6','#a9b8ae')+p('M-12-34q12 9 24 0');
    scene('blastDouble','爆破・爆破',[
        '安全帽與護目鏡特寫切開，爆破工把木盒壓柄抬高，遠處石堆進入畫格',
        '雙手握緊橫柄，纜線沿地面一路接到石堆',
        '爆破工全身下壓；訊號沿彎曲線路跑到石堆，前後兩層煙柱接力爆開、岩片拋向兩側',
        '煙塵露出真實傷害、施放次數與下一次基礎傷害；抵擋與閃避分別標示',
        '爆破工收勢，煙團與岩片向上收起，畫格翻頁'
    ],[6700,1850,4300],d=>`
        ${p('M0 335 400 305V460H0Z','#b9aa8d')}${p('M237 315l26-44 40 8 30-48 39 80Z','#929b92','n27-blast-rock')}
        ${g('n27-worker',at(91,264,.77,worker()+g('n27-press-arms',limb('M-34-13-42 12 10 16M34-13 56 6 42 16'))))}
        ${p('M89 303h69v65H89Z','#997d58')}${p('M104 322l36 29m-36 0 36-29')}
        ${g('n27-plunger',p('M117 305v-48h14v48Z','#a0aaa0')+p('M91 256h66','none','','#171717',12))}
        ${p('M158 348q40 27 60-9t43-21l44-16','none','','#515e54',7)}
        ${p('M158 348q40 27 60-9t43-21l44-16','none','n27-fuse','#f1cc68',4)}
        ${g('n27-boom-back',p('M217 316q-34-30-7-53-33-54 14-65-3-51 43-41 25-45 55-8 43-13 42 31 48 7 24 54 31 28-5 54l-6 35Z','#d4b16a'))}
        ${g('n27-boom-front',p('M202 348q-28-38 6-54-9-38 25-40 14-38 44-13 32-34 53 2 49-7 41 37 35 23 9 54Z','#e1ceb0')+p('M230 294q28-26 45 4m16-20q31-8 39 20','none','','#a48f74',4))}
        ${g('n27-rock-chips',p('M239 242l-16-23 23-10 8 26Z M331 244l19-28 21 19-25 22Z M282 183l-5-24 19-5 9 26Z','#7e8b82'))}
        ${g('n27-blast-stats',tx(200,66,`第 ${d.count??1} 次爆破`)+tx(200,111,`${d.baseDamage??10} → ${d.nextDamage??20}`,'n27-sfx')+tx(200,420,'本次基礎 → 下次基礎'))}
        ${g('n27-worker-close',p('M0 0H400V460H0Z','#d4c7a8')+at(200,328,2.1,worker())+p('M0 358 400 295V460H0Z','#997d58')+tx(200,415,'壓下去！','n27-sfx'))}
    `,d=>`${d.outcome==='dodged'?'對手閃避':d.outcome==='blocked'?'傷害被抵擋':`造成 ${d.damage??10} 傷害`}・第 ${d.count??1} 次・下次基礎 ${d.nextDamage??20}`,{count:1,baseDamage:10,nextDamage:20,damage:10});

    function ninja(echo=false) {
        return p('M-27 50l-27 55h30L0 65l29 40h31L27 50Z','#475d69')+p('M-41 54l6-87h70l9 87Z',echo?'#becbb2':'#859a7d')+
            p('M-30-10h21v30h-21Zm39 0h21v30H9Z','#a9b79a')+c(0,-75,34,'#e7c59d')+
            p('M-37-87l-5-24 18 2-1-27 23 15 18-22 9 29 24-3-12 32Z','#c1c9c6')+
            p('M-34-102l70 11-3 20-70-11Z','#596c75')+p('M-26-98l43 7-2 14-43-6Z','#bac5bf')+
            p('M-33-68l32 7 34-7-7 31h-49Z','#38464e')+p('M13-68h11','none','','#bc6250',5)+
            g('n27-copy-arms',limb('M-33-17-52 7-16 25M33-17 53-46 20-57'));
    }
    scene('momentCopy','摳屎不累・寫輪眼',[
        '灰白刺髮與面罩的眼部近景橫切入畫，紅色虹膜轉出三枚墨勾',
        '鏡頭從眼中退開，對手的施術姿勢落在左側斜格，摳屎不累凝視對手',
        '左格手臂先抬起，右格延後半拍做出同一姿勢；紅色視線穿過分格，動作墨跡在掌心合攏',
        '複製到的真實技能在雙掌之間蓋印，來源與取得者分列',
        '兩格同步收勢，技能印章與紅色視線收成一條墨線'
    ],[6700,1750,4200],d=>`
        ${p('M8 58h184v307H8Z','#d0c5ae')}${p('M207 85h185v307H207Z','#afbcae')}
        ${g('n27-observed',at(95,265,.75,p('M-25 44l-13 63h31L0 58l20 49h29L25 44Z','#657980')+p('M-37 45l4-88h66l5 88Z','#9ca9a7')+c(0,-79,29,'#e7c59d')+p('M-32-86q0-39 32-39t32 39Z','#586c71')+g('n27-copy-arms',limb('M-33-17-52 7-16 25M33-17 53-46 20-57'))))}
        ${g('n27-copy-ninja',at(301,294,.79,ninja()))}
        ${p('M98 154 199 117 301 180','none','n27-copy-ray','#bc6250',7)}
        ${g('n27-copy-seal',p('M26 372l348-26v74L26 442Z','#e4ce89')+skillText(d.skill))}
        ${g('n27-copy-labels',tx(96,43,d.source||'對手','n27-small')+tx(299,72,d.target||'摳屎不累','n27-small'))}
        ${g('n27-eye-close',p('M0 0H400V460H0Z','#596c75')+p('M0 145 400 110V329L0 368Z','#e7c59d')+
            p('M27 253Q199 119 374 233 203 359 27 253Z','#fffdf7')+
            g('n27-iris',c(203,242,65,'#bc6250')+c(203,242,22,'#171717')+[0,1,2].map(i=>`<g transform="rotate(${i*120} 203 242)">${p('M207 191q35-10 24 18-23 8-24-18Z','#171717')}</g>`).join(''))+
            p('M24 203Q184 100 375 184','none','','#171717',13)+p('M0 340l400-46v166H0Z','#38464e'))}
    `,d=>`複製成功：${d.skill||'技能'}・${d.source||'對手'} → ${d.target||'摳屎不累'}`,{moment:'copy',source:'戰士',skill:'戰吼',target:'摳屎不累'});

    const leaf = (x,y,s=1) => at(x,y,s,p('M-20 13q-15-38 35-43 16 39-35 43Z','#8da47c')+p('M-23 22 13-24','none','','#4c6553',3));
    scene('tea','抽茶・一盞新葉',[
        '鏡頭沿茶樹枝條推近，手指摘下一芽兩葉，茶葉落向敞開的茶壺',
        '陶壺轉正，壺蓋輕落；熱水壺傾斜，水線從右上方灌入壺心',
        '茶葉在壺中舒展成旋渦，壺身側轉，把琥珀茶湯倒入前方寬茶盞，蒸氣掀開上方留白',
        '茶盞停穩，本次真正抽到的茶名與完整角色插畫在蒸氣後出現',
        '茶壺與茶盞沿茶盤滑走，最後一縷蒸氣帶走結果'
    ],[6600,1800,4150],d=>`
        ${p('M0 393Q200 362 400 393v67H0Z','#b7a17b')}${p('M14 424H386','none','','#796b54',5)}
        ${g('n27-tea-branch',p('M-10 105q109-63 234-20','none','','#657b58',9)+leaf(47,81)+leaf(108,74,.9)+leaf(174,85,1.1))}
        ${g('n27-pick-hand',limb('M324 18 281 69 220 101',22)+limb('M220 101 192 89 180 99M220 101 196 113 183 105',9))}
        ${g('n27-falling-leaves',leaf(181,100,.8)+leaf(205,112,.65))}
        ${g('n27-teapot',p('M95 241Q61 210 53 237q-5 30 43 38','none','','#755f49',12)+p('M197 243l50-34-15 65-36 12','#9a7959')+
            p('M98 218q48-25 97 0l19 82q-59 47-131 0Z','#a78b63')+p('M107 238q34-15 69-4','none','','#d6c498',6)+
            g('n27-tea-lid',p('M91 218q54-34 111 0Z','#b99f74')+c(147,192,9,'#755f49')))}
        ${g('n27-kettle',p('M293 88q-27-39 18-48 38-1 30 38','none','','#4b5e63',10)+p('M264 82h94l18 79q-59 36-123 0Z','#8ba5a5')+p('M264 113l-35-12 25 45Z','#8ba5a5'))}
        ${p('M253 142Q199 146 155 228','none','n27-hot-water','#d5e3da',10)}
        ${g('n27-tea-swirl',p('M115 269q38-28 68 0-17 30-48 9 5-19 29-11','none','','#715b38',6))}
        ${p('M237 263Q290 300 297 349','none','n27-tea-pour','#b38a46',11)}
        ${g('n27-teacup',p('M245 347h121l-18 49q-44 23-85 0Z','#e8dfc6')+`<ellipse cx="305" cy="347" rx="60" ry="14" fill="#b38a46"/>`)}
        ${p('M284 331q-24-28 5-49t0-48M324 329q28-30 4-51t0-42','none','n27-steam','#e5deca',8)}
        ${g('n27-tea-reveal',p('M58 23h284v187H58Z','#f4ecd4')+
            (global.CharacterArt?.markup?.({name:d.name||'梅子綠茶'})?`<foreignObject x="81" y="26" width="238" height="159"><div xmlns="http://www.w3.org/1999/xhtml" class="n27-tea-portrait">${global.CharacterArt.markup({name:d.name||'梅子綠茶'})}</div></foreignObject>`:leaf(200,104,1.5))+
            tx(200,201,d.name||'茶類','n27-tea-name'))}
    `,d=>`${d.name||'茶類'}・加入備戰區`,{name:'梅子綠茶'});

    const previousCombat = motion.combat.bind(motion);
    motion.combat = args => args.attacker?.name==='爆破' && args.skill?.name==='爆破' ? Promise.resolve() : previousCombat(args);
    const previousReveal = motion.cardRevealKind.bind(motion);
    motion.cardRevealKind = (attacker,skill) => attacker?.name==='單車' && skill?.name==='單車變摩托' ? 'bicycleMotor' : previousReveal(attacker,skill);
    if (global.SignatureMotionV21) global.SignatureMotionV21.skillKinds['爆破/爆破']='blastDouble';
    global.SignatureMotionV27 = {registry,descriptions};
})(window);
