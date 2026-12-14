/* Local acceptance UI: outcomes come exclusively from the persisted domain transition. */
(() => {
    'use strict';
    const D=TreasureData, $=id=>document.getElementById(id), fmt=n=>Number(n).toLocaleString('en-US');
    const names={drawNormal:'普通抽獎券',drawPremium:'高級抽獎券',drawSpecial:'特殊抽獎券',characterSelect:'角色自選券'};
    const pictures={drawNormal:'普通抽獎券',drawPremium:'高級抽獎券',drawSpecial:'特殊抽獎券'};
    const itemName=id=>D.items.find(item=>item.id===id)?.name||id;
    const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    let state, busy=false, lastResult=null, pendingRequest=null, pools;
    let pendingKey='preview:treasure:pending';
    const preview=typeof CasinoClient==='undefined'||CasinoClient.preview;
    const paths={
        money:'<path fill="#f3c644" d="M35 15 25 4h50L65 15 60 29c28 23 32 58 6 63H34C8 87 12 52 40 29Z"/><path d="M35 28h30M47 44v35m13-30H45c-12 0-12 15 0 15h9c13 0 13 15 0 15H39"/>',
        bomb:'<circle cx="48" cy="60" r="31" fill="#171717"/><path fill="#aaa" d="m41 29 3-14h17l2 18"/><path d="M53 16C50-4 76 1 77 17"/><path stroke="#ee533c" d="m81 16 10-5m-8 14 11 6M73 4V-2"/><path stroke="#fffdf7" d="m30 51 8-9"/>',
        double:'<path fill="#f3c644" d="m24 13 9 18C6 60 13 87 39 89h24c26-2 26-29 2-58l11-18Z"/><path d="M30 31h38m-29 18 24 25m0-25L39 74"/>',
        magnet:'<path fill="#ee533c" d="M15 12h21v40c0 23 28 23 28 0V12h21v42c0 52-70 52-70 0Z"/><path fill="#fffdf7" d="M15 12h21v22H15zm49 0h21v22H64Z"/>',
        coupon:'<path fill="#f3c644" d="M9 19h82v22c-15 0-15 18 0 18v23H9V59c15 0 15-18 0-18Z"/><path d="m37 34 27 33m0-35L36 67"/><circle cx="34" cy="33" r="4"/><circle cx="66" cy="68" r="4"/>',
        recycle:'<path fill="#9eb9a5" d="m18 27 13-14h39l13 14-5 59H23Z"/><path d="m39 40 13-10 13 12m-1 11 7 17-17 3M41 70H26l7-16"/>',
        cat:'<path fill="#f3c644" d="M24 46 18 13l22 12h22l21-12-7 35c19 30 9 44-26 44S8 76 24 46Z"/><path d="M31 42h4m29 0h4M44 50l6 6 7-6M37 69h26M50 63v19"/>',
        map:'<path fill="#f3c644" d="m7 21 29-10 29 10 29-10v70L65 92 36 81 7 92Z"/><path d="M36 11v70m29-60v71M18 46l6 8m28-12 8 8m17-19 7 8m0-8-7 8"/>',
        glove:'<path fill="#ee533c" d="M21 87 15 62l-7-17c-2-9 8-12 13-3l7 11-7-35c-1-10 12-11 14-2l6 26-2-32c0-9 12-9 13 0l3 31 2-27c1-10 13-7 13 1l-1 30 4-18c2-9 14-6 12 3l-4 38-12 20Z"/>',
        dice:'<path fill="#a8b6e9" d="m50 7 40 24v44L50 95 10 72V30Z"/><path d="m10 30 40 24 40-23M50 54v41"/><circle cx="50" cy="29" r="4"/><circle cx="30" cy="60" r="4"/><circle cx="69" cy="61" r="4"/>',
        contract:'<path fill="#fffdf7" d="M19 7h48l17 19v65H19Z"/><path d="M67 7v20h17M30 40h41M30 52h41M30 64h26"/><path stroke="#ee533c" d="m50 77 7 7 17-20"/>',
        lens:'<path fill="#a8b6e9" d="M6 50c24-40 64-40 88 0-24 40-64 40-88 0Z"/><circle cx="50" cy="50" r="18" fill="#fffdf7"/><circle cx="50" cy="50" r="8" fill="#171717"/>',
        pass:'<path fill="#a8b6e9" d="M12 19h76v65H12Z"/><circle cx="35" cy="43" r="9"/><path d="M22 65c0-16 26-16 26 0m12-27h17M60 50h17M60 64h10"/>',
        check:'<path fill="#fffdf7" d="M7 23h86v58H7Z"/><path d="M18 37h39M18 48h27M20 68h55"/><path stroke="#ee533c" d="m61 45 10 10 21-30"/>'
    };
    function art(id) { return `<svg class="art" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="#171717" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${paths[id]||paths.money}</svg>`; }
    function button(text, fn, className='', disabled=false) {
        const b=document.createElement('button');b.type='button';b.textContent=text;b.className=className;b.disabled=disabled;b.onclick=fn;return b;
    }
    function showError(message) { $('error').hidden=false;$('error').textContent=message; }
    function entryStatus(title,copy,label,fn,waiting=false) {
        $('entryTitle').textContent=title;$('entryDescription').textContent=copy;
        $('entrySpinner').hidden=!waiting;
        const enter=$('entryButton');enter.textContent=label;enter.disabled=!fn;enter.onclick=fn||null;
        if(!$('entryModal').open)$('entryModal').showModal();
    }
    function entryReady() {
        const phase=state.run?.phase,unfinished=phase&&!['bomb','left'].includes(phase);
        if(unfinished) {
            entryStatus(phase==='shop'?'戰利品還在商店':'牌局已準備好',phase==='shop'?'你已喊停，可以繼續購物；本趟金錢與道具離場後消失。':'找到尚未完成的挑戰，繼續本趟不會再消耗進場次數。',phase==='shop'?'進入商店':'繼續本趟',()=>{$('entryModal').close();if(state.run.pending)pendingChoice();});
        } else if(state.daily?.remaining===0) {
            entryStatus('今日次數已用完','每日可進場1次，台灣時間05:00重置。已購買的永久獎勵仍會保留。','查看永久背包',()=>{$('entryModal').close();backpack();});
        } else {
            entryStatus('可以進場！',preview?'隔離試玩已準備好。按下進入後，直接從第一輪選牌開始。':'今日剩餘1次。按下進入才會消耗次數，接著直接從第一輪選牌開始。','進入賭場 →',async()=>{
                entryStatus('正在入場','正在保存本趟並準備三張牌，請稍候…','正在入場…',null,true);
                await act({type:'start'});
                if(state.run?.phase==='picking')$('entryModal').close();
                else entryStatus('尚未完成入場',pendingRequest?'連線未確認，請重試同一筆入場；不會重複消耗次數。':$('error').textContent,'重試入場',async()=>{
                    if(pendingRequest){await send(pendingRequest,false);if(state.run?.phase==='picking')$('entryModal').close();}
                    else await checkEntry();
                });
            });
        }
    }
    async function checkEntry() {
        entryStatus('正在確認進場資格','正在確認登入狀態、今日次數與未完成的牌局，請稍候…','確認中…',null,true);
        lock(true);
        try {
            const response=await requestApi('state'),data=await response.json();
            if(!response.ok)throw Error(data.error||'賭場載入失敗，請重試。');
            state=data.state;if(!preview)pendingKey='casino:pending:'+CasinoClient.uid;
            render();lock(false);
            const saved=sessionStorage.getItem(pendingKey);
            if(saved)await send(JSON.parse(saved),false);
            if(pendingRequest)throw Error('上一筆操作尚未確認，請重試同一筆操作。');
            if(state.run?.phase==='decision')await act({type:'continue'});
            if(pendingRequest)throw Error('牌局尚未確認，請重試。');
            entryReady();
        } catch(error) {
            lock(false);$('backpack').disabled=!state;$('leave').disabled=!state;
            entryStatus('暫時無法確認進場',error.message||'賭場服務暫時無法連線，請重試。','重新確認',checkEntry);
        }
    }
    function lock(value) {
        busy=value;
        document.querySelectorAll('button').forEach(b=>{
            if(value) { if(!b.hasAttribute('data-prior-disabled')) b.dataset.priorDisabled=String(b.disabled);b.disabled=true; }
            else if(b.hasAttribute('data-prior-disabled')) { b.disabled=b.dataset.priorDisabled==='true';delete b.dataset.priorDisabled; }
        });
    }
    function showModal(title,html) { $('modalTitle').textContent=title;$('modalBody').innerHTML=html;if(!$('modal').open)$('modal').showModal(); }
    function confirmation(title,copy,fn) {
        showModal(title,`<p class="confirm-copy">${esc(copy)}</p><div class="confirm-actions"></div>`);
        const actions=$('modalBody').querySelector('.confirm-actions');
        actions.append(button('再想一下',()=>$('modal').close()),button('確認',async()=>{ $('modal').close();await fn(); },'confirm'));
    }
    async function send(request, animate=true) {
        if(busy)return;lock(true);$('error').hidden=true;
        let advance=false;
        const before=state;
        try {
            pendingRequest=request;sessionStorage.setItem(pendingKey,JSON.stringify(request));
            if(request.action?.type==='pick') {
                const card=$('cards').children?.[request.action.index];card?.classList.add('waiting');card?.setAttribute('aria-busy','true');
                $('outcome').textContent='正在翻開你選的牌…';
            }
            if(request.action?.type==='stop')$('outcome').textContent='正在確認本趟戰利品，完成後就會開啟商店…';
            const response=await requestApi('action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request)});
            const data=await response.json();
            if(data.state)state=data.state;
            pendingRequest=null;sessionStorage.removeItem(pendingKey);
            if(!response.ok)throw new Error(data.error||'操作失敗');
            if(request.action?.type !== 'continue')lastResult=data.result;
            render();lock(true);
            if(request.fixture || ['start','continue','use','stop','leave'].includes(request.action?.type)) {
                document.querySelector('.arena').scrollIntoView({behavior:'smooth',block:'start'});
            }
            if(animate && request.action?.type==='pick') await new Promise(resolve=>setTimeout(resolve,700));
            if(animate && !data.replayed && typeof CasinoMotion !== 'undefined') {
                try {await CasinoMotion.playEvents(CasinoMotion.events(before,state,request.action||{},data.result,ALL_CHARACTERS));}
                catch {showError('演出未能完成，但本次結果已保存，獎勵不會重新抽取。');}
            }
            if(data.result.reward) rewardModal(data.result.reward);
            if(state.run?.pending && !$('entryModal')?.open) pendingChoice();
            if(request.fixture)entryReady();
            advance=request.action?.type === 'pick' && state.run?.phase === 'decision';
        } catch(error) {
            if(state)render();showError(error.message||'連線失敗');
            if(pendingRequest) $('error').append(button('重試同一筆操作',()=>send(pendingRequest)));
        } finally {lock(false);}
        if(advance) await act({type:'continue'});
    }
    async function act(action) {
        if(pendingRequest) {showError('上一筆操作尚未確認，請先重試同一筆操作或重新整理。');return;}
        return send({operation:crypto.randomUUID(),revision:state.revision,action});
    }
    function apiUrl(endpoint) {
        const qa=typeof location !== 'undefined' && new URLSearchParams(location.search).has('qa');
        return '/preview/treasure-api/'+endpoint+(qa?'?qa':'');
    }
    async function requestApi(endpoint,options) {
        return typeof CasinoClient==='undefined'?fetch(apiUrl(endpoint),options):CasinoClient.request(endpoint,options);
    }
    function rewardModal(reward) {
        const card=ALL_CHARACTERS.find(card=>card.name===reward.name);
        showModal('已放進永久背包',`<div class="permanent-note">${preview?'本機隔離獎勵；離開本趟仍會保存於測試背包。':'獎勵已永久保存於你的霓虹牌背包，離開本趟仍會保留。'}</div>${card?`<div class="ability">${CharacterArt.markup(card)}<h3>${esc(reward.name)}</h3><p>${reward.duplicate?`已擁有，依現有系統轉換 +${reward.exp} EXP`:'新角色加入收藏！'}</p></div>`:`<p class="confirm-copy">${esc(reward.name)}</p>`}`);
    }
    function render() {
        // Rebuild logical disabled states, then apply the temporary animation lock again.
        const wasBusy=busy;lock(false);busy=wasBusy;
        const r=state.run, active=r&&!['bomb','left'].includes(r.phase), shop=r?.phase==='shop';
        document.body.classList.toggle('shop-open',shop);
        $('round').textContent=String(r?.round||1).padStart(2,'0');$('roundLabel').textContent=active?'目前回合':r?'本趟止步':'準備出發';
        $('money').textContent=fmt(r?.money||0);
        if($('dailyAllowance'))$('dailyAllowance').textContent=state.daily?`每日可進場1次・今日剩 ${state.daily.remaining} 次・台灣時間05:00重置`:'本機隔離試玩，不消耗正式進場次數。';
        $('bagCount').textContent=Object.keys(names).reduce((sum,key)=>sum+(state.profile.inventory[key]||0),0);
        const titles={picking:r?.board.glove&&r.board.selected.length?'還得再翻一張。':'三張之中，你信哪張？',decision:'錢到手了。要收手嗎？',shop:'收手，才是本事。',bomb:'轟！這趟，歸零。',left:'收好戰利品，下趟見。'};
        $('phaseTitle').textContent=titles[r?.phase]||'翻一張，命運就開張。';
        $('pickHint').textContent=shop?'喊停後不能再挑戰；可連續購買多件商品。':r?.board.glove&&active?'貪婪手套：本輪必須依序選兩張不同牌。':'每輪固定一顆炸彈，安全牌各自決定錢或道具。';
        $('cards').replaceChildren();
        const cards=r?.board.cards||Array.from({length:3},()=>({type:'hidden'}));
        cards.forEach((card,index)=>{
            const revealed=card.type!=='hidden',selected=r?.board.selected.includes(index);
            const b=button('',()=>act({type:'pick',index}),'treasure-card'+(revealed?' revealed':'')+(selected?' selected':'')+(revealed&&!selected?' unpicked':'')+(card.type==='bomb'?' bomb':''),!active||r.phase!=='picking'||selected);
            const label=card.type==='money'?`${['小','中','大'][card.size]}錢袋 ${fmt(card.amount)}`:card.type==='item'?itemName(card.item):card.type==='bomb'?'炸彈':'蓋牌';
            b.setAttribute('aria-label',`第${index+1}張・${label}${selected?'・已選':''}`);
            b.innerHTML=`<span class="serial">NO. 0${index+1}</span>${revealed?art(card.type==='item'?card.item:card.type):'<span class="card-back">?</span>'}<strong>${revealed?esc(label):'翻開這張'}</strong><span class="seal">${selected?'已選擇':revealed?'真正牌面':'NEON CARD'}</span>`;
            $('cards').append(b);
        });
        renderOutcome();renderEffects();renderItems();renderActions();renderShop();renderTarget();
        $('leave').disabled=!active||!!r?.pending;
        if(busy)lock(true);
    }
    function renderOutcome() {
        const result=lastResult, el=$('outcome'),r=state.run;
        el.className='outcome';
        let text=r?.phase==='shop'?'已安全喊停。尚未完成的藏寶圖已放棄。':r?.phase==='bomb'?'本趟金錢與臨時道具已全部消失。不能進商店。':'選牌結果只結算一次；重新整理會保留同一輪。';
        if(result?.card) {
            if(result.card.type==='bomb') {text=`轟！失去本趟 ${fmt(result.lost)} 尋寶金與所有臨時道具。`;el.classList.add('blast');}
            else {text=result.card.type==='money'?`錢袋入手！+${fmt(result.gained)} 尋寶金`:`獲得 ${itemName(result.card.item)}，下回合起可用。${result.gained?` 磁鐵 +${fmt(result.gained)}`:''}`;el.classList.add('hit');}
            if(result.mapBonus)text+=' ／藏寶圖完成 +2,000';if(result.tripled)text+=' ／空白支票完成，金錢 ×3！';
        } else if(result?.used) {text=`${itemName(result.used)} 已使用。${result.items?'獲得：'+result.items.map(itemName).join('、')+'；下回合起可用。':'效果已生效。'}`;el.classList.add('hit');}
        else if(result?.recycled)text=`回收完成 +${fmt(result.recycled)}；被回收道具已移除。`;
        else if(result?.reward)text=`永久獎勵：${result.reward.name}${result.reward.duplicate?`（重複轉 ${result.reward.exp} EXP）`:''}`;
        el.textContent=text;
    }
    function renderEffects() {
        const r=state.run, area=$('effects');area.replaceChildren();if(!r)return;
        const e=r.effects, labels=[];
        if(e.double)labels.push('雙倍錢袋・待下一張錢牌');if(e.cat)labels.push(`招財貓・剩 ${e.cat} 張錢牌`);
        if(e.magnet)labels.push('聚寶磁鐵・待下一張安全牌');if(e.map)labels.push(`藏寶圖・剩 ${e.map} 個安全回合`);
        if(e.contract)labels.push(`強制挑戰：豪賭契約・剩 ${e.contract} 回合`);if(e.check)labels.push(`強制挑戰：空白支票・剩 ${e.check} 回合`);
        if(r.phase==='picking'&&r.board.glove)labels.push(`貪婪手套・已選 ${r.board.selected.length}/2 張`);
        if(r.phase==='picking'&&r.board.revealed)labels.push('透視鏡・本輪全部公開');
        if(r.phase==='picking'&&r.board.usedActive)labels.push('本輪主動道具已用');
        labels.forEach(text=>{const span=document.createElement('span');span.className='effect'+(text.startsWith('強制')?' forced':'');span.textContent=text;area.append(span);});
    }
    function useItem(item) {
        if(item.id==='dice') {
            const others=state.run.items.filter(other=>other.uid!==item.uid&&other.acquired<state.run.round);
            showModal('鍊金骰・選擇材料','<p>消耗鍊金骰與另一件未使用道具，重新抽出兩件。新道具最早下回合可用。</p><div id="diceChoices"></div>');
            others.forEach(other=>$('diceChoices').append(button(`消耗 ${itemName(other.id)}`,()=>confirmation('確認鍊金',`確定消耗鍊金骰與${itemName(other.id)}？`,()=>act({type:'use',item:item.uid,other:other.uid})))));
        } else confirmation('使用'+itemName(item.id),D.items.find(def=>def.id===item.id).desc,()=>act({type:'use',item:item.uid}));
    }
    function renderItems() {
        const area=$('items'),r=state.run;area.replaceChildren();
        if(!r?.items.length){area.innerHTML='<p class="empty">口袋還空著。道具牌有機會帶來轉機。</p>';return;}
        r.items.forEach(item=>{
            const def=D.items.find(def=>def.id===item.id),ready=item.acquired<r.round;
            const row=document.createElement('div');row.className='item';
            const availability=!ready?'下回合起可用':def.kind==='passive'?'下個可追蹤回合自動啟動':def.kind==='shop'?'喊停後結算':'選牌前可使用，每輪最多一件主動道具';
            row.innerHTML=`${art(item.id)}<div><strong>${def.name}</strong><span class="item-kind">${{active:'主動',passive:'被動追蹤',shop:'商店結算'}[def.kind]}</span><p class="item-effect">${esc(def.desc)}</p><small class="item-availability">${availability}</small></div>`;
            if(def.kind==='active') {
                const allowed=ready&&r.phase==='picking'&&!r.board.selected.length&&!r.board.usedActive&&!r.effects[item.id]&&!(item.id==='contract'&&r.money<300)&&!(item.id==='check'&&r.money<500)&&!(item.id==='dice'&&!r.items.some(other=>other.uid!==item.uid&&other.acquired<r.round));
                row.append(button('使用',()=>useItem(item),'',!allowed));
            }
            area.append(row);
        });
    }
    function renderActions() {
        const area=$('actions'),r=state.run;area.replaceChildren();
        const stop=()=>confirmation('到此為止？','確認後才進入商店，之後不能返回挑戰。未完成的藏寶圖獎金將放棄。',()=>act({type:'stop'}));
        const forced=!!(r?.effects.contract||r?.effects.check);
        if(!r||['bomb','left'].includes(r.phase)) area.append(button(state.daily?.remaining===0?'今日次數已用完':'進入賭場 →',entryReady,'primary',state.daily?.remaining===0));
        else if(r.phase==='decision') {
            area.append(button('正在發下一輪牌…',()=>{},'primary',true));
            area.append(button('到此為止',stop,'stop',forced));
        } else if(r.phase==='picking') {
            area.append(button(r.board.selected.length?'還要再選一張':'請選擇上方一張牌',()=>{},'',true));
            area.append(button('到此為止',stop,'stop',forced||r.round<=1||r.board.selected.length>0||r.board.glove));
        }
        else if(r.pending) area.append(button('選擇黑市角色 →',pendingChoice,'primary'));
    }
    function renderShop() {
        const r=state.run,shop=r?.phase==='shop';$('shopArea').hidden=!shop;if(!shop)return;
        $('shopStatus').textContent=`累計原價 ${fmt(r.shopTotal)} ／ 已折抵 ${fmt(r.discountUsed)}${r.discount?'（整趟上限500）':' ／ 無可用八折券'}。`;
        const recycle=$('recycleArea');recycle.replaceChildren();
        if(r.canRecycle&&r.recycled<300&&!r.pending) {
            recycle.innerHTML=`<div class="recycle-box"><b>回收袋・還可換 ${fmt(300-r.recycled)}</b><p>勾選未使用道具；每件換100，整趟最多300。</p><div id="recycleChoices"></div><button id="doRecycle">回收所選道具</button></div>`;
            r.items.filter(item=>item.id!=='recycle').forEach(item=>{const label=document.createElement('label');label.innerHTML=`<input type="checkbox" value="${item.uid}"> ${itemName(item.id)} +100`;$('recycleChoices').append(label);});
            $('doRecycle').onclick=()=>{const items=[...$('recycleChoices').querySelectorAll('input:checked')].map(input=>Number(input.value));confirmation('回收道具',`回收 ${items.length} 件，換取 ${items.length*100} 尋寶金；道具會消失。`,()=>act({type:'recycle',items}));};
        }
        $('products').replaceChildren();
        D.products.forEach(product=>{
            const quote=r.quotes[product.id],card=document.createElement('article');card.className='product'+(product.id==='selector'?' crown':'');
            card.innerHTML=`${product.item&&pictures[product.item]?`<img class="icon" src="/item_pic/${pictures[product.item]}.png" alt="">`:''}<h3>${product.name}</h3><div class="price">${fmt(quote.cost)}</div><small>${quote.discount?`原價 ${fmt(product.price)} ／ 本次折 ${fmt(quote.discount)}`:'本模式尋寶金'}${product.id==='selector'?'・最高價商品・永久保存':''}</small>`;
            card.append(button(product.rarity?'查看實際角色池':product.id==='selector'?'查看自選範圍':'查看對應獎池',()=>product.rarity?showRoster({rarity:product.rarity,title:product.name+'・角色池'}):product.id==='selector'?showRoster({title:'自選券可兌換角色'}):showTicketPools(product.item),'pool'));
            const hasPass=product.rarity&&r.items.some(item=>item.id==='pass'&&item.acquired<r.round);
            let checkbox;
            if(hasPass){const label=document.createElement('label');label.innerHTML='<input type="checkbox"> 使用黑市通行證・二選一';checkbox=label.querySelector('input');card.append(label);}
            card.append(button('購買',()=>confirmation('確認購買',`花費 ${fmt(quote.cost)} 尋寶金購買 ${product.name}？${checkbox?.checked?'使用黑市通行證，扣款後選一名角色。':''}重複角色沿用現有EXP補償。`,()=>act({type:'buy',product:product.id,pass:!!checkbox?.checked})),'buy',r.money<quote.cost||!!r.pending));
            $('products').append(card);
        });
    }
    function renderTarget() {
        const product=D.products.find(product=>product.id===$('target').value)||D.products[0],wallet=state.run?.money||0;
        $('targetProgress').className='target-progress';$('targetProgress').innerHTML=`<strong>${fmt(product.price)}</strong><div class="meter"><i style="width:${Math.min(100,wallet/product.price*100)}%"></i></div><p>${wallet>=product.price?'已達原價目標。安全喊停後才能買。':`距離原價還差 ${fmt(product.price-wallet)} 尋寶金`}</p>`;
    }
    function ability(card,back) {
        showModal(card.name,`<div class="ability">${CharacterArt.markup(card)}<h3>${esc(D.rarityNames[card.rarity])}・${esc(card.name)}</h3><p>HP ${esc(typeof card.hp==='object'?JSON.stringify(card.hp):card.hp)} ／ ATK ${esc(typeof card.atk==='object'?JSON.stringify(card.atk):card.atk)}</p>${card.skills.map(skill=>`<p><b>${esc(skill.name)}</b>（CD ${skill.cd}）<br>${esc(skill.desc)}</p>`).join('')}${card.passive?`<p><b>被動・${esc(card.passive.name)}</b><br>${esc(card.passive.desc)}</p>`:''}</div><div id="abilityActions"></div>`);
        $('abilityActions').append(button('返回列表',back));
    }
    function showRoster(options={}) {
        let query=options.query||'',rarity=options.filter||options.rarity||'';
        const candidates=options.characters||ALL_CHARACTERS.filter(card=>Object.hasOwn(D.rarityNames,card.rarity)&&(!options.rarity||card.rarity===options.rarity));
        const draw=()=>{
            showModal(options.title||'角色自選券',`<p>${options.redeem?`持有 ${state.profile.inventory.characterSelect} 張；可選已擁有角色，重複沿用EXP補償。`:'保證指定範圍，隨機商品可能重複；不含特殊召喚。'}</p><div class="modal-controls"><input id="rosterSearch" aria-label="搜尋角色" placeholder="搜尋角色" value="${esc(query)}"><select id="rosterRarity" aria-label="稀有度篩選"><option value="">全部稀有度</option>${Object.entries(D.rarityNames).map(([id,name])=>`<option value="${id}" ${id===rarity?'selected':''}>${name}</option>`).join('')}</select></div><p id="rosterCount" class="help"></p><div id="roster" class="roster"></div>`);
            $('rosterSearch').oninput=()=>{query=$('rosterSearch').value;renderList();};$('rosterRarity').onchange=()=>{rarity=$('rosterRarity').value;renderList();};renderList();
        };
        const renderList=()=>{
            const list=candidates.filter(card=>card.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())&&(!rarity||card.rarity===rarity));
            $('rosterCount').textContent=`${list.length} 名角色`;$('roster').replaceChildren();
            list.forEach(card=>{
                const owned=state.profile.unlockedCharacters.includes(card.name),el=document.createElement('article');el.className='character'+(owned?' owned':'');
                el.innerHTML=`${CharacterArt.markup(card)}<strong>${esc(card.name)}</strong><small>${esc(D.rarityNames[card.rarity]||card.rarity)}</small><span class="owned-label">${owned?'已擁有':'尚未擁有'}</span>`;
                el.append(button('查看能力',()=>ability(card,draw)));
                if(options.redeem)el.append(button('兌換',()=>confirmation('兌換確認',`消耗1張永久角色自選券，取得「${card.name}」？${owned?`已擁有，將轉換為 ${D.duplicateExp[card.rarity]} EXP。`:''}`,()=>act({type:'redeem',character:card.id})),'',!state.profile.inventory.characterSelect));
                if(options.choose)el.append(button('選這名',()=>confirmation('確認黑市角色',`選擇「${card.name}」？只會取得選中的一名角色。`,()=>act({type:'choose',character:card.id}))));
                $('roster').append(el);
            });
        };draw();
    }
    function pendingChoice() {
        const ids=state.run?.pending;if(!ids)return;
        showRoster({title:'黑市通行證・選一名帶走',characters:ids.map(id=>ALL_CHARACTERS.find(card=>card.id===id)),choose:true});
    }
    async function showTicketPools(key) {
        try {
            if(!pools){const response=await requestApi('pools');if(!response.ok)throw Error('獎池載入失敗');pools=await response.json();}
            const definitions=GACHA_POOLS.filter(pool=>pool.costType===key);
            showModal(names[key]+'・現有獎池','<p>保留現有抽獎券欄位與獎池；此頁只預覽獎池，未變更原有抽獎機率。</p><div id="ticketPools"></div>');
            definitions.forEach(pool=>{
                const section=document.createElement('div');section.className='ability';section.innerHTML=`<h3>${esc(pool.name)}</h3><p>${esc(pool.ratesHtml)}</p><p>${esc(pool.desc)}</p>`;
                section.append(button('查看實際獎池',()=>pool.id==='titles'?showModal(pool.name,`<p>${pools.titles.map(card=>esc(card.name)).join('、')}</p>`):showRoster({title:pool.name,characters:pools[pool.id]})));$('ticketPools').append(section);
            });
        } catch {showError('獎池預覽載入失敗，請重試。');}
    }
    function backpack() {
        showModal(preview?'永久背包・隔離資料':'永久背包',`<div class="permanent-note">離開本趟後，已購買的抽獎券、角色與自選券仍保留。${preview?'僅屬於此本機測試背包。':''}</div><p>角色 ${state.profile.unlockedCharacters.length} 名 ／ 等級 ${state.profile.level} ／ ${fmt(state.profile.exp)} EXP</p><div id="bagRows"></div>`);
        Object.entries(names).forEach(([key,name])=>{
            const row=document.createElement('div');row.className='bag-row';row.innerHTML=`<span>${pictures[key]?`<img src="/item_pic/${pictures[key]}.png" alt="">`:''}${name} ×${state.profile.inventory[key]||0}</span>`;
            row.append(button(key==='characterSelect'?'使用':'獎池',()=>key==='characterSelect'?showRoster({redeem:true,title:'使用角色自選券'}):showTicketPools(key),'',key==='characterSelect'&&!state.profile.inventory[key]));$('bagRows').append(row);
        });
        $('bagRows').append(button('查看已擁有角色',()=>showRoster({title:preview?'測試角色庫':'已擁有角色',characters:ALL_CHARACTERS.filter(card=>state.profile.unlockedCharacters.includes(card.name))})));
    }
    $('closeModal').onclick=()=>$('modal').close();$('backpack').onclick=backpack;$('target').onchange=renderTarget;
    $('entryModal').addEventListener('cancel',event=>event.preventDefault());
    $('leave').onclick=()=>confirmation('離開本趟？',`尚有 ${fmt(state.run?.money||0)} 尋寶金與所有臨時道具會消失。已成功購買的永久獎勵會保留。`,()=>act({type:'leave'}));
    if(preview&&$('loadFixture'))$('loadFixture').onclick=()=>confirmation('切換隔離情境？','這會重置本機測試背包與本趟進度，不影響真實玩家資料。',()=>send({fixture:$('fixture').value}));
    D.products.forEach(product=>{const option=document.createElement('option');option.value=product.id;option.textContent=product.name;$('target').append(option);});
    $('priceList').innerHTML=D.products.map(product=>`<div class="price-row"><span>${product.name}</span><b>${fmt(product.price)}</b></div>`).join('');
    $('itemRules').innerHTML=D.items.map(item=>`<div class="rule-item"><b>${item.name}・${item.weight}%・${{active:'主動',shop:'商店',passive:'被動'}[item.kind]}</b>${item.desc}</div>`).join('')+'<p>以上百分比為已取得道具牌後的種類機率。透視鏡取得後，本趟其2%轉給雙倍錢袋（24%）。鍊金骰按其餘相對權重抽取。</p>';
    $('amountTable').innerHTML='<table><tr><th>回合</th><th>小70%</th><th>中25%</th><th>大5%</th></tr>'+D.amounts.map((row,index)=>`<tr><td>${index===14?'15+':index+1}</td>${row.map(amount=>`<td>${fmt(amount)}</td>`).join('')}</tr>`).join('')+'</table>';
    checkEntry();
})();
