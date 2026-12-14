/* Deterministic domain model. The local adapter owns RNG, persistence and transactions. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('../data/treasureData.js'));
    else root.TreasureMode=factory(root.TreasureData);
})(typeof globalThis!=='undefined'?globalThis:this,function(Data){
'use strict';
const clone = value => structuredClone(value);
const ensure = (condition, message) => { if (!condition) throw new Error(message); };
const money = value => { ensure(Number.isSafeInteger(value) && value >= 0, '金額超出整數精度'); return value; };
function weighted(entries, rng) {
    const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
    const value = rng();
    ensure(value >= 0 && value < 1, '亂數必須介於0（含）與1（不含）');
    let roll = value * total;
    for (const entry of entries) { if (roll < entry.weight) return entry.id; roll -= entry.weight; }
    return entries.at(-1).id;
}
function drawItem(lensObtained, rng, alchemy = false) {
    return weighted(Data.items.filter(item => !alchemy || item.id !== 'dice').map(item => ({
        id:item.id, weight:item.id === 'lens' && lensObtained ? 0 : item.weight + (item.id === 'double' && lensObtained ? 2 : 0)
    })).filter(item => item.weight > 0), rng);
}
function createRound(run, rng) {
    const bomb = Math.floor(rng() * 3);
    const cards = Array.from({length:3}, (_,index) => {
        if (index === bomb) return {type:'bomb'};
        if (rng() * 100 >= Data.moneyChance) {
            const item=drawItem(run.lensObtained,rng);
            // User-confirmed cap branch is committed alongside the original result, before any selection.
            return item === 'lens' ? {type:'item',item,cappedItem:'double'} : {type:'item',item};
        }
        const size = Number(weighted(Data.bagWeights.map((weight,id)=>({id,weight})),rng));
        return {type:'money',size,amount:Data.amount(run.round)[size]};
    });
    return {cards,selected:[],revealed:false,glove:false,usedActive:false};
}
function newDocument() {
    return {schema:1,revision:0,nextRun:1,run:null,profile:{uid:'treasure-preview',displayName:'尋寶試玩員',
        inventory:{money:0,landDeed:0,drawNormal:0,drawPremium:0,drawSpecial:0,characterSelect:0},
        unlockedCharacters:['戰士'],exp:0,level:0},receipts:{}};
}
function gainItem(run, id) {
    // Both conditional outcomes are fixed before selection: a second lens becomes double, without RNG.
    if (id === 'lens' && run.lensObtained) id = 'double';
    if (id === 'lens') run.lensObtained = true;
    const item = {uid:run.nextItem++,id,acquired:run.round};
    run.items.push(item);
    return item;
}
function eligible(run, item) { return item.acquired < run.round; }
function eligibleItems(run,id) { return run.items.filter(item => item.id === id && eligible(run,item)); }
function removeItem(run, uid) { run.items = run.items.filter(item => item.uid !== uid); }
function armMap(run) {
    if (run.effects.map) return;
    const item = eligibleItems(run,'map')[0];
    if (item) { removeItem(run,item.uid); run.effects.map = 3; }
}
function grantCharacter(profile, card) {
    const duplicate = profile.unlockedCharacters.includes(card.name);
    const exp = duplicate ? Data.duplicateExp[card.rarity] : 0;
    if (!duplicate) profile.unlockedCharacters.push(card.name);
    else {
        profile.exp += exp;
        const thresholds = [10,40,80,150,250,380,570,700,870,1070,1300,1600,1950,2350,2800,3300,3900,4600,5400,6300,7000,8000,9000,10000,11000,12000];
        while (profile.exp >= (thresholds[profile.level] ?? 12000 + (profile.level-25)*1000)) profile.level++;
    }
    return {name:card.name,rarity:card.rarity,duplicate,exp};
}
function pool(characters, rarity) { return characters.filter(card => Object.hasOwn(Data.rarityNames,card.rarity) && (!rarity || card.rarity === rarity)); }
function price(run, product) {
    const total = run.shopTotal + product.price;
    const discountTotal = run.discount ? Math.min(500,Math.floor(total / 5)) : 0;
    return {cost:product.price - (discountTotal-run.discountUsed),discount:discountTotal-run.discountUsed,total,discountTotal};
}
function finishRound(run) {
    let bonus = 0;
    if (run.effects.map && --run.effects.map === 0) { bonus = 2000; run.money = money(run.money+bonus); }
    if (run.effects.contract) run.effects.contract--;
    let tripled = false;
    if (run.effects.check && --run.effects.check === 0) { run.money = money(run.money*3); tripled = true; }
    run.phase = 'decision';
    return {mapBonus:bonus,tripled};
}
function clearRun(run, phase) {
    run.money = 0; run.items = []; run.effects = {}; run.phase = phase;
}
function transition(source, action, context) {
    const doc = clone(source), rng = context.rng, characters = context.characters;
    let run = doc.run, result = {};
    if (action.type === 'start') {
        ensure(!run || ['bomb','left'].includes(run.phase), '請先結束或放棄目前這一趟');
        run = doc.run = {id:doc.nextRun++,round:1,money:0,phase:'picking',items:[],nextItem:1,
            effects:{},lensObtained:false,shopTotal:0,discountUsed:0,recycled:0,pending:null};
        run.board = createRound(run,rng);
    } else if (action.type === 'redeem') {
        ensure(doc.profile.inventory.characterSelect > 0, '沒有角色自選券');
        const card = pool(characters).find(card=>card.id === action.character);
        ensure(card, '角色不在自選範圍');
        doc.profile.inventory.characterSelect--;
        result.reward = grantCharacter(doc.profile,card);
    } else {
        ensure(run, '尚未開始尋寶');
        if (action.type === 'continue') {
            ensure(run.phase === 'decision', '目前不能繼續');
            run.round++; run.phase = 'picking'; armMap(run); run.board = createRound(run,rng);
        } else if (action.type === 'use') {
            ensure(run.phase === 'picking' && !run.board.selected.length && !run.board.usedActive, '每回合選牌前最多使用一件主動道具');
            const item = run.items.find(item=>item.uid === action.item);
            ensure(item && eligible(run,item), '道具最早下回合才能使用');
            const definition = Data.items.find(def=>def.id === item.id);
            ensure(definition.kind === 'active', '這件道具不需要主動使用');
            const id = item.id;
            ensure(!run.effects[id], '相同效果不能疊加');
            if (id === 'contract') ensure(run.money >= 300, '豪賭契約至少需要300');
            if (id === 'check') ensure(run.money >= 500, '空白支票至少需要500');
            if (id === 'dice') {
                const other = run.items.find(other=>other.uid === action.other && other.uid !== item.uid && eligible(run,other));
                ensure(other, '請選擇另一件可使用的未使用道具');
                removeItem(run,other.uid);
                result.items = [];
                for (let i=0;i<2;i++) result.items.push(gainItem(run,drawItem(run.lensObtained,rng,true)).id);
            } else if (id === 'glove') run.board.glove = true;
            else if (id === 'lens') run.board.revealed = true;
            else if (id === 'contract') { run.money = money(run.money*2); run.effects.contract = 1; }
            else if (id === 'check') run.effects.check = 3;
            else run.effects[id] = id === 'cat' ? 3 : 1;
            removeItem(run,item.uid); run.board.usedActive = true; result.used = id;
        } else if (action.type === 'pick') {
            ensure(run.phase === 'picking', '目前不能選牌');
            const index = action.index;
            ensure(Number.isInteger(index) && index >= 0 && index < 3 && !run.board.selected.includes(index), '請選另一張牌');
            run.board.selected.push(index);
            const card = clone(run.board.cards[index]); result.card = card;
            if (card.type === 'bomb') { result.lost = run.money; clearRun(run,'bomb'); }
            else {
                let gained = 0;
                if (card.type === 'money') {
                    const multiplier = (run.effects.double ? 2 : 1) * (run.board.glove ? 2 : 1);
                    gained = Math.floor(card.amount * multiplier * (run.effects.cat ? 130 : 100) / 100);
                    delete run.effects.double;
                    if (run.effects.cat) run.effects.cat--;
                } else {
                    const resolved = card.item === 'lens' && run.lensObtained ? card.cappedItem || 'double' : card.item;
                    const item = gainItem(run,resolved); card.item = item.id;
                    run.board.claimedItems ||= {}; run.board.claimedItems[index] = item.id;
                }
                if (run.effects.magnet) { result.magnet = Data.amount(run.round)[1]; gained += result.magnet; delete run.effects.magnet; }
                run.money = money(run.money+gained); result.gained = gained;
                if (run.board.selected.length === (run.board.glove ? 2 : 1)) Object.assign(result,finishRound(run));
            }
        } else if (action.type === 'stop') {
            const betweenRounds=run.phase === 'picking' && run.round > 1 && run.board.selected.length === 0 && !run.board.glove;
            ensure((run.phase === 'decision' || betweenRounds) && !run.effects.contract && !run.effects.check, '必須安全完成強制挑戰才能喊停');
            run.phase = 'shop'; delete run.effects.map;
            run.discount = eligibleItems(run,'coupon').length > 0;
            run.canRecycle = eligibleItems(run,'recycle').length > 0;
            // Shop entitlements are consumed once. Extra copies remain unused and recyclable.
            for (const id of ['coupon','recycle']) { const item=eligibleItems(run,id)[0]; if(item) removeItem(run,item.uid); }
        } else if (action.type === 'recycle') {
            ensure(run.phase === 'shop' && run.canRecycle && !run.pending, '只能在喊停後回收；請先完成黑市選擇');
            ensure(Array.isArray(action.items) && action.items.length > 0, '請選擇回收道具');
            const ids = [...new Set(action.items)];
            ensure(ids.length === action.items.length && run.recycled + ids.length*100 <= 300, '整趟最多回收300');
            ensure(ids.every(uid=>run.items.some(item=>item.uid === uid && item.id !== 'recycle')), '回收袋本身或已使用道具不能回收');
            ids.forEach(uid=>removeItem(run,uid)); run.recycled += ids.length*100; run.money = money(run.money+ids.length*100);
            result.recycled = ids.length*100;
        } else if (action.type === 'buy') {
            ensure(run.phase === 'shop' && !run.pending, '喊停後才能購物；請先選完黑市角色');
            const product = Data.products.find(product=>product.id === action.product);
            ensure(product, '未知商品'); const quote = price(run,product);
            ensure(run.money >= quote.cost, '本趟金額不足');
            let candidates;
            if (product.rarity) { candidates=pool(characters,product.rarity); ensure(candidates.length > 0, '指定稀有度獎池為空'); }
            const pass = action.pass && eligibleItems(run,'pass')[0];
            if (action.pass) ensure(product.rarity && pass && candidates.length >= 2, '黑市通行證只能用於指定稀有度角色商品');
            run.money -= quote.cost; run.shopTotal = quote.total; run.discountUsed = quote.discountTotal;
            if (product.item) {
                doc.profile.inventory[product.item] = (doc.profile.inventory[product.item]||0)+1;
                result.reward = {item:product.item,name:product.name};
            } else {
                const first = candidates[Math.floor(rng()*candidates.length)];
                if (pass) {
                    const rest = candidates.filter(card=>card.id !== first.id);
                    const second = rest[Math.floor(rng()*rest.length)];
                    removeItem(run,pass.uid); run.pending = [first.id,second.id]; result.pending = run.pending;
                } else result.reward = grantCharacter(doc.profile,first);
            }
            result.cost = quote.cost;
        } else if (action.type === 'choose') {
            ensure(run.phase === 'shop' && run.pending?.includes(action.character), '請從本次黑市候選選一名');
            result.reward = grantCharacter(doc.profile,characters.find(card=>card.id === action.character)); run.pending = null;
        } else if (action.type === 'leave') {
            ensure(!run.pending, '請先選擇黑市角色，完成已扣款商品');
            clearRun(run,'left');
        } else throw new Error('未知操作');
    }
    doc.revision++;
    return {doc,result};
}
function view(doc) {
    const output = clone(doc); delete output.receipts; delete output.nextRun;
    const run = output.run;
    if (run) {
        run.board.cards = run.board.cards.map((card,index) => {
            if (!(run.board.revealed || run.board.selected.includes(index) || ['decision','shop','bomb','left'].includes(run.phase))) return {type:'hidden'};
            if (card.type === 'item') {
                const claimed=run.board.claimedItems?.[index];
                card.item = claimed || (card.item === 'lens' && run.lensObtained ? card.cappedItem || 'double' : card.item);
            }
            return card;
        });
        run.quotes = Object.fromEntries(Data.products.map(product=>[product.id,price(run,product)]));
    }
    return output;
}
return {newDocument,transition,view,weighted,drawItem,createRound,grantCharacter,pool,price,Data};
});
