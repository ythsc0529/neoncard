/**
 * 商店與抽獎系統 (Shop & Gacha)
 * Fix notes:
 * - Rarity strings UPPERCASE matching ALL_CHARACTERS
 * - Fixed try/catch scope: all pull logic now inside the same try block
 * - Session-owned manga timeline, cancellable anticipation and sequential reveals
 */

let myProfile = null;
let allCharacters = [];
let activeTab = 'gacha';
let activePoolId = 'general';
let isAnimating = false;
let isProcessingBuy = false; // New flag for shop purchases
let gachaAnimState = null;
let activePoolContents = [];

function toggleUIButtons(disabled) {
    const pull1 = document.getElementById('btnPull1');
    const pull10 = document.getElementById('btnPull10');
    if (pull1) pull1.disabled = disabled;
    if (pull10) pull10.disabled = disabled;
    
    // Also disable shop buy buttons
    document.querySelectorAll('.btn-buy').forEach(btn => {
        btn.disabled = disabled;
        btn.style.opacity = disabled ? '0.5' : '1';
    });
}

// ── Shop Items ──────────────────────────────────────────────────────────────
const SHOP_ITEMS = [
    { id: 't_normal',      name: '普通抽獎券',        desc: '可用於一般獎池抽獎',              price: 300, currency: 'money',    img: ITEM_ICONS.drawNormal },
    { id: 't_premium',     name: '高級抽獎券',        desc: '可用於限定獎池抽獎',              price: 600, currency: 'money',    img: ITEM_ICONS.drawPremium },
    { id: 't_special',     name: '特殊抽獎券',        desc: '可用於限定獎池抽獎',              price: 65,  currency: 'landDeed', img: ITEM_ICONS.drawSpecial },
    { id: 'pass_ticket',   name: '通行證兌換券',      desc: '可兌換通行證',                    price: 50,  currency: 'landDeed', img: ITEM_ICONS.passToken, limit: 'season_1' },
    { id: 'forgive_ticket',name: '贖罪券',            desc: '排位戰敗時避免扣星',              price: 200, currency: 'money',    img: ITEM_ICONS.forgiveToken, dailyLimit: 1 },
    { id: 'land_deed',     name: '地契',              desc: '用作部分商品兌換',                price: 800, currency: 'money',    img: ITEM_ICONS.landDeed, dailyLimit: 5 },
    { id: 'pack_67',       name: '組合包-阿共67!!',    desc: '包含: 阿共、67！\n稱號: 阿公67\n重複轉15錢錢',
      price: 67, currency: 'money', isBundle: true, limit: true, chars: ['阿共', '67！'], title: '阿公67', dupeReward: { type: 'money', amount: 15 }, icon: '🎁' },
    { id: 'pack_mahjong',  name: '組合包-麻將組合包', desc: '包含東南西北等多種麻將角色\n稱號: 門清一摸三\n重複轉50錢錢',
      price: 850, currency: 'money', isBundle: true, limit: true, chars: ['東風','南風','西風','北風','紅中','發財','白板','麻將俠','包牌俠'], title: '門清一摸三', dupeReward: { type: 'money', amount: 50 }, icon: '🀄' },
    { id: 'pack_traffic',  name: '組合包-馬路三寶',   desc: '包含各式載具與坦克\n重複轉5地契',
      price: 3000, currency: 'money', isBundle: true, limit: true, chars: ['捷運','火箭','輪胎','單車','火車','越野摩托車','重型摩托車','水上摩托車','狗狗肉摩托車','高鐵','托你使坦克','虎式坦克','K型戰機','超級坦克'], dupeReward: { type: 'landDeed', amount: 5 }, icon: '🚜' },
    { id: 'pack_space',    name: '組合包-太陽與地球', desc: '包含: 太陽、地球\n稱號: 太陽與地球',
      price: 600, currency: 'money', isBundle: true, limit: true, chars: ['太陽', '地球'], title: '太陽與地球', dupeReward: { type: 'money', amount: 30 }, icon: '🌍' }
];

// ── Specific pool character lists ────────────────────────────────────────────
const STAR_POOL_CHARS = ['周接輪','奧沙利文','賦能哥','蓋','當你','巴萬','愛因斯坦','阿福','扁佛狹','美秀吉團','草東街','老利','王欸等','比二蓋紙','無慈母手中線','豬自清','達文西','堯冥','黃蓋','王世堅情','婕媞','講晚安','摳P','伽利略','怕瘦團','李翊Ray','庫裡面','小米','賈伯斯','莫那魯道','傳奇肘擊王','周瑜','趙雲','Peter','李白','Ray生我夢','科比布萊恩特','奧本海默','麥狄'];
const SCI_POOL_CHARS  = ['噬菌體','抗生素','灰塵','水星','金星','火星','木星','土星','天王星','海王星','機器人I','機器人II','機器人III','燒杯','火火火','石化','曲線','地球','愛因斯坦','太陽','達文西','機器母巢','函數','f(x)','結膜炎','伽利略','熱布朗運動','小米','賈伯斯','概率學','悖論','K型戰機','Peter','奧本海默','四維'];
const TITLES_POOL     = ['踢飛起步','我是你爸','你搞笑?','你講真','算你雖','哈味','香菇怎麼叫','穿山甲欸','不要你離開','逼逼喇不','母雞抖','棒棒棒棒','我的豆花'];
const EXCLUDED_GENERAL = ['開發者', '作弊者'];

// GACHA_POOLS is now imported from js/data/gachaData.js

// ── Rates — UPPERCASE keys matching ALL_CHARACTERS.rarity ───────────────────
const RATES = {
    general: { MYTHIC: 0.02, LEGENDARY: 0.08, EPIC: 0.17, RARE: 0.34, COMMON: 0.39 },
    star:    { MYTHIC: 0.06, LEGENDARY: 0.14, EPIC: 0.22, RARE: 0.58, COMMON: 0 }
};

