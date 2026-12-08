(function(global){
    const storageKey='neoncard:lastSeenBalanceVersion';
    let shown=false,returnFocus=null;
    const storage=()=>global.BalanceAnnouncementStorage || global.localStorage;
    const latest=()=>global.BALANCE_UPDATES?.find(release=>release.version===global.APP_VERSION);
    function markSeen(){const release=latest();if(release)try{storage().setItem(storageKey,release.version);}catch(_){} }
    function close(){const modal=document.getElementById('versionLogModal');if(modal)modal.classList.remove('active');markSeen();returnFocus?.focus?.();}
    function open(){const release=latest(),modal=document.getElementById('versionLogModal');if(!release||!modal)return false;
        returnFocus=document.activeElement;document.getElementById('balanceAnnouncementVersion').textContent=`v${release.version} / ${release.date}`;
        document.getElementById('balanceAnnouncementTitle').textContent=release.title;
        document.getElementById('balanceAnnouncementIntro').textContent=release.intro;
        const counts={buff:0,nerf:0,adjustment:0,rename:0};release.entries.forEach(entry=>counts[entry.category]++);
        for(const [category,count]of Object.entries(counts))document.getElementById('balanceAnnouncement-'+category).textContent=count;
        const highlights=document.getElementById('balanceAnnouncementHighlights');highlights.replaceChildren();
        for(const text of release.highlights){const li=document.createElement('li');li.textContent=text;highlights.append(li);}
        const link=document.getElementById('balanceAnnouncementLink');link.href=`balance.html?version=${encodeURIComponent(release.version)}`;link.textContent=`查看全部 ${release.entries.length} 位調整 ↗`;link.onclick=markSeen;
        modal.classList.add('active');shown=true;link.focus({preventScroll:true});modal.querySelector?.('.balance-announcement')?.scrollTo?.(0,0);return true;
    }
    function maybeShow(){const release=latest();if(shown||!release)return false;try{if(storage().getItem(storageKey)===release.version)return false;}catch(_){}return open();}
    global.BalanceAnnouncement={open,close,maybeShow};
    document.addEventListener('keydown',event=>{const modal=document.getElementById('versionLogModal');if(!modal?.classList.contains('active'))return;
        if(event.key==='Escape'){event.preventDefault();close();}
        if(event.key==='Tab'){const controls=[document.getElementById('balanceAnnouncementLink'),document.getElementById('balanceAnnouncementClose')];const current=controls.indexOf(document.activeElement);event.preventDefault();controls[(current+(event.shiftKey?-1:1)+controls.length)%controls.length].focus();}
    });
})(window);
