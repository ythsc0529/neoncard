/* A chapter is one spread; progress remains owned by the story system. */
(function (root) {
    const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    function chapterState(chapter, progress) {
        const nodes=chapter.nodes.map((node,index)=>({index,node,completed:!!progress.completedNodes?.[`${chapter.id}_${index}`],available:!!(progress.unlockedNodes?.[`${chapter.id}_${index}`]||progress.completedNodes?.[`${chapter.id}_${index}`])}));
        const completed=nodes.filter(n=>n.completed).length;
        const next=nodes.find(n=>n.available&&!n.completed)||nodes.find(n=>n.available);
        return {nodes,completed,total:nodes.length,complete:completed===nodes.length,locked:!next,nextIndex:next?.index??-1,started:completed>0};
    }
    function continueTarget(chapters, progress) {
        const available=chapters.map(chapter=>({chapter,state:chapterState(chapter,progress)})).filter(item=>!item.state.locked);
        return available.find(item=>!item.state.complete&&item.state.started)||available.find(item=>!item.state.complete)||available[0]||null;
    }
    function restoreDesk(saved, chapters, progress) {
        const fallback=continueTarget(chapters.filter(ch=>ch.type==='main'),progress)?.chapter.id;
        const positions={main:fallback,side:null};
        for(const type of ['main','side']) if(chapters.some(ch=>ch.type===type&&ch.id===saved?.positions?.[type])) positions[type]=saved.positions[type];
        return {tab:saved?.tab==='side'?'side':'main',positions};
    }
    function returnChapter(transition,chapters,now=Date.now()) {
        const age=now-transition?.at;
        return Number.isFinite(age)&&age>=0&&age<10000?chapters.find(ch=>ch.id===transition?.chapter)||null:null;
    }
    function mount() {
        const preview=location.pathname.startsWith('/preview/'), storage=preview?sessionStorage:localStorage;
        const deskKey=`${preview?'preview:':''}neonCardComicDeskV1`;
        const arrivalKey=`${preview?'preview:':''}neonCardComicArrival`;
        const list=document.getElementById('chapterList'), stage=document.getElementById('bookStage');
        const previous=document.getElementById('previousChapter'), next=document.getElementById('nextChapter');
        const resume=document.getElementById('resumeBook');
        let saved;try {saved=JSON.parse(sessionStorage.getItem(deskKey));} catch {}
        let {tab,positions}=restoreDesk(saved,STORY_CHAPTERS,getStoryProgress());
        let returning;
        try {
            const returnKey=`${preview?'preview:':''}neonCardComicReturn`;
            returning=JSON.parse(sessionStorage.getItem(returnKey));sessionStorage.removeItem(returnKey);
        } catch {}
        const returnTarget=returnChapter(returning,STORY_CHAPTERS);
        if(returnTarget) {tab=returnTarget.type;positions[tab]=returnTarget.id;}
        let busy=false;
        const chapters=()=>STORY_CHAPTERS.filter(ch=>ch.type===tab);
        const current=()=>chapters().find(ch=>ch.id===positions[tab])||chapters()[0];
        const illustration=scene=>ChronicleArt.render(scene).replace('viewBox="','preserveAspectRatio="xMidYMid slice" viewBox="');
        const number=chapter=>String(chapter.chapter_number).padStart(2,'0');
        function remember() {try {sessionStorage.setItem(deskKey,JSON.stringify({tab,positions}));} catch {}}
        function bookmarked(chapter,index) {
            try {
                const bookmark=JSON.parse(storage.getItem(`${preview?'preview:':''}neonCardComicReaderV1:${chapter.id}:${index}`));
                return !!(Chronicle.getPlan(chapter.id,index)&&bookmark?.actions?.length&&bookmark.signature===JSON.stringify([Chronicle.getPlan(chapter.id,index),chapter.nodes[index].conversations]));
            } catch {return false;}
        }
        function readLabel(chapter,state) {return state.locked?'尚未解鎖':state.complete?'重讀本話':state.started||bookmarked(chapter,state.nextIndex)?'繼續閱讀':'開始閱讀';}
        function spread(chapter) {
            if(!chapter) return `<article class="book-spread book-empty" style="--issue-accent:#efb82d"><div class="book-leaf book-picture"><span class="book-running">NEONCARD / SIDE STORIES</span><div class="empty-cover"><span>別冊</span><b>未完的世界，<br>還有別的故事。</b><i>EXTRA EDITION</i></div><span class="book-folio">別冊 · 待開刊</span></div><div class="book-leaf book-copy"><span class="archive-kicker">SIDE STORIES / 外傳</span><h3>這一本，<br>留給下一次相遇。</h3><p class="issue-description">外傳尚未開刊。先把書籤留在這裡，新的故事正在醞釀。</p><button type="button" class="issue-read" data-tab="main">換回主傳 <span aria-hidden="true">↗</span></button><span class="book-folio">COMING SOON</span></div></article>`;
            const state=chapterState(chapter,getStoryProgress()),edition=Chronicle.chapters[chapter.id];
            let dialogueIndex=0;
            const nodes=state.nodes.map(({index,node,completed,available})=>{
                if(node.type==='dialogue') dialogueIndex++;
                const label=node.title||(node.type==='dialogue'?`劇情 ${dialogueIndex}`:`戰鬥 ${index+1}`);
                return `<button type="button" class="issue-node ${node.type==='battle'?'is-battle':''}" data-chapter="${esc(chapter.id)}" data-node="${index}" ${available?'':'disabled'}><span class="issue-node-number">${String(index+1).padStart(2,'0')}</span><span><small>${node.type==='battle'?'戰鬥':'閱讀'}</small>${esc(label)}</span><span class="issue-node-status">${completed?'已完成':available?'可進入':'未解鎖'}</span></button>`;
            }).join('');
            const status=state.locked?'待解鎖':state.complete?'讀畢':state.started||bookmarked(chapter,state.nextIndex)?'閱讀中':'待翻閱';
            return `<article class="book-spread ${state.locked?'is-locked':''}" style="--issue-accent:${edition?.color||'#ee533c'}" aria-labelledby="title-${esc(chapter.id)}">
                <div class="book-leaf book-picture"><div class="book-running"><span>NEONCARD CHRONICLES</span><span>${tab==='main'?'MAIN STORY':'SIDE STORY'}</span></div>
                    <div class="book-cover-heading"><span class="issue-number">${number(chapter)}</span><div><span class="archive-kicker">第 ${chapter.chapter_number} 話</span><p>${esc(edition?.place||'編年史')}</p></div></div>
                    <div class="issue-art">${illustration(edition?.cover||'wasteland')}<span class="issue-stamp">${status}${state.complete?' ✓':''}</span></div>
                    <div class="book-cover-caption"><span>翻過日常，理性退場。</span><b>${number(chapter)} / CHRONICLES</b></div><span class="book-folio">${String((chapters().indexOf(chapter)+1)*2-1).padStart(2,'0')}</span>
                </div>
                <div class="book-leaf book-copy"><span class="archive-kicker">${tab==='main'?'主傳':'外傳'} / CHAPTER ${number(chapter)}</span><h3 id="title-${esc(chapter.id)}">${esc(chapter.title)}</h3><p class="issue-description">${esc(chapter.description||edition?.place||'')}</p>
                    <div class="issue-meta"><span>${chapter.nodes.filter(n=>n.type==='dialogue').length} 段劇情 / ${chapter.nodes.filter(n=>n.type==='battle').length} 場戰鬥</span><span>${state.locked?'完成前一話後解鎖':`${state.completed} / ${state.total} 幕完成`}</span></div>
                    <div class="issue-progress" aria-hidden="true">${state.nodes.map(n=>`<i class="${n.completed?'is-done':''}"></i>`).join('')}</div>
                    <button type="button" class="issue-read" data-chapter="${esc(chapter.id)}" ${state.complete?'data-replay="true"':`data-node="${state.nextIndex}"`} ${state.locked?'disabled':''}><span>${readLabel(chapter,state)}</span><span aria-hidden="true">${state.locked?'—':'↗'}</span></button>
                    <details class="issue-scenes"><summary>分鏡目錄 <span aria-hidden="true">＋</span></summary><div class="issue-scene-list">${nodes}</div></details><span class="book-folio">${String((chapters().indexOf(chapter)+1)*2).padStart(2,'0')}</span>
                </div></article>`;
        }
        function syncControls() {
            const items=chapters(),chapter=current(),index=items.indexOf(chapter);
            const mapButton=document.querySelector('[data-story-map]');
            if(mapButton) {
                const target=chapter&&!chapterState(chapter,getStoryProgress()).locked?{chapter,state:chapterState(chapter,getStoryProgress())}:continueTarget(STORY_CHAPTERS,getStoryProgress());
                mapButton.dataset.chapter=target?.chapter.id||'main_1';
                mapButton.dataset.node=String(Math.max(0,target?.state.nextIndex??0));
                mapButton.disabled=busy;
            }
            previous.disabled=busy||index<=0;next.disabled=busy||index<0||index>=items.length-1;
            resume.disabled=busy||!continueTarget(STORY_CHAPTERS,getStoryProgress());
            document.querySelectorAll('.archive-tab').forEach(button=>{const active=button.dataset.tab===tab;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));button.disabled=busy;});
            stage.setAttribute('aria-busy',String(busy));list.inert=busy;
            document.getElementById('bookPageStatus').textContent=items.length?`第 ${chapter.chapter_number} 話 / 共 ${items.length} 話`:'外傳別冊 · 尚未開刊';
        }
        function render() {
            const items=chapters(),chapter=current();if(chapter) positions[tab]=chapter.id;
            document.getElementById('archiveIssueCount').textContent=`主傳收錄 ${STORY_CHAPTERS.filter(ch=>ch.type==='main').length} 話`;
            document.getElementById('contentsTitle').textContent=tab==='main'?'主傳漫畫':'外傳別冊';
            document.getElementById('archiveReadingStatus').textContent=items.length?`${items.length} 話收錄 / ${items.filter(ch=>chapterState(ch,getStoryProgress()).complete).length} 話讀畢`:'新的故事，正在醞釀';
            list.innerHTML=spread(chapter);syncControls();remember();
        }
        async function animate(element,frames,duration,easing='cubic-bezier(.45,0,.2,1)',retain=false) {
            if(!element.animate) return;
            const animation=element.animate(frames,{duration,easing,fill:'forwards'});
            let timer;
            try {await Promise.race([animation.finished,new Promise(resolve=>timer=setTimeout(resolve,duration+250))]);}
            catch { /* Cancellation must still release navigation. */ }
            finally {
                clearTimeout(timer);
                // Keep the last pose between successive moves; cancelling alone snaps back.
                if(retain) for(const [property,value] of Object.entries(frames.at(-1))) {
                    if(!['offset','easing','composite'].includes(property)) element.style[property]=value;
                }
                animation.cancel();
            }
        }
        function decorative(className,markup) {
            const layer=document.createElement('div');layer.className=className;layer.innerHTML=markup;
            layer.inert=true;layer.setAttribute('aria-hidden','true');
            layer.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
            layer.querySelectorAll('[aria-labelledby]').forEach(el=>el.removeAttribute('aria-labelledby'));
            return layer;
        }
        async function turnTo(chapter) {
            if(busy||!chapter||chapter.id===current()?.id) return;
            const direction=chapters().indexOf(chapter)>chapters().indexOf(current())?1:-1;
            busy=true;syncControls();
            const oldMarkup=list.innerHTML;positions[tab]=chapter.id;render();
            const old=decorative('turn-underlay',oldMarkup),leaf=decorative(`turn-leaf ${direction>0?'turn-forward':'turn-back'}`,'<div class="turn-sheet"></div><div class="turn-tip"></div>');
            const shadow=decorative('turn-cast-shadow','');
            const newMarkup=list.innerHTML;
            const faceMarkup=(markup,side)=>{
                const temp=document.createElement('div');temp.innerHTML=markup;
                const page=temp.querySelector(`.book-${side}`),book=temp.querySelector('.book-spread');
                page.style.cssText=book.style.cssText;
                if(book.classList.contains('is-locked')) page.classList.add('is-locked');
                return page.outerHTML;
            };
            const width=list.getBoundingClientRect().width/2;
            const front=faceMarkup(oldMarkup,direction>0?'copy':'picture'),back=faceMarkup(newMarkup,direction>0?'picture':'copy');
            for(const [part,frontOffset,backOffset] of direction>0?[['sheet',0,.28],['tip',.72,0]]:[['sheet',.28,0],['tip',0,.72]]) {
                const panel=leaf.querySelector(`.turn-${part}`);
                for(const [side,markup,offset] of [['front',front,frontOffset],['reverse',back,backOffset]]) {
                    const face=decorative(`turn-face turn-${side}`,'');
                    const content=decorative('turn-content',markup);content.style.width=width+'px';content.style.marginLeft=-width*offset+'px';
                    face.append(content);panel.append(face);
                }
            }
            old.style.clipPath=direction>0?'inset(0 50% 0 0)':'inset(0 0 0 50%)';
            stage.append(old,shadow,leaf);stage.classList.add('is-turning');
            const midpoint=setTimeout(()=>old.remove(),600),sign=direction>0?-1:1;
            try {await Promise.all([
                animate(leaf,[{transform:'rotateY(0deg) translateZ(0)'},{transform:`rotateY(${sign*8}deg) translateZ(3px)`,offset:.14},{transform:`rotateY(${sign*90}deg) translateZ(14px)`,offset:.5},{transform:`rotateY(${sign*174}deg) translateZ(2px)`,offset:.88},{transform:`rotateY(${sign*180}deg) translateZ(0)`}],1200,'ease-in-out'),
                animate(leaf.querySelector('.turn-tip'),[{transform:'rotateY(0deg)'},{transform:`rotateY(${sign*28}deg)`,offset:.28},{transform:`rotateY(${sign*10}deg)`,offset:.5},{transform:`rotateY(${-sign*15}deg)`,offset:.78},{transform:'rotateY(0deg)'}],1200,'ease-in-out'),
                animate(shadow,[{opacity:0},{opacity:.48,offset:.45},{opacity:.2,offset:.78},{opacity:0}],1200,'ease-in-out')
            ]);}
            finally {clearTimeout(midpoint);old.remove();leaf.remove();shadow.remove();stage.classList.remove('is-turning');busy=false;syncControls();}
        }
        function cover(type) {
            return `<span class="shelf-edition">NEONCARD COMICS</span><b>${type==='main'?'編年史':'外傳<br>別冊'}</b><div class="shelf-cover-art">${illustration(type==='main'?'physicists':'wasteland')}</div><span>${type==='main'?'主傳 / MAIN STORY':'外傳 / SIDE STORIES'}</span>`;
        }
        function travellingBook(type,rect,markup) {
            const source=document.createElement('div');source.innerHTML=markup;
            const book=source.querySelector('.book-spread');
            const picture=source.querySelector('.book-picture'),copy=source.querySelector('.book-copy');
            picture.style.cssText=copy.style.cssText=book.style.cssText;
            if(book.classList.contains('is-locked')) picture.classList.add('is-locked');
            const model=decorative(`library-book ${type}`,`<div class="library-page-base">${copy.outerHTML}</div><div class="library-wing"><div class="library-page-front">${picture.outerHTML}</div><div class="library-page-back"><div class="library-cover">${cover(type)}</div></div></div>`);
            Object.assign(model.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
            return model;
        }
        async function changeBook(type) {
            if(busy||type===tab||!['main','side'].includes(type)) return;
            busy=true;syncControls();
            const overlay=decorative('library-stage',`<div class="library-backdrop"></div><div class="library-scenery"><div class="library-caption">把書籤留好，換一本故事。</div><div class="library-shelf"><span>NEONCARD LIBRARY</span><div class="library-spines"><i class="library-slot" data-volume="main">編年史</i><i>未完待續</i><i>NEONCARD</i><i class="library-slot" data-volume="side">外傳別冊</i></div></div><div class="library-floor">${type==='main'?'取出主傳漫畫':'取出外傳別冊'}</div></div>`);
            const sourceRect=list.getBoundingClientRect(),old=travellingBook(tab,sourceRect,list.innerHTML);
            const scenery=overlay.querySelector('.library-scenery'),backdrop=overlay.querySelector('.library-backdrop');
            overlay.append(old);document.body.append(overlay);stage.style.visibility='hidden';
            const pose=(rect,x,y,scale,angle=0,tilt=0)=>`translate(${x-rect.left-rect.width*.75}px,${y-rect.top-rect.height*.5}px) scale(${scale}) rotateY(${angle}deg) rotateZ(${tilt}deg)`;
            const lifted=rect=>pose(rect,root.innerWidth*.5,root.innerHeight*.51,Math.min(1,root.innerWidth*.86/rect.width,root.innerHeight*.62/rect.height),0,-3);
            function parked(rect,volume) {
                const slot=overlay.querySelector(`[data-volume="${volume}"]`).getBoundingClientRect();
                return pose(rect,slot.left+slot.width/2,slot.top+slot.height/2,slot.height/rect.height,-68,0);
            }
            try {
                overlay.querySelector(`[data-volume="${tab}"]`).style.opacity='0';
                await Promise.all([
                    animate(backdrop,[{opacity:0},{opacity:1}],650,'ease-in-out',true),
                    animate(scenery,[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],850,'ease-out',true),
                    animate(old,[{transform:'translate(0,0) scale(1)'},{transform:lifted(sourceRect)}],950,'ease-in-out',true),
                    animate(old.querySelector('.library-wing'),[{transform:'rotateY(0deg)'},{transform:'rotateY(12deg)',offset:.18},{transform:'rotateY(180deg)'}],950,'ease-in-out',true)
                ]);
                await animate(old,[{transform:lifted(sourceRect)},{transform:pose(sourceRect,root.innerWidth*.5,root.innerHeight*.4,.4,-35,-7),offset:.45},{transform:parked(sourceRect,tab)}],950,'ease-in-out',true);
                await Promise.all([
                    animate(old,[{opacity:1},{opacity:0}],180,'linear',true),
                    animate(overlay.querySelector(`[data-volume="${tab}"]`),[{opacity:0},{opacity:1}],180,'linear',true)
                ]);
                old.remove();
                tab=type;render();
                const targetRect=list.getBoundingClientRect(),incoming=travellingBook(type,targetRect,list.innerHTML);
                incoming.querySelector('.library-wing').style.transform='rotateY(180deg)';incoming.style.transform=parked(targetRect,type);overlay.append(incoming);
                overlay.querySelector(`[data-volume="${type}"]`).style.opacity='0';
                await animate(incoming,[{transform:parked(targetRect,type)},{transform:pose(targetRect,root.innerWidth*.5,root.innerHeight*.43,.4,-35,5),offset:.45},{transform:lifted(targetRect)}],1050,'ease-in-out',true);
                await Promise.all([
                    animate(incoming.querySelector('.library-wing'),[{transform:'rotateY(180deg)'},{transform:'rotateY(82deg)',offset:.52},{transform:'rotateY(-3deg)',offset:.9},{transform:'rotateY(0deg)'}],1050,'ease-in-out',true),
                    animate(incoming,[{transform:lifted(targetRect)},{transform:'translate(0,0) scale(1) rotateY(0deg) rotateZ(0deg)'}],1050,'ease-in-out',true),
                    animate(scenery,[{opacity:1},{opacity:1,offset:.5},{opacity:0}],1050,'ease-in-out',true),
                    animate(backdrop,[{opacity:1},{opacity:1,offset:.5},{opacity:0}],1050,'ease-in-out',true)
                ]);
            } finally {stage.style.visibility='';overlay.remove();busy=false;syncControls();document.getElementById(`tab-${tab}`).focus({preventScroll:true});}
        }
        async function enterChapter(chapterId,index,replay=false) {
            if(busy) return;
            const chapter=STORY_CHAPTERS.find(ch=>ch.id===chapterId),node=chapter?.nodes[index];
            if(!node||!chapterState(chapter,getStoryProgress()).nodes[index].available) return;
            busy=true;syncControls();remember();
            const picture=list.querySelector('.issue-art'),artRect=picture?.getBoundingClientRect();
            // The reading button can be below the artwork on phones. Start the
            // camera from a visible picture instead of zooming into offscreen paper.
            const rect=artRect?{left:artRect.left,top:Math.max(20,Math.min(artRect.top,root.innerHeight-artRect.height-20)),width:artRect.width,height:artRect.height}:null;
            let portal;
            try {
                if(rect) {
                    portal=decorative('book-portal',picture.innerHTML);Object.assign(portal.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
                    document.body.append(portal);document.body.classList.add('entering-comic');
                    const scale=Math.max(root.innerWidth/rect.width,root.innerHeight/rect.height)*1.18;
                    await animate(portal,[{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${root.innerWidth/2-rect.left-rect.width/2}px,${root.innerHeight/2-rect.top-rect.height/2}px) scale(${scale})`,opacity:1,offset:.8},{transform:`translate(${root.innerWidth/2-rect.left-rect.width/2}px,${root.innerHeight/2-rect.top-rect.height/2}px) scale(${scale*1.1})`,opacity:0}],850,'cubic-bezier(.6,0,.25,1)');
                }
                // Validate again after the animation, before touching progress or navigation.
                if(!chapterState(chapter,getStoryProgress()).nodes[index].available) return;
                if(replay) chapter.nodes.forEach((_,i)=>storage.removeItem(`${preview?'preview:':''}neonCardComicReaderV1:${chapterId}:${i}`));
                if(!preview) {
                    localStorage.setItem('story_current_chapter',chapterId);localStorage.setItem('story_current_node',index);
                    if(node.type==='battle') Chronicle.prepareBattle(localStorage);
                }
                try {if(node.type==='dialogue') sessionStorage.setItem(arrivalKey,JSON.stringify({chapter:chapterId,node:index,at:Date.now()}));} catch {}
                const target=new URL(Chronicle.route(node.type==='battle'?'game.html':'story_runner.html',chapterId,index),location.href);
                location.href=target.href;
            } finally {portal?.remove();document.body.classList.remove('entering-comic');busy=false;syncControls();}
        }
        document.querySelector('.archive-paper').addEventListener('click',event=>{
            const button=event.target.closest('button');if(!button||button.disabled||busy||button.hasAttribute('data-story-map')) return;
            if(button.dataset.tab) {void changeBook(button.dataset.tab);return;}
            if(button===next||button===previous) {const items=chapters();void turnTo(items[items.indexOf(current())+(button===next?1:-1)]);return;}
            if(button===resume) {
                const target=continueTarget(STORY_CHAPTERS,getStoryProgress());
                if(target) void (async()=>{
                    if(tab!==target.chapter.type) {positions[target.chapter.type]=target.chapter.id;await changeBook(target.chapter.type);}
                    else await turnTo(target.chapter);
                    await enterChapter(target.chapter.id,target.state.complete?0:target.state.nextIndex,target.state.complete);
                })();
                return;
            }
            if(button.dataset.chapter) void enterChapter(button.dataset.chapter,button.dataset.replay?0:Number(button.dataset.node),!!button.dataset.replay);
        });
        document.addEventListener('keydown',event=>{
            if(busy||event.altKey||event.ctrlKey||event.metaKey||event.target.closest('dialog,button,a,input,textarea,select,summary,[contenteditable="true"]')) return;
            if(event.key==='ArrowRight'||event.key==='ArrowLeft') {event.preventDefault();(event.key==='ArrowRight'?next:previous).click();}
        });
        root.addEventListener('pageshow',event=>{if(event.persisted) {busy=false;document.body.classList.remove('entering-comic');syncControls();}});
        render();
        if(returnTarget) {
            stage.scrollIntoView({block:'center',behavior:'instant'});
            void (async()=>{
                busy=true;syncControls();
                const picture=list.querySelector('.issue-art'),rect=picture?.getBoundingClientRect();
                if(!rect) {busy=false;syncControls();return;}
                const portal=decorative('book-portal',picture.innerHTML);
                Object.assign(portal.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
                document.body.append(portal);
                const scale=Math.max(root.innerWidth/rect.width,root.innerHeight/rect.height)*1.18;
                const zoom=`translate(${root.innerWidth/2-rect.left-rect.width/2}px,${root.innerHeight/2-rect.top-rect.height/2}px) scale(${scale})`;
                try {await animate(portal,[{transform:zoom,boxShadow:'0 0 0 100vmax #fffdf7'},{transform:'translate(0,0) scale(1)',boxShadow:'0 0 0 100vmax #fffdf700'}],900,'cubic-bezier(.2,.65,.25,1)');}
                finally {portal.remove();busy=false;syncControls();list.querySelector('.issue-read')?.focus({preventScroll:true});}
            })();
        }
    }
    root.ChronicleMenu={chapterState,continueTarget,restoreDesk,returnChapter,mount};
    if(typeof module!=='undefined'&&module.exports) module.exports={chapterState,continueTarget,restoreDesk,returnChapter};
})(typeof window==='undefined'?globalThis:window);