// EXP on duplicate — UPPERCASE keys
const EXP_CONVERSION = { MYTHIC: 280, LEGENDARY: 180, EPIC: 115, RARE: 75, COMMON: 30 };

// Rarity display info
const RARITY_INFO = {
    MYTHIC:    { label: '神話', color: '#ff3366', glow: 'rgba(255,51,102,0.8)',   bg: 'linear-gradient(135deg,#2a0010,#5a0020)' },
    LEGENDARY: { label: '傳說', color: '#ffd700', glow: 'rgba(255,215,0,0.7)',   bg: 'linear-gradient(135deg,#2a2000,#5a4800)' },
    EPIC:      { label: '史詩', color: '#cc44ff', glow: 'rgba(153,0,255,0.6)',   bg: 'linear-gradient(135deg,#1a0028,#3a0058)' },
    RARE:      { label: '稀有', color: '#4a9eff', glow: 'rgba(74,158,255,0.5)',  bg: 'linear-gradient(135deg,#001830,#002a58)' },
    COMMON:    { label: '一般', color: '#aaaaaa', glow: 'rgba(180,180,180,0.3)', bg: 'linear-gradient(135deg,#1a1a1a,#2a2a2a)' },
    SPECIAL:   { label: '特殊', color: '#00ff88', glow: 'rgba(0,255,136,0.5)',   bg: 'linear-gradient(135deg,#002018,#004030)' },
};

// ── Init ─────────────────────────────────────────────────────────────────────
AuthManager.init();
AuthManager.onAuthChanged(async (user) => {
    if (!user) { location.href = 'index.html'; return; }

    if (typeof ALL_CHARACTERS !== 'undefined') allCharacters = ALL_CHARACTERS;
    else if (typeof window.characters !== 'undefined') allCharacters = window.characters;

    await refreshProfile(user.uid);
    renderShop();
    renderPools();
    selectPool('general');

    document.getElementById('pageLoading').style.display = 'none';
    document.getElementById('shopPage').style.display = 'block';
});

async function refreshProfile(uid) {
    if (!uid && myProfile) uid = myProfile.uid;
    myProfile = await UserProfile.getProfile(uid);
    updateCurrencyDisplay();
    return myProfile;
}

function updateCurrencyDisplay() {
    if (!myProfile) return;
    const inv = myProfile.inventory || {};
    document.getElementById('v-money').textContent          = inv.money        || 0;
    document.getElementById('v-deed').textContent           = inv.landDeed     || 0;
    document.getElementById('v-ticket-normal').textContent  = inv.drawNormal   || 0;
    document.getElementById('v-ticket-premium').textContent = inv.drawPremium  || 0;
    document.getElementById('v-ticket-special').textContent = inv.drawSpecial  || 0;
}

function switchTab(tab) {
    activeTab = tab;
    document.getElementById('tab-gacha').classList.toggle('active', tab === 'gacha');
    document.getElementById('tab-shop').classList.toggle('active', tab === 'shop');
    document.getElementById('content-gacha').classList.toggle('active', tab === 'gacha');
    document.getElementById('content-shop').classList.toggle('active', tab === 'shop');
}

// ── Shop System ──────────────────────────────────────────────────────────────
// isToday moved to GachaLogic in js/data/gachaData.js

function getDailyCount(itemId) {
    const usage = myProfile.inventory?.dailyUsage || {};
    if (!usage[itemId] || !GachaLogic.isToday(usage[itemId].lastDate)) return 0;
    return usage[itemId].count || 0;
}

function renderShop() {
    const grid = document.getElementById('shopGrid');
    grid.innerHTML = '';
    SHOP_ITEMS.forEach(item => {
        let disabled = false, limitTxt = '';
        if (item.dailyLimit) {
            const count = getDailyCount(item.id);
            limitTxt = `每日限購: ${count}/${item.dailyLimit}`;
            if (count >= item.dailyLimit) disabled = true;
        }
        if (item.limit) {
            const purchased = (myProfile.inventory?.oneTimePurchases || []).includes(item.id);
            limitTxt = purchased ? '已購買' : '限購一次';
            if (purchased) disabled = true;
        }
        const currImg   = ITEM_ICONS[item.currency] || (item.currency === 'money' ? ITEM_ICONS.money : ITEM_ICONS.landDeed);
        const currColor = item.currency === 'money' ? 'var(--neon-gold)' : '#ff6b35';
        
        const itemDisplay = item.img 
            ? `<div class="shop-item-icon-container"><img src="${item.img}" class="shop-item-img"></div>`
            : `<div style="font-size:3rem;margin-bottom:10px;">${item.icon || '📦'}</div>`;

        let bundleHtml = '';
        if (item.isBundle) {
            const charChips = (item.chars || []).map(c => `<span class="bundle-item-chip">👤 ${c}</span>`).join('');
            const titleChip = item.title ? `<span class="bundle-item-chip" style="color:var(--neon-gold);">🎖️ ${item.title}</span>` : '';
            bundleHtml = `
                <div class="bundle-details">
                    <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:4px;">包含內容：</div>
                    <div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:center;">
                        ${charChips}
                        ${titleChip}
                    </div>
                </div>`;
        }

        const card = document.createElement('div');
        card.className = `shop-item glass ${disabled ? 'purchased' : ''}`;
        card.innerHTML = `
            ${item.isBundle ? '<div class="shop-item-tag bundle">組合包</div>' : ''}
            <div class="shop-item-limit">${limitTxt}</div>
            <div style="height:100px;display:flex;align-items:center;justify-content:center;margin-bottom:10px;">
                ${itemDisplay}
            </div>
            <div class="shop-item-title">${item.name}</div>
            <div class="shop-item-desc">${item.desc.replace(/\n/g, '<br>')}</div>
            ${bundleHtml}
            <div style="margin-top:auto;width:100%;">
                <button class="btn btn-sm btn-buy"
                    style="border-color:${currColor};color:${currColor};opacity:${disabled?0.5:1};"
                    onclick="buyItem('${item.id}')" ${disabled?'disabled':''}>
                    <img src="${currImg}" class="item-icon-inline"> ${item.price} 購買
                </button>
            </div>`;
        grid.appendChild(card);
    });
}

