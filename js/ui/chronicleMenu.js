/* The comic index presents existing story progress without changing it. */
(function (root) {
    const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    function chapterState(chapter, progress) {
        const nodes=chapter.nodes.map((node,index)=>({
            index, node,
            completed:!!progress.completedNodes?.[`${chapter.id}_${index}`],
            available:!!(progress.unlockedNodes?.[`${chapter.id}_${index}`]||progress.completedNodes?.[`${chapter.id}_${index}`])
        }));
        const completed=nodes.filter(n=>n.completed).length;
        const next=nodes.find(n=>n.available&&!n.completed)||nodes.find(n=>n.available);
        return { nodes, completed, total:nodes.length, complete:completed===nodes.length, locked:!next, nextIndex:next?.index??-1, started:completed>0 };
    }
    function continueTarget(chapters, progress) {
        const available=chapters.map(chapter=>({chapter,state:chapterState(chapter,progress)})).filter(item=>!item.state.locked);
        return available.find(item=>!item.state.complete&&item.state.started)||available.find(item=>!item.state.complete)||available[0]||null;
    }
    function mount() {
        const preview=location.pathname.startsWith('/preview/');
        const storage=preview?sessionStorage:localStorage;
        const list=document.getElementById('chapterList'), feature=document.getElementById('archiveFeature');
        document.querySelector('.archive-jump').href=location.pathname+location.search+'#chapterContents';
        let tab='main';
        const issueNumber=chapter=>String(chapter.chapter_number).padStart(2,'0');
        const illustration=scene=>ChronicleArt.render(scene).replace('viewBox="','preserveAspectRatio="xMidYMid slice" viewBox="');
        function bookmarked(chapter,index) {
            try {
                const saved=JSON.parse(storage.getItem(`${preview?'preview:':''}neonCardComicReaderV1:${chapter.id}:${index}`));
                const plan=Chronicle.getPlan(chapter.id,index), node=chapter.nodes[index];
                return !!(plan&&saved?.actions?.length&&saved.signature===JSON.stringify([plan,node.conversations]));
            } catch { return false; }
        }
        function readLabel(chapter,state) {
            return state.locked?'尚未解鎖':state.complete?'重讀本話':state.started||bookmarked(chapter,state.nextIndex)?'繼續閱讀':'開始閱讀';
        }
        function entryButton(chapter,state,className) {
            return `<button type="button" class="${className}" aria-label="${readLabel(chapter,state)}：第 ${chapter.chapter_number} 話，${esc(chapter.title)}" data-chapter="${esc(chapter.id)}" ${state.complete?'data-replay="true"':`data-node="${state.nextIndex}"`} ${state.locked?'disabled':''}><span>${readLabel(chapter,state)}</span><span aria-hidden="true">${state.locked?'—':state.complete?'↺':'↗'}</span></button>`;
        }
        function renderFeature(chapters,progress) {
            const target=continueTarget(chapters,progress);
            feature.hidden=!target;
            if(!target) { feature.replaceChildren();return; }
            const {chapter,state}=target, edition=Chronicle.chapters[chapter.id];
            const allRead=chapters.every(ch=>chapterState(ch,progress).complete);
            feature.style.setProperty('--issue-accent',edition?.color||'#ee533c');
            feature.innerHTML=`<div class="archive-feature-art">${illustration(chapter.id==='main_1'?'physicists':edition?.cover||'wasteland')}<span class="archive-feature-ribbon">${allRead?'再翻一次，重回故事起點':state.started||bookmarked(chapter,state.nextIndex)?'書籤在這裡 / 接著讀':'翻開第一格 / 從這裡開始'}</span><span class="archive-feature-no" aria-hidden="true">${issueNumber(chapter)}</span></div>
                <div class="archive-feature-copy"><span class="archive-kicker">${chapter.type==='main'?'主傳':'外傳'} / 第 ${chapter.chapter_number} 話</span><h2>${esc(chapter.title)}</h2><p>${esc(edition?.place||chapter.description||'')}</p><div class="archive-feature-bottom">${entryButton(chapter,state,'archive-read')}<span>${state.complete?'本話已讀畢':state.started?`完成 ${state.completed} / ${state.total} 幕`:bookmarked(chapter,state.nextIndex)?'已保留閱讀位置':'故事等你翻開'}</span></div></div>`;
        }
        function render() {
            const progress=getStoryProgress(), chapters=STORY_CHAPTERS.filter(ch=>ch.type===tab);
            const completed=chapters.filter(ch=>chapterState(ch,progress).complete).length;
            document.getElementById('archiveIssueCount').textContent=`主傳收錄 ${STORY_CHAPTERS.filter(ch=>ch.type==='main').length} 話`;
            document.getElementById('contentsTitle').textContent=tab==='main'?'本傳目錄':'外傳別冊';
            document.getElementById('archiveReadingStatus').textContent=chapters.length?`${String(chapters.length).padStart(2,'0')} 話收錄 / ${String(completed).padStart(2,'0')} 話讀畢`:'新的故事，正在醞釀';
            renderFeature(chapters,progress);
            if(!chapters.length) {
                list.innerHTML=`<section class="archive-empty"><span class="archive-empty-no" aria-hidden="true">EX.</span><div><span class="archive-kicker">SIDE STORIES</span><h3>別冊，尚未開刊。</h3><p>新的相遇，留給下一次翻頁。</p><button type="button" class="archive-text-button" data-tab="main">先讀主傳 ↗</button></div></section>`;
                return;
            }
            list.innerHTML=chapters.map(chapter=>{
                const state=chapterState(chapter,progress), edition=Chronicle.chapters[chapter.id];
                const dialogue=chapter.nodes.filter(node=>node.type==='dialogue').length;
                const battle=chapter.nodes.filter(node=>node.type==='battle').length;
                let dialogueIndex=0;
                const nodeButtons=state.nodes.map(({index,node,completed,available})=>{
                    if(node.type==='dialogue') dialogueIndex++;
                    const label=node.title||(node.type==='dialogue'?`劇情 ${dialogueIndex}`:`戰鬥 ${index+1}`);
                    return `<button type="button" class="issue-node ${node.type==='battle'?'is-battle':''} ${completed?'is-complete':''}" data-chapter="${esc(chapter.id)}" data-node="${index}" ${available?'':'disabled'}><span class="issue-node-number">${String(index+1).padStart(2,'0')}</span><span><small>${node.type==='battle'?'戰鬥':'閱讀'}</small>${esc(label)}</span><span class="issue-node-status">${completed?'已完成':available?'可進入':'未解鎖'}</span></button>`;
                }).join('');
                return `<article class="archive-issue ${state.locked?'is-locked':''} ${state.complete?'is-finished':''}" style="--issue-accent:${edition?.color||'#d5cdb9'}" aria-labelledby="title-${esc(chapter.id)}">
                    <header class="issue-heading"><span class="issue-number" aria-label="第 ${chapter.chapter_number} 話">${issueNumber(chapter)}</span><div><span class="archive-kicker">${tab==='main'?'MAIN STORY':'SIDE STORY'} / ${esc(edition?.place||'編年史')}</span><h3 id="title-${esc(chapter.id)}">${esc(chapter.title)}</h3></div></header>
                    <div class="issue-art">${illustration(edition?.cover||'wasteland')}<span class="issue-stamp">${state.locked?'待解鎖':state.complete?'讀畢 ✓':state.started||bookmarked(chapter,state.nextIndex)?'閱讀中':'待翻閱'}</span></div>
                    <div class="issue-meta"><span>${dialogue} 段劇情 <i aria-hidden="true">/</i> ${battle} 場戰鬥</span><span>${state.locked?'完成前一話後解鎖':`${state.completed} / ${state.total} 幕完成`}</span></div>
                    <div class="issue-progress" aria-hidden="true">${state.nodes.map(n=>`<i class="${n.completed?'is-done':''} ${n.node.type==='battle'?'battle-mark':''}"></i>`).join('')}</div>
                    <div class="issue-action">${entryButton(chapter,state,'issue-read')}</div>
                    <details class="issue-scenes"><summary><span>分鏡目錄</span><span class="issue-scenes-toggle" aria-hidden="true">＋</span></summary><div class="issue-scene-list">${chapter.description?`<p class="issue-description">${esc(chapter.description)}</p>`:''}${nodeButtons}</div></details>
                </article>`;
            }).join('');
        }
        function startNode(chapterId,index,replay=false) {
            const chapter=STORY_CHAPTERS.find(ch=>ch.id===chapterId);
            const node=chapter?.nodes[index];
            if(!node||!chapterState(chapter,getStoryProgress()).nodes[index].available) return;
            if(replay) chapter.nodes.forEach((_,i)=>storage.removeItem(`${preview?'preview:':''}neonCardComicReaderV1:${chapterId}:${i}`));
            const page=node.type==='battle'?'game.html':'story_runner.html';
            if(!preview) {
                localStorage.setItem('story_current_chapter',chapterId);localStorage.setItem('story_current_node',index);
                if(node.type==='battle') Chronicle.prepareBattle(localStorage);
            }
            location.href=Chronicle.route(page,chapterId,index);
        }
        document.querySelector('.archive-paper').addEventListener('click',event=>{
            const button=event.target.closest('button');
            if(!button||button.disabled) return;
            if(button.dataset.tab) {
                const returnFocus=button.classList.contains('archive-text-button');
                tab=button.dataset.tab;
                document.querySelectorAll('.archive-tab').forEach(item=>{const active=item.dataset.tab===tab;item.classList.toggle('is-active',active);item.setAttribute('aria-pressed',String(active));});
                render();
                if(returnFocus) document.getElementById(`tab-${tab}`).focus();
            } else if(button.dataset.chapter) startNode(button.dataset.chapter,button.dataset.replay?0:Number(button.dataset.node),!!button.dataset.replay);
        });
        render();
    }
    root.ChronicleMenu={chapterState,continueTarget,mount};
    if(typeof module!=='undefined'&&module.exports) module.exports={chapterState,continueTarget};
})(typeof window==='undefined'?globalThis:window);
