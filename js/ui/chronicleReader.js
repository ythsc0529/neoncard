(function (root) {
    const esc = text => String(text ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const lineType = line => line.speaker==='旁白'?'narration':/系統|廣播/.test(line.speaker)?'system':'speech';
    const wideScenes = new Set(['wasteland','valley','tower','resolve','radio','silence','trainstop','hunter','vampire','wolf','clash','trainhit','purge','awake','throne','target','countdown']);
    ['c4-tavern','c4-wang-rush','c4-dome-strike','c4-counter-seven','c4-dimensional-entry','c4-dimension-loss','c4-black-hole','c4-death-light','c4-red-shadow','c4-self-strike','c4-three-collision','c4-fracture','c4-revival-die','c4-exam','c4-peter-pro'].forEach(scene=>wideScenes.add(scene));
    ['c5-whiteout','c5-dump','c5-burden-back','c5-pro-orbit','c5-exam-rain','c5-k-dive','c5-l-transform','c5-ur-entrance','c5-quarter-hit','c5-army','c5-golden-road','c5-shark-bite',
        'c6-meteor','c6-tower-impact','c6-ruler','c6-burden-fall','c6-three-swallowed','c6-eye-emerges','c6-iru-entrance','c6-shark-shoulder','c6-blood-sacrifice','c6-steam-arrival','c6-train-charge','c6-causal-ray','c6-mutual-destruction','c6-red-return',
        'c7-red-advance','c7-pressure-all','c7-death-ray','c7-emp','c7-shield-strip','c7-sniper','c7-bullet','c7-eye-shatter','c7-waiting-domain','c7-waiting-numbers','c7-waiting-descent','c7-three-rifts','c7-three-mysteries','c7-card-grin'].forEach(scene=>wideScenes.add(scene));
    function mount() {
        const preview = location.pathname.startsWith('/preview/');
        const params = new URLSearchParams(location.search);
        const route=Chronicle.route;
        const chapterId = preview ? (params.get('chapter') || 'main_1') : localStorage.getItem('story_current_chapter');
        const nodeIndex = preview ? Number(params.get('node') || 0) : Number(localStorage.getItem('story_current_node'));
        const chapter = STORY_CHAPTERS.find(c=>c.id===chapterId);
        const node = chapter?.nodes[nodeIndex];
        const plan = Chronicle.getPlan(chapterId,nodeIndex);
        if (!plan || !node || node.type!=='dialogue') return false;
        const progress = getStoryProgress();
        if (!progress.unlockedNodes[`${chapterId}_${nodeIndex}`] && !progress.completedNodes[`${chapterId}_${nodeIndex}`]) {
            location.replace(route('story_menu.html',chapterId,nodeIndex)); return true;
        }
        document.body.classList.add('comic-reader');
        document.title = `${chapter.title} — 編年史`;
        const storage = preview ? sessionStorage : localStorage;
        const key = `${preview?'preview:':''}neonCardComicReaderV1:${chapterId}:${nodeIndex}`;
        const signature = JSON.stringify([plan,node.conversations]);
        let saved;
        try { saved=JSON.parse(storage.getItem(key)); } catch { saved=null; }
        if (saved?.signature!==signature) saved=null;
        let {state,actions} = Chronicle.restore(plan,saved?.actions);
        // Preserve old click-reader choices; migrate its last panel into a scroll bookmark.
        let anchor = Number.isInteger(saved?.anchor) ? saved.anchor : null;
        if (saved && saved.edition!==2 && actions.length>1) anchor=state.entries.filter(e=>e.type==='frame').at(-1)?.lines[0] ?? null;
        let finishing=false, leaving=false, rendered=0, scrollFrame=0, persistTimer=0;
        const shell=document.createElement('div'); shell.className='comic-shell';
        shell.style.setProperty('--chapter-accent',Chronicle.chapters[chapterId].color);
        shell.innerHTML=`<header class="comic-toolbar"><a href="${route('story_menu.html',chapterId,nodeIndex)}">返回編年史</a><span>第 ${chapter.chapter_number} 話 · 滑動閱讀</span><button type="button" class="story-map-button" data-story-map data-chapter="${esc(chapterId)}" data-node="${nodeIndex}">地圖 ↗</button><button type="button" id="comicRestart">本段重讀</button></header>
            <div class="comic-meter" role="progressbar" aria-label="目前閱讀位置" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
            <main class="comic-book" id="comicBook"><div class="comic-masthead"><span>NEONCARD CHRONICLES</span><span>主傳 / ${String(chapter.chapter_number).padStart(2,'0')}</span></div>
            <div class="comic-title"><div class="comic-issue" aria-hidden="true">${String(chapter.chapter_number).padStart(2,'0')}</div><div><small>${esc(Chronicle.chapters[chapterId].place)}</small><h1>${esc(chapter.title)}</h1><p>向下閱讀，在交錯的視角間跟隨故事。</p></div></div>
            <div id="comicStream"></div><section id="comicChoices" aria-label="選擇閱讀視角"></section>
            <div id="comicPassageEnd" class="comic-passage-end" hidden><span>TO BE CONTINUED</span><button type="button" id="comicContinue"></button></div>
            <section id="comicEnding" class="comic-ending" hidden></section></main>`;
        document.body.appendChild(shell);
        const stream=shell.querySelector('#comicStream'), choices=shell.querySelector('#comicChoices');
        const passageEnd=shell.querySelector('#comicPassageEnd'), continueButton=shell.querySelector('#comicContinue');
        const ending=shell.querySelector('#comicEnding'), book=shell.querySelector('#comicBook');
        function persist() {
            clearTimeout(persistTimer);
            try { storage.setItem(key,JSON.stringify({signature,actions,anchor,edition:2})); } catch { /* Storage limits must not interrupt reading. */ }
        }
        function letter(index) {
            const line=node.conversations[index], type=lineType(line);
            return `<div class="comic-letter ${type}${line.effect?' impact-line':''}" data-line="${index}"><b>${esc(line.speaker)}</b><p>${esc(line.text)}</p></div>`;
        }
        function drawEntry(entry) {
            if (entry.type==='heading') {
                const heading=document.createElement('h2');heading.className='comic-view-heading';heading.tabIndex=-1;
                heading.innerHTML=`<small>ANOTHER VIEW</small><span>${esc(entry.title)}</span>`;
                stream.appendChild(heading); return heading;
            }
            const strip=document.createElement('article');
            strip.className=`comic-sequence shot-${entry.scene}`;
            const lines=[...entry.lines];
            let markup='';
            // Location/time slugs are printed outside the picture, like manga scene captions.
            if (lineType(node.conversations[lines[0]])==='system' && node.conversations[lines[0]].text.includes('地點：')) markup+=`<div class="comic-location-slug">${letter(lines.shift())}</div>`;
            const first=lines.shift();
            const hasSupport=lines.length>0;
            strip.classList.add(`supports-${lines.length}`);
            const pair=hasSupport && lines.length===1 &&
                lineType(node.conversations[first])==='speech' &&
                node.conversations[first].text.length<80 && node.conversations[lines[0]].text.length<95 &&
                ['einstein','physicists','doctor','confrontation','debris','rescue','scheme'].includes(entry.scene);
            if (pair) strip.classList.add('dialogue-strip');
            if (first!==undefined) {
                const type=lineType(node.conversations[first]);
                strip.classList.add(wideScenes.has(entry.scene)||!hasSupport?'wide-shot':'split-shot');
                const portrait=pair?ChronicleArt.portrait(node.conversations[first].speaker,'center'):null;
                markup+=`<div class="comic-cell comic-scene-panel ${type}-scene${portrait?' portrait-scene':''}"><div class="comic-scenery">${portrait||ChronicleArt.render(entry.scene)}</div><span class="comic-caption">${esc(entry.caption)}</span>${letter(first)}</div>`;
            }
            const portraitPose=entry.scene==='c7-card-grin'?'raise':entry.scene==='c7-black-eyes'||entry.scene.startsWith('c7-waiting-')||entry.scene==='c7-three-rifts'?'abyss':'';
            lines.forEach((index,i)=>{
                const line=node.conversations[index], type=lineType(line);
                const side=i%2?'left':'right';
                const portrait=type==='speech'?ChronicleArt.portrait(line.speaker,side,portraitPose):null;
                const mate=i%2?lines[i-1]:lines[i+1];
                const paired=mate!==undefined && line.text.length<58 && node.conversations[mate].text.length<58;
                markup+=`<div class="comic-cell comic-support ${type}-cell ${portrait?'with-portrait':'without-portrait'} ${line.text.length<58?'short-copy':'long-copy'} ${paired?'support-pair':''} ${i===lines.length-1&&lines.length%2?'last-single':''} actor-${side}">${portrait||''}${letter(index)}</div>`;
            });
            strip.innerHTML=markup;stream.appendChild(strip);return strip;
        }
        function trackPosition() {
            scrollFrame=0;
            if(leaving||document.getElementById('chronicleMap')?.open) return;
            const top=shell.querySelector('.comic-toolbar').getBoundingClientRect().height;
            const rect=book.getBoundingClientRect();
            const range=Math.max(1,rect.height-root.innerHeight+top);
            const pct=Math.round(Math.max(0,Math.min(1,(top-rect.top)/range))*100);
            shell.querySelector('.comic-meter').setAttribute('aria-valuenow',pct);
            shell.querySelector('.comic-meter i').style.width=pct+'%';
            let current=null;
            for (const el of stream.querySelectorAll('[data-line]')) {
                if (el.getBoundingClientRect().top<=top+root.innerHeight*.3) current=Number(el.dataset.line);
            }
            if (current!==null && current!==anchor) {
                anchor=current;clearTimeout(persistTimer);persistTimer=setTimeout(persist,180);
            }
        }
        function update() {
            let firstNew=null;
            while(rendered<state.entries.length) { const el=drawEntry(state.entries[rendered++]); firstNew ||= el; }
            const next=Chronicle.pending(plan,state);
            choices.replaceChildren();passageEnd.hidden=next.type!=='end';
            if (next.type==='choice') {
                choices.innerHTML=`<div class="comic-choice-title"><small>同一時刻 / 不同視角</small><h2>${next.seen.length?'另一邊，故事仍在發生':'鏡頭先跟隨誰？'}</h2><p>${next.seen.length?'接續尚未讀到的視角。':'選擇先閱讀的視角，之後會回到同一條主線。'}</p></div><div class="comic-view-options">${next.group.views.map(v=>`<button type="button" class="comic-view-option" data-view="${esc(v.id)}" ${next.seen.includes(v.id)?'disabled':''}>${ChronicleArt.render(v.scene)}<span><strong>${esc(v.title)}</strong><small>${next.seen.includes(v.id)?'已展開':esc(v.hint)}</small></span></button>`).join('')}</div>`;
                for (const button of choices.querySelectorAll('[data-view]')) button.addEventListener('click',()=>{
                    const action={type:'choose',id:button.dataset.view};
                    if (!Chronicle.act(plan,state,action)) return;
                    actions.push(action);Chronicle.flow(plan,state,actions);persist();
                    const start=update();
                    // Move to the beginning of the chosen view, never past its unread panels.
                    requestAnimationFrame(()=>{ start?.scrollIntoView({behavior:'smooth',block:'start'});start?.focus({preventScroll:true}); });
                });
            } else continueButton.textContent=nodeIndex===chapter.nodes.length-1?'完成本章':chapter.nodes[nodeIndex+1]?.type==='battle'?'進入戰鬥':'閱讀下一幕';
            trackPosition(); return firstNew;
        }
        function finish() {
            if (leaving || finishing || Chronicle.pending(plan,state).type!=='end') return;
            finishing=true;continueButton.disabled=true;persist();
            unlockNextNode(chapterId,nodeIndex);
            const nextIndex=nodeIndex+1;
            if (nextIndex<chapter.nodes.length) {
                if (!preview) {localStorage.setItem('story_current_chapter',chapterId);localStorage.setItem('story_current_node',nextIndex);}
                const page=chapter.nodes[nextIndex].type==='battle'?'game.html':'story_runner.html';
                if (page==='game.html') {
                    if (preview) {
                        ending.hidden=false;ending.innerHTML=`<small>下一幕 · 戰鬥</small><h2>${esc(chapter.nodes[nextIndex].title)}</h2><p>漫畫試讀已到達戰鬥入口。正式遊戲會在此接上原有戰鬥。</p><a href="${route('story_runner.html',chapterId,nextIndex+1)}">試讀戰後劇情</a><a href="${route('story_menu.html',chapterId,0)}">返回試讀目錄</a>`;
                        passageEnd.hidden=true;ending.scrollIntoView({block:'start'});return;
                    }
                    Chronicle.prepareBattle(localStorage);
                }
                location.href=route(page,chapterId,nextIndex);return;
            }
            ending.hidden=false;passageEnd.hidden=true;
            const hasNextChapter=STORY_CHAPTERS.findIndex(c=>c.id===chapterId)<STORY_CHAPTERS.length-1;
            ending.innerHTML=`<small>本章完</small><h2>第 ${chapter.chapter_number} 章 · 讀畢</h2><p>${hasNextChapter?'故事仍在繼續，下一章已解鎖。':'目前主傳已讀完，故事仍待續。'}</p><a href="${route('story_menu.html',chapterId,0)}">返回編年史</a>`;
            ending.scrollIntoView({block:'start'});
        }
        async function returnToIndex(href) {
            if(leaving) return;
            trackPosition();persist();leaving=true;shell.inert=true;
            shell.setAttribute('aria-busy','true');
            let scene;
            try {
                if(shell.animate) {
                    scene=document.createElement('div');scene.className='comic-return-scene';
                    scene.inert=true;scene.setAttribute('aria-hidden','true');
                    scene.innerHTML=ChronicleArt.render(Chronicle.chapters[chapterId].cover||'wasteland').replace('viewBox="','preserveAspectRatio="xMidYMid slice" viewBox="');
                    document.body.append(scene);
                    shell.style.transformOrigin=`50% ${root.scrollY+root.innerHeight/2}px`;
                    const motions=[
                        shell.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'perspective(1800px) scale(.88) rotateY(-4deg)'}],{duration:520,easing:'ease-in',fill:'forwards'}),
                        scene.animate([{opacity:0,transform:'scale(1.12)'},{opacity:1,transform:'scale(1)'}],{duration:520,easing:'ease-in-out',fill:'forwards'})
                    ];
                    let timeout;
                    try {await Promise.race([Promise.all(motions.map(a=>a.finished)),new Promise(resolve=>timeout=setTimeout(resolve,800))]);}
                    finally {clearTimeout(timeout);scene.style.opacity='1';scene.style.transform='scale(1)';shell.style.opacity='0';motions.forEach(a=>a.cancel());}
                }
            } catch { /* Navigation must still work if a browser cannot animate. */ }
            try {sessionStorage.setItem(`${preview?'preview:':''}neonCardComicReturn`,JSON.stringify({chapter:chapterId,at:Date.now()}));} catch {}
            const target=new URL(href,location.href);
            location.href=target.href;
        }
        // Delegate so the toolbar, chapter ending and preview battle ending all return the same way.
        shell.addEventListener('click',event=>{
            const link=event.target.closest('a[href]');
            if(!link||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target==='_blank') return;
            const target=new URL(link.href,location.href);
            if(target.origin!==location.origin||!target.pathname.endsWith('/story_menu.html')) return;
            event.preventDefault();void returnToIndex(link.href);
        });
        root.addEventListener('pageshow',event=>{
            // Restore a reader returned from the browser's back/forward cache.
            if(!event.persisted) return;
            leaving=false;shell.inert=false;shell.removeAttribute('aria-busy');shell.style.opacity='';shell.style.transformOrigin='';
            document.querySelectorAll('.comic-return-scene').forEach(el=>el.remove());
        });
        continueButton.addEventListener('click',finish);
        shell.querySelector('#comicRestart').addEventListener('click',()=>{
            if (!root.confirm('重新閱讀本段？本章通關進度會保留。')) return;
            state=Chronicle.createState();actions=[];anchor=null;rendered=0;finishing=false;
            stream.replaceChildren();ending.hidden=true;continueButton.disabled=false;
            Chronicle.flow(plan,state,actions);persist();update();book.scrollIntoView({block:'start'});
        });
        root.addEventListener('scroll',()=>{ if (!scrollFrame) scrollFrame=requestAnimationFrame(trackPosition); },{passive:true});
        root.addEventListener('pagehide',persist);
        root.addEventListener('resize',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(trackPosition);});
        // Space, Page Down, arrows and touch retain the browser's normal scrolling behavior.
        Chronicle.flow(plan,state,actions);
        const resume=anchor;
        update();persist();
        if (resume!==null) requestAnimationFrame(()=>stream.querySelector(`[data-line="${resume}"]`)?.scrollIntoView({block:'start'}));
        // Finish the menu's push into the artwork without replaying on reload or return.
        try {
            const arrivalKey=`${preview?'preview:':''}neonCardComicArrival`;
            const arrival=JSON.parse(sessionStorage.getItem(arrivalKey));
            sessionStorage.removeItem(arrivalKey);
            if(arrival?.chapter===chapterId&&arrival.node===nodeIndex&&Date.now()-arrival.at<10000&&book.animate) {
                book.animate([{opacity:.3,transform:'scale(1.045)'},{opacity:1,transform:'scale(1)'}],{duration:360,easing:'ease-out'});
            }
        } catch { /* Reading does not depend on transition storage or animation support. */ }
        return true;
    }
    root.ChronicleReader={mount};
})(window);