async function buyItem(id) {
    const item = SHOP_ITEMS.find(x => x.id === id);
    if (!item) return;
    const curAmount = myProfile.inventory?.[item.currency] || 0;
    if (curAmount < item.price) { alert(`餘額不足！需要 ${item.price} ${item.currency==='money'?'錢錢':'地契'}`); return; }
    let confirmMsg = `確定要花費 ${item.price} ${item.currency==='money'?'錢錢':'地契'} 購買 ${item.name} 嗎？`;
    if (item.isBundle) {
        const contents = [];
        if (item.chars) contents.push(`及角色: ${item.chars.join(', ')}`);
        if (item.title) contents.push(`及稱號: ${item.title}`);
        confirmMsg = `確定要花費 ${item.price} ${item.currency==='money'?'錢錢':'地契'} 購買 ${item.name} 組合包嗎？\n\n包含內容：\n${contents.join('\n')}\n\n※此為限購一次商品。`;
    }
    if (!confirm(confirmMsg)) return;

    if (isProcessingBuy || isAnimating) return;
    isProcessingBuy = true;
    toggleUIButtons(true);

    try {
        if (window.SoundManager) SoundManager.play('purchase');
        await UserProfile.updateInventory(myProfile.uid, item.currency, -item.price);

        if (item.id === 't_normal')       await UserProfile.updateInventory(myProfile.uid, 'drawNormal', 1);
        if (item.id === 't_premium')      await UserProfile.updateInventory(myProfile.uid, 'drawPremium', 1);
        if (item.id === 't_special')      await UserProfile.updateInventory(myProfile.uid, 'drawSpecial', 1);
        if (item.id === 'pass_ticket')    await UserProfile.updateInventory(myProfile.uid, 'passToken', 1);
        if (item.id === 'forgive_ticket') await UserProfile.updateInventory(myProfile.uid, 'forgiveToken', 1);
        if (item.id === 'land_deed')      await UserProfile.updateInventory(myProfile.uid, 'landDeed', 1);

        if (item.isBundle) {
            let dupeCount = 0;
            if (item.title) {
                if (!(myProfile.titles || []).includes(item.title)) await UserProfile.unlockTitle(myProfile.uid, item.title);
            }
            for (const cName of (item.chars || [])) {
                if ((myProfile.unlockedCharacters || []).includes(cName)) dupeCount++;
                else await UserProfile.unlockCharacter(myProfile.uid, cName);
            }
            if (dupeCount > 0 && item.dupeReward) {
                const total = dupeCount * item.dupeReward.amount;
                await UserProfile.updateInventory(myProfile.uid, item.dupeReward.type, total);
                alert(`購買成功！\n因已擁有${dupeCount}隻角色，轉化為 ${total} ${item.dupeReward.type==='money'?'錢錢':'地契'}！`);
            } else { alert('購買成功！'); }
        } else { alert('購買成功！'); }

        const extra = {};
        if (item.limit) {
            extra['inventory.oneTimePurchases'] = [...(myProfile.inventory?.oneTimePurchases||[]), item.id];
        }
        if (item.dailyLimit) {
            const usage = myProfile.inventory?.dailyUsage || {};
            const cur = usage[item.id] || { count:0, lastDate:0 };
            usage[item.id] = { count: GachaLogic.isToday(cur.lastDate) ? cur.count+1 : 1, lastDate: Date.now() };
            extra['inventory.dailyUsage'] = usage;
        }
        if (Object.keys(extra).length) await UserProfile.updateProfile(myProfile.uid, extra);

        myProfile = await refreshProfile(myProfile.uid);
        renderShop();
        alert(`成功購買 ${item.name}！`);
        
        // Tracking: Shop Purchases
        await UserProfile.updateProfile(myProfile.uid, {
            "missions.shopPurchases": firebase.firestore.FieldValue.increment(1),
            "dailyStats.shopPurchases": firebase.firestore.FieldValue.increment(1)
        }).catch(console.error);

        // Refresh Notification Dots
        if (typeof NotificationManager !== 'undefined') NotificationManager.refresh(myProfile);
    } catch (err) {
        alert('購買異動發生錯誤: ' + err.message);
    } finally {
        isProcessingBuy = false;
        toggleUIButtons(false);
    }
}

// ── Gacha Pool System ─────────────────────────────────────────────────────────
function renderPools() {
    document.getElementById('poolList').innerHTML = GACHA_POOLS.map(p => `
        <div class="pool-btn" id="poolbtn-${p.id}" onclick="selectPool('${p.id}')">
            <div class="pool-title">${p.name}</div>
            <div class="pool-subtitle">使用: ${p.costName}</div>
        </div>`).join('');
}

