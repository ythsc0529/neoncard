(function(global){
    const categories={buff:{label:'增強',symbol:'↑'},nerf:{label:'削弱',symbol:'↓'},adjustment:{label:'平衡調整',symbol:'↔'},rename:{label:'名稱／文字',symbol:'✎'}};
    function getCounts(release){const counts={buff:0,nerf:0,adjustment:0,rename:0};for(const entry of release.entries)if(entry.category in counts)counts[entry.category]++;return counts;}
    function filterEntries(release,category,query){const search=String(query||'').trim().toLocaleLowerCase();return release.entries.filter(entry=>(category==='all'||entry.category===category)&&(!search||[entry.id,entry.name,entry.previousName,...entry.changes].join(' ').toLocaleLowerCase().includes(search)));}
    const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
    function init(){
        const versions=global.BALANCE_UPDATES||[],select=document.getElementById('balanceVersion');if(!select||!versions.length)return;
        const params=new URLSearchParams(global.location.search);
        let release=versions.find(r=>r.version===params.get('version'))||versions[0],category=params.get('category');
        if(!categories[category])category='all';
        const input=document.getElementById('balanceSearch');input.value=params.get('q')||'';
        for(const version of versions){const option=node('option','',`v${version.version} · ${version.title}`);option.value=version.version;select.append(option);}select.value=release.version;
        function render(){
            const counts=getCounts(release),entries=filterEntries(release,category,input.value);
            document.title=`v${release.version} ${release.title}｜霓虹牌版本調整`;
            document.getElementById('balanceDate').textContent=release.date.replaceAll('-',' / ');
            document.getElementById('balanceVersionTag').textContent=`PATCH ${release.version}`;
            document.getElementById('editionTitle').textContent=release.title;
            document.getElementById('balanceIntro').textContent=release.intro;
            const highlights=document.getElementById('balanceHighlights');highlights.replaceChildren(...release.highlights.map(s=>node('li','',s)));
            const total=release.entries.length,summary=document.getElementById('balanceCounts');summary.replaceChildren();
            for(const [key,meta]of Object.entries(categories)){const el=node('div',`balance-count ${key}`);el.append(node('span','balance-count-label',`${meta.symbol} ${meta.label}`),node('strong','',counts[key]),node('span','balance-count-unit','位角色'));summary.append(el);}
            const filters=document.getElementById('balanceFilters');filters.replaceChildren();
            for(const [key,label]of [['all',`全部 ${total}`],...Object.entries(categories).map(([key,meta])=>[key,`${meta.label} ${counts[key]}`])]){const button=node('button',key===category?'active':'',label);button.type='button';button.setAttribute('aria-pressed',String(key===category));button.addEventListener('click',()=>{category=key;render();document.querySelector(`#balanceFilters button[data-category="${key}"]`)?.focus();});button.dataset.category=key;filters.append(button);}
            const list=document.getElementById('balanceEntries');list.replaceChildren();
            for(const entry of entries){
                const meta=categories[entry.category],article=node('article',`balance-entry ${entry.category}`);article.id=`character-${entry.id}`;
                const heading=node('header','balance-entry-heading'),identity=node('div','balance-identity');identity.append(node('span','balance-id',`#${String(entry.id).padStart(3,'0')}`),node('h3','',entry.name));
                if(entry.previousName)identity.append(node('p','balance-previous',`原名：${entry.previousName}`));
                heading.append(identity,node('span','balance-category',`${meta.symbol} ${meta.label}`));
                const changes=node('ul','balance-change-list');for(const change of entry.changes)changes.append(node('li','',change));
                article.append(heading,changes);list.append(article);
            }
            document.getElementById('balanceResults').textContent=`顯示 ${entries.length} / ${total} 位角色${category==='all'?'':` · ${categories[category].label}`}`;
            document.getElementById('balanceEmpty').hidden=entries.length>0;
            const url=new URL(global.location.href);url.search='';url.searchParams.set('version',release.version);if(category!=='all')url.searchParams.set('category',category);if(input.value.trim())url.searchParams.set('q',input.value.trim());
            global.history.replaceState(null,'',url.pathname+url.search+url.hash);
        }
        select.addEventListener('change',()=>{release=versions.find(r=>r.version===select.value)||versions[0];render();});input.addEventListener('input',render);render();
    }
    global.BalanceJournal={categories,getCounts,filterEntries,init};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(window);
