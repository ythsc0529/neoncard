/* Every named action owns its own stage and motion. Only scheduling is shared. */
(function (global) {
    const motion = global.SignatureMotion;
    if (!motion) return;
    const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
    // Duration, first reveal, action, and final reveal: paced to each action's own beats.
    const beats = {
        v10Erosion:[4100,240,1250,2380], v10ZhouPassive:[3900,160,1050,2220],
        v10ZhouCall:[4200,210,1190,2510], v10ZhouDraw:[4400,220,1380,2650],
        v10ZhouDouble:[3400,180,750,1560], v10Royal:[4100,250,1250,2390],
        v10Snipe:[4450,350,1660,2850], v10ChefCook:[3500,150,850,1910],
        v10ChefServe:[3100,120,650,1490], v10IceLast:[3900,240,1060,2200],
        v10BeakerBurn:[3750,220,900,2070], v10PhoenixRise:[4550,300,1450,2730],
        v10PhoenixFlame:[3550,180,870,1880], v10PhoenixDive:[3600,190,970,2030],
        v10PhoenixAge:[3500,220,990,1850], v10TeaDraw:[3900,180,1010,2220],
        v10EraseSilence:[3500,180,770,1740], v10FistPassive:[4100,250,1310,2330],
        v10FistPunch:[2700,100,520,1230], v10FistGuard:[2850,100,570,1300],
        v10FistSuper:[3100,100,650,1500], v10GalileoFar:[3700,210,1120,2110],
        v10SunStorm:[4000,230,1160,2400], v10SunFlare:[3600,240,1060,2080],
        v10Steal:[4200,260,1440,2480], v10Orange:[4300,230,1390,2700],
        v10LiDrink:[3900,180,1070,2210], v10LiPoem:[4250,270,1450,2580],
        v10LiReturn:[4050,270,1250,2370], v10LiPassive:[4300,290,1400,2650],
        v10Cigarette:[3650,230,990,2050], v10Curry:[3900,180,1250,2300],
        v10MonaSacrifice:[4450,320,1510,2800], v10OppenPlan:[4000,280,1090,2400],
        v10OppenDevelop:[3550,210,930,1960], v10OppenEnergy:[3900,260,1120,2200],
        v10OppenDeath:[4650,360,1590,2940], v10Eggplant:[4050,220,1340,2460]
    };
    const registry = [];
    const add = (kind, title, description, sample, artwork, result) => {
        registry.push({ kind, title, description, data: sample, group: 'character' });
        const [duration, first, action, reveal] = beats[kind];
        motion.scenes[kind] = {
            character: true, duration, cues: [[first, 1], [action, 2], [reveal, 3]],
            markup: given => {
                const supplied = Object.fromEntries(Object.entries(given || {}).filter(([, value]) => value !== undefined));
                const data = { target:'對手', name:'新牌', result:'', plan:1, ...sample, ...supplied };
                return `<div class="v10-stage v10-${kind}${/失敗|落空|未命中/.test(data.result) ? ' v10-failed' : ''}${kind === 'v10OppenPlan' && data.plan < 8 ? ' v10-locked' : ''}">
                    <div class="v10-noise"></div><div class="v10-head"><small>NEON CARD / SIGNATURE</small><strong>${e(title)}</strong></div>
                    ${artwork(data)}<div class="v10-verdict"><small>RESULT / ${e(title)}</small><strong>${e(typeof result === 'function' ? result(data) : result)}</strong></div>
                </div>`;
            }
        };
    };
    add('v10Erosion','不死者・侵蝕','墓土裂開，侵蝕根鬚攀上敵牌，兩格血條被吞沒。',{target:'赫特'},d=>`
        <div class="er-grave">✝<small>不死者</small></div><div class="er-crack"></div><div class="er-root root-a"></div><div class="er-root root-b"></div>
        <div class="er-victim">${e(d.target)}<div class="er-health"><i></i><i></i><i></i><i></i><i></i></div></div><div class="er-stain">侵蝕</div>`, '每回合扣 10% 當前 HP・持續 2 回合');
    add('v10ZhouPassive','周瑜・既生瑜何生亮','羽扇展開，兩片兵法屏風分別撥開攻擊並擋下傷害。',{},()=>`
        <div class="zhou-fan"><i></i><i></i><i></i><i></i></div><div class="zhou-arrow">➤</div><div class="zhou-screen screen-a">閃</div><div class="zhou-screen screen-b">減</div><div class="zhou-swipe">咻！</div>`, '閃避 15%・減傷 15%');
    add('v10ZhouCall','周瑜・呼喚','軍令卷軸拍下，烽火點燃，黃蓋乘戰船衝入備戰區。',{name:'黃蓋'},d=>`
        <div class="call-scroll">軍令<br><b>黃蓋</b></div><div class="call-beacon">烽火<i></i></div><div class="call-water"></div><div class="call-boat"><span>◢</span><b>${e(d.name)}</b></div>`,d=>`${d.name} 加入備戰區`);
    add('v10ZhouDraw','周瑜・妙計','棋子落下揭開暗格，真實抽到的角色牌翻起。',{name:'趙雲'},d=>`
        <div class="draw-board"><i></i><i></i><i></i><i></i></div><div class="draw-stone">●</div><div class="draw-flap"></div><div class="draw-card"><small>妙計揭牌</small><b>${e(d.name)}</b></div>`,d=>d.name === '未抽到牌' ? d.name : `抽到 ${d.name}`);
    add('v10ZhouDouble','周瑜・聰明過人','雙策分列兩側，同時合攏壓成巨大的二倍軍印。',{},()=>`
        <div class="double-plan plan-a">上策</div><div class="double-plan plan-b">奇襲</div><div class="double-axis"></div><div class="double-seal">×2</div>`, '下次造成的傷害 ×2');
    add('v10Royal','英國紳士・皇室','王冠降在盾徽上，來襲傷害碎成金雨注入生命杯。',{},()=>`
        <div class="royal-crown">♛</div><div class="royal-crest">ROYAL<br>GUARD</div><div class="royal-hit">➤</div><div class="royal-gold"><i></i><i></i><i></i></div><div class="royal-chalice">HP<br>↑</div>`, '下一次免疫傷害・其中 80% 轉為最大生命');
    add('v10Snipe','赫特・狙擊','鏡片收焦、十字線穩住，子彈穿過畫格命中標靶。',{target:'對手'},d=>`
        <div class="snipe-mask"></div><div class="snipe-reticle"><i></i><b>+</b></div><div class="snipe-breath">屏息</div><div class="snipe-bullet"></div><div class="snipe-target">${e(d.target)}</div><div class="snipe-hit">砰！</div>`, '狙擊・50 傷害');
    add('v10ChefCook','廚師・煮','爐火點燃，鍋蓋掀起，蒸氣聚成一份食物。',{},()=>`
        <div class="cook-stove"><i></i><i></i><i></i></div><div class="cook-pot"></div><div class="cook-lid"></div><div class="cook-steam">♨</div><div class="cook-food">食物 +1</div>`, '食物資源 +1');
    add('v10ChefServe','廚師・吃我的食物啦','餐盤在托盤上蓄力，食物一口氣飛向敵方餐桌。',{target:'對手'},d=>`
        <div class="serve-tray"></div><div class="serve-dish">食物<br><small>× ATK</small></div><div class="serve-arc"></div><div class="serve-table">${e(d.target)}</div><div class="serve-splat">啪！</div>`, '造成食物數量 × ATK 傷害');
    add('v10IceLast','冰淇淋・破釜沉舟','冰杯迸裂，生命液面降到 1，碎冰化為反擊浪潮。',{},()=>`
        <div class="ice-cup"><div class="ice-scoop"></div><div class="ice-liquid"></div></div><div class="ice-fracture">✴</div><div class="ice-life">HP <b>1</b></div><div class="ice-wave"></div>`, '生命降至 1・失去生命的 60% 轉為傷害');
    add('v10BeakerBurn','燒杯・燒啊','傷害砸入玻璃燒杯，液體沸升成最大生命量表。',{},()=>`
        <div class="beaker-incoming">傷害 ➤</div><div class="beaker-glass"><div class="beaker-liquid"></div><i></i><i></i></div><div class="beaker-bubble b1"></div><div class="beaker-bubble b2"></div><div class="beaker-meter">MAX HP ↑</div>`, '下次受到的傷害轉為最大生命');
    add('v10PhoenixRise','鳳凰・浴火重生','灰堆留下一點火種，火卵破殼，鳳凰張翼；失敗時火種熄滅。',{result:'復活成功！',hp:150},d=>`
        <div class="rise-ash"></div><div class="rise-ember">✦</div><div class="rise-egg"></div><div class="rise-wing wing-left"></div><div class="rise-wing wing-right"></div><div class="rise-bird">${/失敗/.test(d.result) ? '熄' : '鳳凰'}</div>`,d=>d.result);
    add('v10PhoenixFlame','鳳凰・焰','燃燒尾羽纏繞攻擊，再反折形成下一擊的護盾。',{},()=>`
        <div class="flame-tail t1"></div><div class="flame-tail t2"></div><div class="flame-strike">➤</div><div class="flame-fold"></div><div class="flame-shield">護盾</div>`, '下次攻擊依造成傷害 ×80% 獲得護盾');
    add('v10PhoenixDive','鳳凰・俯衝','火鳥掠過上空，在空中翻身後直墜敵方。',{target:'對手'},d=>`
        <div class="dive-sky"></div><div class="dive-orbit"></div><div class="dive-bird">鳳凰<i></i></div><div class="dive-ground">${e(d.target)}</div><div class="dive-crater">轟！</div>`, '造成 80–200% ATK 傷害');
    add('v10PhoenixAge','鳳凰・年長','年輪一圈圈刻入火羽，新羽展開並增加攻擊。',{},()=>`
        <div class="age-ring r1"></div><div class="age-ring r2"></div><div class="age-ring r3"></div><div class="age-feather"><i></i></div><div class="age-atk">ATK +10</div>`, '攻擊力 +10');
    add('v10TeaDraw','大吉・大吉領紅茶','茶票打孔，輸送線推出三杯茶並列出實際抽牌。',{name:'紅茶・紅茶・紅茶'},d=>`
        <div class="tea-ticket">大吉茶票<i></i><i></i><i></i></div><div class="tea-punch">▼</div><div class="tea-belt"></div><div class="tea-cup c1">茶</div><div class="tea-cup c2">茶</div><div class="tea-cup c3">茶</div>`,d=>d.name);
    add('v10EraseSilence','橡皮擦・沉默','技能欄寫滿文字，橡皮沿畫格橫擦，留下沉默封條。',{},()=>`
        <div class="erase-sheet"><span>技能一</span><span>技能二</span><span>技能三</span></div><div class="erase-rubber">橡皮擦</div><div class="erase-dust">〰 〰 〰</div><div class="erase-lock">沉默</div>`, '對方技能禁用 2 回合');
    add('v10FistPassive','拳・爆擊','訓練牆上的爆擊刻度逐格點亮，達門檻時拳王腰帶落下。',{rate:55},d=>`
        <div class="fist-meter"><span>10%</span><i></i><i></i><i></i><i></i><i></i><b>${e(d.rate)}%</b></div><div class="fist-glove">拳</div><div class="fist-belt">拳王</div>`,d=>`爆擊率 ${d.rate}%・進化為拳王`);
    add('v10FistPunch','拳・拳','拳套拉至畫格外，再筆直穿過爆擊刻度擊中對手。',{target:'對手'},d=>`
        <div class="punch-rail"></div><div class="punch-glove">拳</div><div class="punch-spark">爆！</div><div class="punch-opponent">${e(d.target)}</div><div class="punch-rate">+5%</div>`, '爆擊率 +5%・造成 ATK 傷害');
    add('v10FistGuard','拳・格擋','兩隻拳套交叉成 X，敵方攻擊在交點碎裂並回復生命。',{},()=>`
        <div class="guard-left">拳</div><div class="guard-right">拳</div><div class="guard-projectile">➤</div><div class="guard-impact">鏘！</div><div class="guard-heal">HP +30<br>傷害 -10</div>`, 'HP +30・下次受到的傷害 -10');
    add('v10FistSuper','拳・超拳','左右拳交替打出兩段連擊，爆擊倍率表被推高。',{},()=>`
        <div class="super-left">拳</div><div class="super-right">拳</div><div class="super-combo">1 → 2</div><div class="super-target"></div><div class="super-meter">爆擊 +10%<br>倍率 +10%</div>`, '爆擊率 +10%・倍率 +10%');
    add('v10GalileoFar','伽利略・望遠','望遠鏡鏡片放大來襲物，人物側閃，鏡片把攻擊折回。',{},()=>`
        <div class="gal-telescope"><i></i></div><div class="gal-lens"></div><div class="gal-projectile">➤</div><div class="gal-silhouette">伽利略</div><div class="gal-reflect">反射 ↗</div>`, '80% 閃避下次攻擊・成功時 60% 反彈');
    add('v10SunStorm','太陽・太陽風暴','日冕磁環旋起，電漿流掃過技能按鈕並套上鎖。',{},()=>`
        <div class="storm-sun">☀</div><div class="storm-ring r1"></div><div class="storm-ring r2"></div><div class="storm-plasma"></div><div class="storm-skill">技能</div><div class="storm-lock">✕</div>`, '40 傷害・沉默 2 回合');
    add('v10SunFlare','太陽・閃焰','太陽表面蓄起亮點，巨大閃焰弧射向敵方生命條。',{target:'對手'},d=>`
        <div class="flare-sun">☀</div><div class="flare-spot"></div><div class="flare-arc"></div><div class="flare-enemy">${e(d.target)}<i></i></div><div class="flare-sfx">轟！</div>`, '造成目標當前 HP ×50% 傷害');
    add('v10Steal','小偷・偷','敵方備戰牌上鎖，黑影滑入，鉤索把實際偷到的牌拖到我方。',{name:'赫特'},d=>`
        <div class="steal-enemy">敵方備戰</div><div class="steal-card">${e(d.name)}</div><div class="steal-hook">⌁</div><div class="steal-shadow"></div><div class="steal-home">我方備戰</div>`,d=>d.name === '空手而回' ? d.name : `${d.name} 轉入我方備戰區`);
    add('v10Orange','豬自清・橘子','月台背影跨過鐵軌買橘子，拋接後剝皮揭曉。',{result:'吃到橘子！',bonus:'HP 上限 +50・ATK +15'},d=>`
        <div class="orange-platform"></div><div class="orange-rail"></div><div class="orange-back">背影</div><div class="orange-vendor">橘子攤</div><div class="orange-fruit">●</div><div class="orange-peel">${e(d.result)}</div>`,d=>`${d.result} ${d.bonus}`);
    add('v10LiDrink','李白・喝酒','酒葫蘆倒出酒流，落在進攻或失手兩條分叉路。',{result:'命中！100 傷害'},d=>`
        <div class="drink-gourd">酒</div><div class="drink-stream"></div><div class="drink-fork"></div><div class="drink-good">擊敵</div><div class="drink-bad">傷己</div><div class="drink-choice">${e(d.result)}</div>`,d=>d.result);
    add('v10LiPoem','李白・吟詩','宣紙展開，毛筆寫下詩字，最後一筆化成墨色劍氣。',{},()=>`
        <div class="poem-paper"><span>床 前 明 月 光</span><span>疑 是 地 上 霜</span></div><div class="poem-brush">筆</div><div class="poem-ink">詩</div><div class="poem-slash"></div><div class="poem-atk">ATK +5</div>`, '60 傷害・ATK +5');
    add('v10LiReturn','李白・要是能重來','卷軸倒捲，月相逆行，李太白從反面的詩頁出場。',{},()=>`
        <div class="return-moon">☾</div><div class="return-clock">↶</div><div class="return-scroll">若能重來</div><div class="return-card">李太白</div>`, '李太白加入手牌');
    add('v10LiPassive','李白・靜夜思','月盤下三句詩依序填滿，詩頁合上後生命與攻擊同步成長。',{},()=>`
        <div class="night-moon"></div><div class="night-line l1">床前明月光</div><div class="night-line l2">疑是地上霜</div><div class="night-line l3">舉頭望明月</div><div class="night-seal">HP +100<br>ATK +10</div>`, '每使用三次吟詩：最大 HP +100・ATK +10');
    add('v10Cigarette','菸・擋一根','殘菸落進菸灰缸，火星沿地面引線反擊對手。',{target:'對手',damage:45},d=>`
        <div class="cig-stick"></div><div class="cig-ashtray"></div><div class="cig-ember">✦</div><div class="cig-fuse"></div><div class="cig-target">${e(d.target)}</div><div class="cig-blast">-${e(d.damage)}</div>`,d=>`死亡反擊 ${d.damage} 傷害`);
    add('v10Curry','庫裡面・三分球','計時器倒數，球沿拋物線飛向籃框，再揭示進球或彈框。',{result:'命中！45 傷害'},d=>`
        <div class="curry-clock">3</div><div class="curry-court"></div><div class="curry-ball"></div><div class="curry-arc"></div><div class="curry-hoop"><i></i></div><div class="curry-call">${e(d.result)}</div>`,d=>d.result);
    add('v10MonaSacrifice','莫那魯道・上吊','繩結收緊成剪影，剪影退場，三座巴萬圖騰接連亮起。',{},()=>`
        <div class="mona-tree"></div><div class="mona-rope"></div><div class="mona-figure">莫那魯道</div><div class="mona-totem t1">巴萬</div><div class="mona-totem t2">巴萬</div><div class="mona-totem t3">巴萬</div>`, '莫那魯道犧牲・巴萬 ×3 加入備戰區');
    add('v10OppenPlan','奧本海默・曼哈頓計畫','實驗室計數器推進一格，達 8 時原子彈圖章解鎖。',{plan:8},d=>`
        <div class="plan-board">MANHATTAN<br>PROJECT</div><div class="plan-ticks">${Array.from({length:8},(_,i)=>`<i class="${i < d.plan ? 'lit' : ''}"></i>`).join('')}</div><div class="plan-needle">${e(d.plan)} / 8</div><div class="plan-nuke">原子彈</div>`,d=>d.plan >= 8 ? `計畫 ${d.plan}・原子彈解鎖` : `計畫值增加至 ${d.plan}`);
    add('v10OppenDevelop','奧本海默・高階開發','藍圖攤開，量尺合攏拼成護盾外框。',{},()=>`
        <div class="dev-blueprint"><i></i><i></i></div><div class="dev-ruler left"></div><div class="dev-ruler right"></div><div class="dev-core">+1</div><div class="dev-shield">100</div>`, '計畫值 +1・護盾 +100');
    add('v10OppenEnergy','奧本海默・質能守恆','質量塊進入等式裝置，光束分成兩條，印出兩張愛因斯坦。',{},()=>`
        <div class="energy-mass">m</div><div class="energy-equation">E = mc²</div><div class="energy-beam a"></div><div class="energy-beam b"></div><div class="energy-card a">愛因斯坦</div><div class="energy-card b">愛因斯坦</div>`, '愛因斯坦 ×2 加入牌組');
    add('v10OppenDeath','奧本海默・死神','計畫指針選定三條路線，原子核心發光並揭示實際效果。',{plan:8,result:'護盾 50・80 傷害・原子彈 +50'},d=>`
        <div class="death-dial"><i></i><b>${e(d.plan)}</b></div><div class="death-branch low">低計畫<br>80 傷害</div><div class="death-branch mid">中計畫<br>恢復 30</div><div class="death-branch high">高計畫<br>護盾 50</div><div class="death-core">原子</div><div class="death-ray"></div>`,d=>d.result);
    add('v10Eggplant','變身茄子・變身','茄子卡扭成紫色剪影，翻轉後露出實際對手備戰角色。',{name:'黃蓋'},d=>`
        <div class="egg-card"><div class="egg-vegetable">茄子</div></div><div class="egg-portal"></div><div class="egg-silhouette"></div><div class="egg-result"><small>變身結果</small>${e(d.name)}</div>`,d=>d.name.startsWith('變身失敗') ? d.name : `變身為 ${d.name}`);

    const skillKinds = {
        '不死者/侵蝕':'v10Erosion','周瑜/呼喚':'v10ZhouCall','周瑜/聰明過人':'v10ZhouDouble',
        '英國紳士/皇室':'v10Royal','赫特/狙擊':'v10Snipe','廚師/煮':'v10ChefCook',
        '廚師/吃我的食物啦':'v10ChefServe','冰淇淋/破釜沉舟':'v10IceLast','燒杯/燒啊':'v10BeakerBurn',
        '鳳凰/焰':'v10PhoenixFlame','鳳凰/俯衝':'v10PhoenixDive','鳳凰/年長':'v10PhoenixAge',
        '橡皮擦/沉默':'v10EraseSilence','拳/拳':'v10FistPunch','拳/格擋':'v10FistGuard',
        '拳/超拳':'v10FistSuper','伽利略/望遠':'v10GalileoFar','太陽/太陽風暴':'v10SunStorm',
        '太陽/閃焰':'v10SunFlare','李白/吟詩':'v10LiPoem','李白/要是能重來':'v10LiReturn',
        '莫那魯道/上吊':'v10MonaSacrifice','奧本海默/高階開發':'v10OppenDevelop',
        '奧本海默/質能守恆':'v10OppenEnergy','奧本海默/死神':'v10OppenDeath'
    };
    const originalCombat = motion.combat.bind(motion);
    motion.combat = ({ attacker, defender, skill }) => {
        if (motion.cardRevealKind?.(attacker, skill)) return Promise.resolve();
        const key = `${attacker?.name}/${skill?.name}`;
        // These reveal a rolled result or a randomly selected card after the effect resolves.
        if (['周瑜/妙計','大吉/大吉領紅茶','小偷/偷','豬自清/橘子',
            '李白/喝酒','庫裡面/三分球','變身茄子/變身'].includes(key)) return Promise.resolve();
        const kind = skillKinds[key];
        if (!kind) return originalCombat({ attacker, defender, skill });
        const plan = attacker?.resources?.plan || 0;
        const nuke = attacker?.resources?.has_nuke;
        const result = kind === 'v10OppenDeath'
            ? (plan < 3 ? '80 傷害' : plan <= 6 ? '回復 30 HP・60 傷害' : '護盾 50・80 傷害') + (nuke ? '・原子彈 +50' : '')
            : undefined;
        return motion.preview(kind, { target: defender?.name, name: skill?.effect?.target, plan, result });
    };
    global.SignatureMotionV10 = { registry, skillKinds };
})(window);