function selectPool(id) {
    activePoolId = id;
    document.querySelectorAll('.pool-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`poolbtn-${id}`).classList.add('active');
    const pool = GACHA_POOLS.find(p => p.id === id);
    document.getElementById('poolBanner').textContent = pool.name;
    document.getElementById('poolBanner').style.background = pool.bg;
    document.getElementById('poolDesc').innerHTML =
        `<strong>[卡池特色]</strong><br>${pool.desc.replace(/\n/g,'<br>')}<br><br><strong>[機率與規則]</strong><br>${pool.ratesHtml}` +
        (['general', 'science', 'star'].includes(id) ? '<br>十連第 10 抽有 90% 機會為史詩以上。' : '');
    document.getElementById('poolActions').style.display = 'flex';

    const costType = pool.costType;
    const isFree = pool.hasFreeDaily && !GachaLogic.isToday(myProfile.dailyResetTime?.freeGacha);
    const costIconHtml = getItemIconHtml(costType);

    let cost1 = isFree ? '今日免費!' : `消耗: 1 ${costIconHtml}`;
    document.getElementById('costPull1').innerHTML  = cost1;
    document.getElementById('costPull10').innerHTML = `消耗: 10 ${costIconHtml}`;

    activePoolContents = getPoolContents(id);
    document.getElementById('poolRosterTitle').textContent = id === 'titles' ? '本池可獲得稱號' : '本池可獲得角色';
    document.getElementById('poolContentSearch').value = '';
    renderPoolContents();
}

function getPoolContents(id) {
    if (id === 'titles') return TITLES_POOL.map(name => ({ name, rarity: 'EPIC', type: 'title' }));
    if (id === 'evo') return allCharacters.filter(c => c.rarity === 'MYTHIC' || c.rarity === 'LEGENDARY');
    let contents = allCharacters.filter(c => c.rarity !== 'SPECIAL' && !EXCLUDED_GENERAL.includes(c.name));
    if (id === 'science') contents = contents.filter(c => SCI_POOL_CHARS.includes(c.name));
    if (id === 'star') contents = contents.filter(c => STAR_POOL_CHARS.includes(c.name));
    return contents;
}

function renderPoolContents() {
    const contentList = document.getElementById('poolContent');
    const query = document.getElementById('poolContentSearch').value.trim().toLocaleLowerCase();
    const contents = activePoolContents.filter(c => c.name.toLocaleLowerCase().includes(query));
    document.getElementById('poolContentCount').textContent = query
        ? `找到 ${contents.length} / ${activePoolContents.length} 項`
        : `共 ${contents.length} 項 · 下方可捲動查看全部`;
    contentList.replaceChildren();
    const rarityRank = { MYTHIC: 5, LEGENDARY: 4, EPIC: 3, RARE: 2, COMMON: 1, SPECIAL: 0 };
    contents.sort((a,b) => (rarityRank[b.rarity]||0) - (rarityRank[a.rarity]||0) || a.name.localeCompare(b.name));
    let previousRarity = null;
    contents.forEach(c => {
        if (c.rarity !== previousRarity) {
            const heading = document.createElement('div');
            heading.className = 'pool-rarity-heading';
            heading.textContent = `${RARITY_INFO[c.rarity]?.label || c.rarity} · ${contents.filter(item => item.rarity === c.rarity).length}`;
            contentList.appendChild(heading);
            previousRarity = c.rarity;
        }
        const chip = document.createElement('div');
        chip.className = 'content-chip';
        chip.dataset.rarity = c.rarity;
        chip.textContent = `${c.type === 'title' ? '🎖️' : '🃏'} ${c.name}`;
        contentList.appendChild(chip);
    });
    if (!contents.length) contentList.textContent = '沒有符合的角色或稱號';
}

// ── Gacha Logic ───────────────────────────────────────────────────────────────
function pickRarity(ratesMap, isTenth) {
    if (isTenth) {
        const epicPlusTotal = (ratesMap.EPIC||0) + (ratesMap.LEGENDARY||0) + (ratesMap.MYTHIC||0);
        if (epicPlusTotal > 0 && Math.random() < 0.9) {
            const r = Math.random() * epicPlusTotal;
            if (r < (ratesMap.MYTHIC||0)) return 'MYTHIC';
            if (r < (ratesMap.MYTHIC||0) + (ratesMap.LEGENDARY||0)) return 'LEGENDARY';
            return 'EPIC';
        }
    }
    let roll = Math.random();
    for (const r of ['MYTHIC','LEGENDARY','EPIC','RARE','COMMON']) {
        if (!ratesMap[r]) continue;
        if (roll <= ratesMap[r]) return r;
        roll -= ratesMap[r];
    }
    return 'COMMON';
}

function filterCharPool(poolDef, rarity) {
    return getPoolContents(poolDef.id).filter(c => c.rarity === rarity);
}

async function performPull(times) {
    if (isAnimating) return;

    const pool = GACHA_POOLS.find(p => p.id === activePoolId);
    let isFree = false;
    if (times === 1 && pool.hasFreeDaily && !GachaLogic.isToday(myProfile?.dailyResetTime?.freeGacha || 0)) isFree = true;

    // Check ticket balance before locking
    if (!isFree) {
        const curAmount = myProfile.inventory?.[pool.costType] || 0;
        if (curAmount < pool.costAmount * times) {
            alert(`您的 ${pool.costName} 不足！\n擁有: ${curAmount} | 需要: ${pool.costAmount * times}`);
            return;
        }
    }

    isAnimating = true; // Lock UI immediately
    toggleUIButtons(true);
    
    // Show temporary feedback on the clicked button
    const btnId = times === 1 ? 'btnPull1' : 'btnPull10';
    const btnElem = document.getElementById(btnId);
    const originalContent = btnElem.innerHTML;
    
    try {
        if (window.SoundManager) SoundManager.play('purchase');
        // ── 1. Deduct tickets FIRST and sync to Firestore ──────────────────
        if (!isFree) {
            myProfile.inventory[pool.costType] = (myProfile.inventory[pool.costType] || 0) - (pool.costAmount * times);
            updateCurrencyDisplay(); // immediate UI feedback
            await UserProfile.updateInventory(myProfile.uid, pool.costType, -(pool.costAmount * times));
        } else {
            await UserProfile.updateProfile(myProfile.uid, { "dailyResetTime.freeGacha": Date.now() });
        }

        // Tracking: Gacha Pulls
        await UserProfile.updateProfile(myProfile.uid, {
            "missions.gachaPulls": firebase.firestore.FieldValue.increment(times),
            "dailyStats.gachaPulls": firebase.firestore.FieldValue.increment(times)
        }).catch(console.error);

        // ── 2. Generate pull results ────────────────────────────────────────
        const results = [];
        const rateKey = activePoolId === 'star' ? 'star' : 'general';
        const baseRates = RATES[rateKey] || RATES.general;

        if (activePoolId === 'titles') {
            const unowned = TITLES_POOL.filter(t => !(myProfile.titles || []).includes(t));
            if (unowned.length === 0) {
                alert("您已獲得皇民化運動的所有稱號！退還抽獎券。");
                await UserProfile.updateInventory(myProfile.uid, pool.costType, times * pool.costAmount);
                isAnimating = false;
                return;
            }
            for (let i = 0; i < times; i++) {
                const avail = TITLES_POOL.filter(t => !(myProfile.titles||[]).includes(t) && !results.some(r => r.name===t));
                if (!avail.length) { await UserProfile.updateInventory(myProfile.uid, pool.costType, (times-i)*pool.costAmount); break; }
                results.push({ type: 'title', name: avail[Math.floor(Math.random()*avail.length)], rarity: 'EPIC', isDupe: false });
            }
        } else if (activePoolId === 'evo') {
            const lAndM = allCharacters.filter(c => c.rarity==='LEGENDARY' || c.rarity==='MYTHIC');
            for (let i = 0; i < times; i++) {
                const unowned = lAndM.filter(c => !(myProfile.unlockedCharacters||[]).includes(c.name) && !results.some(r => r.name===c.name));
                if (unowned.length > 0) {
                    const p = unowned[Math.floor(Math.random()*unowned.length)];
                    results.push({ type:'char', name:p.name, rarity:p.rarity, isDupe:false });
                } else {
                    const p = lAndM[Math.floor(Math.random()*lAndM.length)];
                    results.push({ type:'char', name:p.name, rarity:p.rarity, isDupe:true });
                }
            }
        } else {
            for (let i = 0; i < times; i++) {
                const isTenth = (i === 9);
                const r = pickRarity(baseRates, isTenth);
                const candidates = filterCharPool(pool, r);
                let picked;
                if (candidates.length === 0) {
                    const fallback = getPoolContents(pool.id);
                    if (!fallback.length) throw new Error('獎池目前沒有可抽取角色');
                    picked = fallback[Math.floor(Math.random()*fallback.length)];
                } else {
                    picked = candidates[Math.floor(Math.random()*candidates.length)];
                }
                const isDupe = (myProfile.unlockedCharacters||[]).includes(picked.name) || results.some(x => x.name===picked.name);
                results.push({ type:'char', name:picked.name, rarity:picked.rarity, isDupe });
            }
        }

        // ── 3. Apply rewards ────────────────────────────────────────────────
        let totalExpGained = 0;
        for (const r of results) {
            if (r.type === 'title' && !r.isDupe) {
                await UserProfile.unlockTitle(myProfile.uid, r.name);
                myProfile.titles = myProfile.titles || [];
                myProfile.titles.push(r.name);
            } else if (r.type === 'char') {
                if (!r.isDupe) {
                    await UserProfile.unlockCharacter(myProfile.uid, r.name);
                    myProfile.unlockedCharacters = myProfile.unlockedCharacters || [];
                    myProfile.unlockedCharacters.push(r.name);
                } else {
                    const expVal = EXP_CONVERSION[r.rarity] || 30;
                    totalExpGained += expVal;
                    r.dupeTxt = `+${expVal} EXP`;
                }
            }
        }
        if (totalExpGained > 0) await UserProfile.gainExp(myProfile.uid, totalExpGained);

        await refreshProfile(myProfile.uid);
        // Update global notification dots
        if (typeof NotificationManager !== 'undefined') NotificationManager.refresh(myProfile);
        
        // [修正] 不再從 DOM 讀取已刪除的 innerHTML，改為直接觸發 selectPool 來還原按鈕狀態
        isAnimating = false;
        selectPool(activePoolId);

        showGachaModal(results, pool.id);

    } catch(e) {
        isAnimating = false;
        toggleUIButtons(false);
        // 還原按鈕透明度
        document.getElementById('btnPull1').style.opacity = "1";
        document.getElementById('btnPull10').style.opacity = "1";
        
        alert('抽獎發生錯誤: ' + e.message);
        console.error(e);
    }
}

// ── Animation: Cinematic Gacha Reveal ─────────────────────────────────────────
const GACHA_BOOK_COVERS = {
    general: { title: '一般\n獎池', subtitle: '全角色招募特刊' },
    science: { title: '科學\n獎池', subtitle: '科學角色招募特刊' },
    star: { title: '新星\n特選', subtitle: '新星角色招募特刊' },
    titles: { title: '皇民化\n運動', subtitle: '稱號獎池特刊' },
    evo: { title: '進化\n之光', subtitle: '神話／傳說特刊' }
};

function showGachaModal(results, poolId = activePoolId) {
    if (!results?.length) { isAnimating = false; toggleUIButtons(false); return; }
    const modal = document.getElementById('gachaAnimModal');
    const stage = document.getElementById('gachaStage');
    const container = document.getElementById('gachaResults');
    if (!modal || !stage || !container) { isAnimating = false; toggleUIButtons(false); return; }
    const previousFocus = gachaAnimState?.previousFocus || document.activeElement;
    const previousOverflow = gachaAnimState?.previousOverflow ?? document.body.style.overflow;
    gachaAnimState?.timeline.cancel();
    const rarityRank = { MYTHIC:5, LEGENDARY:4, EPIC:3, RARE:2, COMMON:1, SPECIAL:3 };
    const sorted = [...results].sort((a,b) => (rarityRank[a.rarity]||1) - (rarityRank[b.rarity]||1));
    gachaAnimState = { total: sorted.length, revealed: 0, opened: false, completed: false,
        phase: 'ready', current: -1, poolId, results: sorted, cards: [],
        timeline: new ComicMotion.Timeline(), previousFocus, previousOverflow };
    isAnimating = true;
    resetGachaFooter();
    container.innerHTML = '';
    container.classList.add('is-hidden');
    stage.className = 'gacha-stage';
    stage.innerHTML = buildGachaStageMarkup(sorted.length);
    const poolName = GACHA_POOLS.find(pool => pool.id === poolId)?.name || '招募獎池';
    const cover = GACHA_BOOK_COVERS[poolId] || { title: poolName, subtitle: '漫畫招募特刊' };
    stage.querySelector('.gacha-book-issue').textContent = poolName + ' / 漫畫招募特刊';
    stage.querySelector('.gacha-book-cover-label').textContent = 'NEON CARD / ' + poolName;
    stage.querySelector('.gacha-book-cover-title').textContent = cover.title;
    stage.querySelector('.gacha-book-cover-subtitle').textContent = cover.subtitle;
    document.getElementById('gachaAnimTitle').textContent = '命運，正在翻頁。';
    document.getElementById('gachaAnimHint').textContent = '漫畫書即將打開；翻頁時點一下，決定停在哪一頁。';
    document.getElementById('btnSkipAnim').textContent = '跳過演出 →';
    document.getElementById('btnRevealAll').style.visibility = 'hidden';
    document.getElementById('btnRevealAll').hidden = true;
    sorted.forEach((result, index) => {
        const card = createGachaCard(result, index);
        container.appendChild(card);
        gachaAnimState.cards.push(card);
    });
    modal.style.display = 'flex';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'gachaAnimTitle');
    document.getElementById('gachaAnimHint').setAttribute('aria-live', 'polite');
    document.body.style.overflow = 'hidden';
    modal.onkeydown = trapGachaFocus;
    stage.querySelector('.gacha-book-hit').addEventListener('click', stopGachaPage);
    document.getElementById('btnSkipAnim').focus();
    beginGachaReveal();
}

