(function (root, factory) {
    const data = factory();
    if (typeof module === 'object' && module.exports) module.exports = data;
    else root.TreasureData = data;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
    const amounts = [[50,80,100],[80,100,150],[100,150,200],[150,200,300],[200,300,400],
        [250,400,600],[300,500,800],[400,650,1000],[500,800,1200],[600,1000,1500],
        [700,1200,1800],[800,1400,2000],[900,1600,2200],[1000,1800,2500],[1200,2000,3000]];
    const items = [
        ['double','雙倍錢袋',22,'active','下一張錢牌 ×2；道具牌不消耗。'],
        ['magnet','聚寶磁鐵',18,'active','下一張安全牌額外獲得該回合中錢袋金額。'],
        ['coupon','八折券',14,'shop','購物累計原價打八折，整趟最多折抵500；不因拆單重置。'],
        ['recycle','回收袋',12,'shop','喊停時可回收其他未使用道具，每件100、整趟最多300。'],
        ['cat','招財貓',10,'active','接下來三張錢牌各 +30%；道具牌不消耗次數。'],
        ['map','藏寶圖',7,'passive','從下回合起安全通過三回合 +2,000；同時只追蹤一張。'],
        ['glove','貪婪手套',5,'active','本輪依序選兩張不同牌，錢牌各 ×2；任一炸彈立即失去全部。'],
        ['dice','鍊金骰',4,'active','消耗自己與另一件未使用道具，重抽兩件；不產出鍊金骰。'],
        ['contract','豪賭契約',3,'active','持有至少300可用，金錢立即 ×2；必須再完成一回合。'],
        ['lens','透視鏡',2,'active','選牌前公開本輪三張牌，仍只選一張；每趟最多取得一次。'],
        ['pass','黑市通行證',2,'shop','一份指定稀有度隨機角色商品，抽兩名不同角色再選一名。'],
        ['check','空白支票',1,'active','持有至少500可用；再安全通過三回合後，當時金錢 ×3。']
    ].map(([id,name,weight,kind,desc]) => ({id,name,weight,kind,desc}));
    const products = [
        {id:'common',name:'隨機一般角色 ×1',price:500,rarity:'COMMON'},
        {id:'normal',name:'普通抽獎券 ×1',price:1000,item:'drawNormal'},
        {id:'rare',name:'隨機稀有角色 ×1',price:1500,rarity:'RARE'},
        {id:'premium',name:'高級抽獎券 ×1',price:2000,item:'drawPremium'},
        {id:'epic',name:'隨機史詩角色 ×1',price:3500,rarity:'EPIC'},
        {id:'legendary',name:'隨機傳說角色 ×1',price:7000,rarity:'LEGENDARY'},
        {id:'special',name:'特殊抽獎券 ×1',price:9000,item:'drawSpecial'},
        {id:'mythic',name:'隨機神話角色 ×1',price:15000,rarity:'MYTHIC'},
        {id:'selector',name:'角色自選券 ×1',price:100000,item:'characterSelect'}
    ];
    return {amounts,items,products, moneyChance:92,bagWeights:[70,25,5],
        rarityNames:{COMMON:'一般',RARE:'稀有',EPIC:'史詩',LEGENDARY:'傳說',MYTHIC:'神話'},
        duplicateExp:{COMMON:30,RARE:75,EPIC:115,LEGENDARY:180,MYTHIC:280},
        amount(round) { return amounts[Math.min(15,Math.max(1,round))-1]; }};
});
