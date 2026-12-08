/* User-directed cigarette scene: smoking -> exhalation -> opponent's lungs. */
(function(root){
    const m=root.SignatureMotion,registry=root.SignatureMotionV29?.registry;
    if(!m||!registry)return;
    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const p=(d,fill='none',cl='',w=5,stroke='#272b2e')=>`<path class="${cl}" d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
    const g=(cl,a)=>`<g class="${cl}">${a}</g>`;
    const actor=(name,x,y,scale,cl='')=>g(cl,root.CharacterArt?.figure?.(name,{x,y,scale})||'');
    const lungs='M278 322q-38-27-68 19-49 66-66 167-13 91 56 91 57-2 79-61Z M322 322q38-27 68 19 49 66 66 167 13 91-56 91-57-2-79-61Z';
    const branches='M300 226v112m0-26-57 64m57-64 57 64M243 376l-31 86m31-86 18 74m96-74 31 86m-31-86-18 74M212 462l-31 39m31-39 10 67m39-79-15 56m142-44 31 39m-31-39-10 67m-39-79 15 56';
    const description='入場：手指把一支白色濾嘴菸送到嘴邊，側臉吸一口，菸頭亮起。蓄勢：手放下，嘴唇吐出煙霧，鏡頭跟煙飄向敵人的口鼻。主動作：視角推入敵人胸口，煙沿氣管分成兩路，進入肺部並在分支內擴散；抵擋或閃避時煙未進入。揭示：命中時肺部被灰煙覆蓋，畫面震動一下，肺部示意旁呈現真正傷害及最大生命20%基礎。退場：鏡頭退離胸口，餘煙從畫面邊緣散去。';
    registry.find(i=>i.kind==='cigaretteHarm').description=description;
    m.scenes.cigaretteHarm={
        character:true,duration:9600,cues:[[100,1],[1450,2],[3300,5],[4700,6],[5700,7],[6700,3]],
        markup:(d={})=>{
            const hit=!['blocked','dodged'].includes(d.outcome),outcome=hit?'hit':d.outcome;
            const damage=outcome==='blocked'?'傷害被抵擋':outcome==='dodged'?'對手閃避':`造成 ${d.damage??0} 傷害`;
            const target=d.target||'戰士';
            return `<section class="f32-film" data-film="cigaretteHarm" data-outcome="${outcome}"><div class="f32-world">
            <svg class="f32-art" viewBox="0 0 600 850" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <defs><clipPath id="f32-lung-volume"><path d="${lungs}"/></clipPath></defs>
                ${g('f32-smoking-shot',
                    g('f32-smoker',p('M-30 850V574q30-76 117-91l50-30 4-85h97l-8 86 70 31q89 32 107 120l23 245Z','#64766f')+
                        p('M100 456 142 388h89l-3 66-43 48Z','#c3ab8d')+
                        p('M94 184q36-78 122-25l29 70-2 42 28 25-17 15 17 14-28 13-6 47q-40 52-105-2l-28-91Z','#d3b799')+
                        p('M96 271q-20-104 41-130 85-26 104 64l-51-17-34 43-26 54Z','#393d3c')+
                        p('M201 264l20 3m21 47 19 4m-72-17q-27-19-26 12 0 22 21 24','none','',4)+
                        p('M-10 850 56 567l79-73 50 39 45-53 80 54 69 316Z','#687b70')+p('M133 501 99 593l83-45 65 40-20-93','none','',6,'#364b44'))+
                    g('f32-smoking-hand',p('M310 550Q350 650 415 650L330 458 304 347','none','',43,'#343e3a')+
                        p('M310 550Q350 650 415 650L330 458 304 347','none','',30,'#cdb093')+
                        p('M287 349l-18-27q-5-15 9-17l51 8 31 29-4 36-38 4Z','#d3b799')+
                        p('M260 313h96v17h-96Z','#f2ead4','',3)+p('M260 313h23v17h-23Z','#b2946d','',2)+p('M350 313h8v17h-8Z','#b57858','f32-ember',2,'#d59765')+
                        p('M282 332h47m-34 10h35','none','',3,'#8c795f'))+
                    g('f32-resting-hand',p('M310 550Q358 665 405 683L442 646','none','',43,'#343e3a')+
                        p('M310 550Q358 665 405 683L442 646','none','',30,'#cdb093')+
                        p('M427 646l7-25 33-2 19 21-15 27-27-1Z','#d3b799')+
                        p('M443 622h89v17h-89Z','#f2ead4','',3)+p('M443 622h23v17h-23Z','#b2946d','',2)+p('M525 622h8v17h-8Z','#b57858','',2,'#d59765'))+
                    p('M242 302q-13 8 0 17','none','f32-inhale-cheek',4,'#9e856b'))}
                ${g('f32-opponent-shot',actor(target,487,479,.9,'f32-opponent')+
                    g('f32-shield',p('M402 298h150v167l-75 58-75-58Z','#acbdb0')+p('M477 322v157','none','',7))) }
                ${p(outcome==='blocked'?'M261 319Q315 310 357 373T400 421':'M261 319Q325 310 375 373T483 436','none','f32-exhale',32,'#a4ad99')}
                ${p(outcome==='blocked'?'M264 327Q330 350 366 397T385 441':'M264 327Q333 350 393 407T485 442','none','f32-exhale-ribbon',13,'#c1c7ae')}
                ${g('f32-chest-shot',
                    p('M135 720 151 320q4-45 67-60l36-25v-52q-45-22-42-83 3-62 88-64 82 2 88 64 3 61-42 83v52l36 25q63 15 67 60l16 400Z','#425b5d','',4,'#8caaa0')+
                    p('M267 99q38-28 63 2m-52 54q25 13 45 0','none','',4,'#8caaa0')+
                    p(lungs,'#bca799','f32-lungs',5,'#d5c4ae')+
                    p(branches,'none','f32-bronchi',12,'#d1c7af')+
                    p('M291 221v99m18-99v99','none','',3,'#788b80')+
                    g('f32-breath-route',p('M300 155v155m0 0-57 66-31 86m88-152 57 66 31 86','none','',16,'#9aa88f'))+
                    `<g clip-path="url(#f32-lung-volume)"><g class="f32-lung-smoke">${p('M125 290H475V640H125Z','#66796b','',0)}${Array.from({length:7},(_,i)=>p(`M${130+i*50} 605q-35-100 2-160t-2-140`,'none','',18,'#8b9b83')).join('')}</g>${g('f32-lung-clouds',Array.from({length:8},(_,i)=>`<circle style="--i:${i}" cx="${195+i%4*67}" cy="${412+Math.floor(i/4)*100}" r="${22+i%3*9}" fill="#718675" opacity=".7"/>`).join(''))}</g>`+
                    g('f32-xray-barrier',p('M125 288H475V640H125Z','none','',7,'#b9cdb3')+p('M150 302 450 626m0-324L150 626','none','',4,'#b9cdb3'))+
                    p('M482 485v64m-13-18 13 18 13-18','none','f32-damage-tick',6,'#d4ac83'))}
            </svg>
            <div class="f32-title">不益<br>身體健康<small>菸</small></div>
            <div class="f32-target-label">${esc(target)}<span>敵方前鋒</span></div>
            <div class="f32-lung-label"><b>${hit?'煙霧進入肺部':outcome==='blocked'?'煙霧遭到阻隔':'煙霧飄散 · 未吸入'}</b><small>肺部示意</small></div>
            <div class="f32-result" data-result="cigaretteHarm"><strong>${esc(damage)}</strong><span>最大生命 ${esc(d.enemyMaxHp??300)} × ${esc(d.percent??20)}%</span><b>本次基礎 ${esc(d.baseDamage??60)}</b></div>
            </div></section>`;
        }
    };
    root.SignatureMotionV32={kinds:['cigaretteHarm'],descriptions:{cigaretteHarm:description}};
})(window);