function trapGachaFocus(event) {
    if (event.key !== 'Tab') return;
    const controls = [...event.currentTarget.querySelectorAll('button, [tabindex="0"]')]
        .filter(el => !el.disabled && getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
}

function buildGachaStageMarkup(total) {
    return '<div class="gacha-book-scene">' +
        '<div class="gacha-book-rays" aria-hidden="true"></div>' +
        '<span class="gacha-book-issue"></span>' +
        '<span class="gacha-book-count">第 1 / ' + total + ' 張</span>' +
        '<button type="button" class="gacha-book-hit" aria-label="翻頁時點擊，讓漫畫停在這一頁">' +
        '<span class="gacha-book" aria-hidden="true">' +
        '<span class="gacha-book-cover"><small class="gacha-book-cover-label"></small><strong class="gacha-book-cover-title"></strong><em class="gacha-book-cover-subtitle"></em></span>' +
        '<span class="gacha-book-spread"><span class="gacha-book-left gacha-manga-page">' +
        '<span class="gacha-manga-panel gacha-panel-portrait"></span><span class="gacha-manga-panel gacha-panel-impact"></span></span>' +
        '<span class="gacha-book-right gacha-manga-page"><small class="gacha-page-folio">第 <span class="gacha-page-number">???</span> 頁</small>' +
        '<span class="gacha-manga-panel gacha-panel-action"></span><span class="gacha-manga-panel gacha-panel-portrait"></span></span></span>' +
        '<span class="gacha-book-leaf leaf-one"><span class="gacha-leaf-face gacha-leaf-front"><span class="gacha-manga-panel gacha-panel-action"></span><span class="gacha-manga-panel gacha-panel-impact"></span></span><span class="gacha-leaf-face gacha-leaf-back"><span class="gacha-manga-panel gacha-panel-portrait"></span><span class="gacha-manga-panel gacha-panel-impact"></span></span></span>' +
        '<span class="gacha-book-leaf leaf-two"><span class="gacha-leaf-face gacha-leaf-front"><span class="gacha-manga-panel gacha-panel-portrait"></span><span class="gacha-manga-panel gacha-panel-action"></span></span><span class="gacha-leaf-face gacha-leaf-back"><span class="gacha-manga-panel gacha-panel-impact"></span><span class="gacha-manga-panel gacha-panel-portrait"></span></span></span>' +
        '<span class="gacha-book-leaf leaf-three"><span class="gacha-leaf-face gacha-leaf-front"><span class="gacha-manga-panel gacha-panel-impact"></span><span class="gacha-manga-panel gacha-panel-portrait"></span></span><span class="gacha-leaf-face gacha-leaf-back"><span class="gacha-manga-panel gacha-panel-action"></span><span class="gacha-manga-panel gacha-panel-impact"></span></span></span>' +
        '<span class="gacha-book-spine"></span></span></button>' +
        '<div class="gacha-flying-card" aria-hidden="true"><small class="gacha-fly-rarity"></small><div class="gacha-fly-art"></div><strong class="gacha-fly-name"></strong><span class="gacha-fly-status"></span></div>' +
        '<span class="gacha-book-sfx" aria-hidden="true">啪！</span>' +
        '<span class="gacha-book-instruction">點擊漫畫書或按 Enter，停在這一頁</span>' +
        '<div class="gacha-book-progress"><span></span></div></div>';
}

function getGachaCharacter(reward) {
    if (reward.type !== 'char') return null;
    const roster = typeof allCharacters !== 'undefined' ? allCharacters : [];
    return roster.find(character => character.name === reward.name) || null;
}

function getGachaArtwork(reward) {
    const character = getGachaCharacter(reward);
    return character ? window.CharacterArt?.render(character.id) || '' : '';
}

function escapeGachaText(value) {
    return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

function createGachaCard(r, idx) {
    const info = RARITY_INFO[r.rarity] || RARITY_INFO.COMMON;
    const rarityLabel = r.type === 'title' ? '稱號' : info.label;
    const character = getGachaCharacter(r), artwork = getGachaArtwork(r);
    const stat = value => value && typeof value === 'object' ? value.min + '–' + value.max : value;
    const el = document.createElement('div');
    el.className = 'gc-card';
    el.dataset.rarity = r.rarity;
    el.dataset.rewardType = r.type;
    el.dataset.resultLabel = info.label + ' ' + r.name + (r.isDupe ? '，重複獎勵' : '，新獲得');
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', '揭曉第 ' + (idx + 1) + ' 張卡牌');
    el.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); revealGachaCard(el); }
    });

    // Random slight tilt for comic feel
    const tilt = (Math.random() * 6 - 3).toFixed(1);

    const dupeText = r.type === 'char'
        ? `+${EXP_CONVERSION[r.rarity] || 30} EXP`
        : '重複';

    el.style.cssText = `
        --card-color: ${info.color};
        --tilt: ${tilt}deg;
        animation-delay: ${idx * 0.065}s;
    `;

    el.innerHTML = `
        <div class="gc-card-inner" aria-hidden="true">
            <div class="gc-card-back" style="border-color:${info.color}">
                <div class="gc-card-back-pattern"></div>
                <div class="gc-card-back-icon">?</div>
                <div class="gc-card-back-label">NEON / CARD</div>
            </div>
            <div class="gc-card-front">
                <div class="gc-rarity-band">${rarityLabel}</div>
                ${artwork ? '<div class="gc-art">' + artwork + '</div>' : '<div class="gc-icon">' + (r.type === 'title' ? '🎖️' : '🃏') + '</div>'}
                <div class="gc-name">${escapeGachaText(r.name)}</div>
                ${character ? '<div class="gc-stats"><span>HP <b>' + escapeGachaText(stat(character.hp)) + '</b></span><span>ATK <b>' + escapeGachaText(stat(character.atk)) + '</b></span></div>' : ''}
                <div class="gc-status ${r.isDupe ? 'is-dupe' : 'is-new'}">
                    ${r.isDupe ? dupeText : '✦ NEW ✦'}
                </div>
            </div>
        </div>`;

    el.addEventListener('click', () => revealGachaCard(el));
    return el;
}

function beginGachaReveal() {
    const state = gachaAnimState;
    if (!state || state.phase !== 'ready') return;
    state.phase = 'intro';
    document.getElementById('gachaStage').className = 'gacha-stage phase-intro';
    state.timeline.after(650, startNextGachaPage);
}

function startNextGachaPage() {
    const state = gachaAnimState;
    if (!state || state.opened) return;
    state.current++;
    if (state.current >= state.total) { showGachaCards(); return; }
    state.phase = 'flipping';
    const stage = document.getElementById('gachaStage');
    stage.className = 'gacha-stage phase-flipping';
    stage.querySelector('.gacha-book-count').textContent = '第 ' + (state.current + 1) + ' / ' + state.total + ' 張';
    stage.querySelector('.gacha-page-number').textContent = '???';
    stage.querySelector('.gacha-book-progress span').style.width = (state.revealed / state.total * 100) + '%';
    document.getElementById('gachaAnimHint').textContent = '快速翻頁中！點擊漫畫書，讓它停下。';
    state.timeline.after(1600, stopGachaPage);
}

function stopGachaPage() {
    const state = gachaAnimState;
    if (!state || state.phase !== 'flipping') return;
    state.timeline.cancel();
    state.timeline = new ComicMotion.Timeline();
    state.phase = 'land';
    const stage = document.getElementById('gachaStage');
    const result = state.results[state.current];
    const info = RARITY_INFO[result.rarity] || RARITY_INFO.COMMON;
    stage.className = 'gacha-stage phase-land';
    stage.querySelector('.gacha-page-number').textContent = String(12 + Math.floor(Math.random() * 189));
    stage.querySelector('.gacha-flying-card').style.setProperty('--fly-accent', info.color);
    stage.querySelector('.gacha-fly-rarity').textContent = result.type === 'title' ? '稱號' : info.label;
    stage.querySelector('.gacha-fly-art').innerHTML = getGachaArtwork(result);
    stage.querySelector('.gacha-fly-name').textContent = result.name;
    stage.querySelector('.gacha-fly-status').textContent = result.isDupe ? (result.dupeTxt || '重複獎勵') : '✦ NEW ✦';
    document.getElementById('gachaAnimHint').textContent = '停在第 ' + stage.querySelector('.gacha-page-number').textContent + ' 頁！';
    triggerHaptic('Light');
    state.timeline.after(280, () => {
        if (gachaAnimState !== state) return;
        state.phase = 'eject';
        stage.className = 'gacha-stage phase-eject';
        document.getElementById('gachaAnimHint').textContent = result.name + ' 從漫畫裡飛出！';
        triggerHaptic(['MYTHIC', 'LEGENDARY'].includes(result.rarity) ? 'Heavy' : 'Light');
    });
    state.timeline.after(1500, () => {
        if (gachaAnimState !== state) return;
        const card = state.cards[state.current];
        card.classList.add('revealed');
        card.setAttribute('aria-label', card.dataset.resultLabel);
        state.revealed++;
        startNextGachaPage();
    });
}

function showGachaCards(immediate = false) {
    const state = gachaAnimState;
    if (!state || state.opened) return;
    state.timeline.cancel();
    state.timeline = new ComicMotion.Timeline();
    state.opened = true;
    state.phase = 'cards';
    document.getElementById('gachaStage').classList.add('is-hidden');
    document.getElementById('gachaResults').classList.remove('is-hidden');
    document.getElementById('gachaAnimTitle').textContent = '你的新篇章。';
    document.getElementById('gachaAnimHint').textContent = '逐張揭曉中，也可以點擊卡牌或立即翻開全部。';
    document.getElementById('btnSkipAnim').textContent = '立即揭曉全部 →';
    document.getElementById('btnRevealAll').style.visibility = 'visible';
    document.getElementById('btnRevealAll').hidden = false;
    if (state.revealed === state.total) {
        state.timeline.after(500, markGachaComplete);
    } else {
        let delay = immediate ? 0 : 500;
        state.cards.forEach(card => {
            if (!card.classList.contains('revealed')) {
                state.timeline.after(delay, () => revealGachaCard(card));
                delay += immediate ? 0 : ['MYTHIC','LEGENDARY'].includes(card.dataset.rarity) ? 1050 : 650;
            }
        });
    }
}

function revealGachaCard(cardEl) {
    const state = gachaAnimState;
    if (!state || !state.opened || !state.cards.includes(cardEl) || cardEl.classList.contains('revealed')) return;
    const info = RARITY_INFO[cardEl.dataset.rarity] || RARITY_INFO.COMMON;
    const isDupe = cardEl.querySelector('.gc-status.is-dupe') !== null;
    cardEl.classList.add('revealed');
    cardEl.setAttribute('aria-label', cardEl.dataset.resultLabel);
    state.revealed++;
    spawnComicPop(cardEl, info, isDupe, cardEl.dataset.rarity);
    triggerHaptic(['MYTHIC', 'LEGENDARY'].includes(cardEl.dataset.rarity) ? 'Heavy' : 'Light');
    document.getElementById('gachaAnimHint').textContent = '已揭曉 ' + state.revealed + ' / ' + state.total + ' 張';
    if (state.revealed === state.total) state.timeline.after(700, markGachaComplete);
}

function spawnComicPop(cardEl, info, isDupe, rarity) {
    const rect = cardEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 3;

    // Comic pop bubble
    const bubble = document.createElement('div');
    bubble.className = 'comic-pop-bubble';
    if (isDupe) {
        bubble.classList.add('is-dupe');
        bubble.textContent = cardEl.dataset.rewardType === 'title' ? '重複稱號' : `+${EXP_CONVERSION[rarity] || 30} EXP`;
    } else if (['MYTHIC', 'LEGENDARY'].includes(rarity)) {
        bubble.classList.add('is-mythic');
        bubble.textContent = rarity === 'MYTHIC' ? '\u795e\u8a71\u51fa\u73fe!!' : '\u50b3\u8aaa\u964d\u81e8!!';
    } else {
        bubble.classList.add('is-new');
        bubble.textContent = 'NEW!!';
    }
    bubble.style.cssText = `left:${cx}px; top:${cy - 30}px; transform: translateX(-50%);`;
    document.body.appendChild(bubble);
    setTimeout(() => bubble.remove(), 1350);

    // Speed lines burst (replaces old particle orbs)
    const lineCount = ['MYTHIC', 'LEGENDARY'].includes(rarity) ? 10 : 6;
    for (let i = 0; i < lineCount; i++) {
        const angle = (i / lineCount) * 360;
        const line = document.createElement('div');
        const dist = 50 + Math.random() * (['MYTHIC', 'LEGENDARY'].includes(rarity) ? 70 : 40);
        line.style.cssText = `
            position:fixed;
            left:${cx}px; top:${cy}px;
            width:${18 + Math.random()*24}px; height:3px;
            background:${info.color};
            border: 1px solid #0A0A0A;
            transform-origin: left center;
            transform: rotate(${angle}deg);
            pointer-events:none; z-index:99999;
            --ddx:${Math.cos(angle * Math.PI/180) * dist}px;
            animation: comicLineFly 0.4s ease-out forwards;
            animation-delay: ${i * 0.03}s;`;
        document.body.appendChild(line);
        setTimeout(() => line.remove(), 550);
    }

    // Shake card on rare reveal
    if (['MYTHIC', 'LEGENDARY'].includes(rarity)) {
        cardEl.classList.add('shake-anim');
        setTimeout(() => cardEl.classList.remove('shake-anim'), 400);
    }
}

function revealAll() {
    const state = gachaAnimState;
    if (!state || state.completed) return;
    if (!state.opened) { showGachaCards(true); return; }
    // Repeated clicks are idempotent; existing reveal timers remain session-owned.
    state.cards.forEach(revealGachaCard);
}

function markGachaComplete() {
    if (!gachaAnimState || gachaAnimState.completed || gachaAnimState.revealed !== gachaAnimState.total) return;
    gachaAnimState.completed = true;
    gachaAnimState.phase = 'complete';
    const btn = document.getElementById('btnSkipAnim');
    btn.textContent = '完成 · 返回補給站';
    btn.classList.add('is-done');
    document.getElementById('btnRevealAll').style.visibility = 'hidden';
    document.getElementById('btnRevealAll').hidden = true;
    document.getElementById('gachaAnimHint').textContent = '全部 ' + gachaAnimState.total + ' 項獎勵已加入收藏。';
}

function resetGachaFooter() {
    const btn = document.getElementById('btnSkipAnim');
    if (!btn) return;
    btn.classList.remove('is-done');
    btn.style.cssText = '';
}

function closeGachaModal() {
    const state = gachaAnimState;
    state?.timeline.cancel();
    const modal = document.getElementById('gachaAnimModal');
    if (modal) { modal.style.display = 'none'; modal.onkeydown = null; }
    document.body.style.overflow = state?.previousOverflow ?? '';
    gachaAnimState = null;
    isAnimating = false;
    toggleUIButtons(false);
    state?.previousFocus?.focus();
}

function skipAnim() {
    if (!gachaAnimState) return;
    if (!gachaAnimState.opened) { showGachaCards(true); return; }
    if (!gachaAnimState.completed) { revealAll(); return; }
    closeGachaModal();
    selectPool(activePoolId);
}

window.addEventListener('pagehide', () => {
    gachaAnimState?.timeline.cancel();
});

function triggerHaptic(style = 'Light') {
    try {
        const haptics = window.Capacitor?.Plugins?.Haptics;
        if (!haptics || !haptics.impact) return;
        haptics.impact({ style: String(style).toUpperCase() });
    } catch (e) {
        // Haptics are optional and only available in native builds.
    }
}
