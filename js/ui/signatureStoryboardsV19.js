/* 2.8.5-inspired full-screen comic actions. Each named scene owns its props and path. */
(function (global) {
    const motion = global.SignatureMotion;
    if (!motion) return;
    const e = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const descriptions = {};
    function define(kind, title, description, timing, markup) {
        if (!motion.scenes[kind]) throw new Error(`Missing signature route: ${kind}`);
        descriptions[kind] = description;
        motion.scenes[kind] = {character:true,duration:timing[0],cues:[[timing[1],1],[timing[2],2],[timing[3],3]],markup:data=>`<div class="v19-stage v19-${kind}"><div class="v19-name">${e(title)}</div>${markup(data||{})}</div>`};
    }

    define('basketball','堯冥・打籃球','球場燈亮；堯冥運球衝過防守者，把球拋向籃板再空中接球反手扣入；記分板揭示 30 傷害，籃球卡落入備戰區。',[5650,180,1280,2960],d=>`
        <div class="bc-court"><i></i></div><div class="bc-clock">00:03</div><div class="bc-player"><b>堯冥</b><i>06</i></div><div class="bc-guard">防守</div>
        <div class="bc-ball"><i></i></div><div class="bc-flight"></div><div class="bc-board"><i></i></div><div class="bc-sfx">唰！</div>
        <div class="v19-readout bc-score"><small>得分 / SCORE</small><strong>30 傷害</strong><em>${e(d.name||'籃球')}加入備戰區</em></div>`);

    define('heroShop','勇者・商店','店門掀起條紋遮雨棚；勇者將錢幣投入櫃台，三個裝備櫃抽屜輪流亮起；真正取得的裝備衝進背包，收據蓋章。',[6100,240,1440,3180],d=>`
        <div class="hs-awning">冒險商店</div><div class="hs-door"><span>歡迎光臨</span></div><div class="hs-hero">勇者</div><div class="hs-counter"></div>
        <div class="hs-coin">✦</div><div class="hs-drawer d1">劍</div><div class="hs-drawer d2">盾</div><div class="hs-drawer d3">鞋</div>
        <div class="hs-loot">${e(d.name||'裝備')}</div><div class="hs-bag">背包</div><div class="v19-readout hs-receipt"><small>購買收據</small><strong>勇者取得 ${e(d.name||'裝備')}</strong></div>`);

    define('heroShoes','勇者・跑步','跑道從勇者鞋底向前展開；追擊箭鎖住後背，勇者連續急停、變向和加速；箭只擊中留在原地的鞋印，閃避加成揭示。',[5500,170,1080,2750],()=>`
        <div class="run-track"><i></i><i></i><i></i></div><div class="run-start">START</div><div class="run-shoe"><b>勇者</b></div>
        <div class="run-arrow">➤</div><div class="run-print p1">◢</div><div class="run-print p2">◢</div><div class="run-print p3">◢</div>
        <div class="run-miss">MISS!</div><div class="v19-readout run-gain">閃避率 <strong>+5%</strong></div>`);

    define('demonPeck','魔王・啄食','王座上的魔王投出巨大尖喙影子；魔穢被逐一標為祭品，喙影連擊；生命光滴沿紅線倒流回王冠，顯示消耗與治療。',[6250,320,1580,3430],d=>`
        <div class="dp-throne">♛</div><div class="dp-crown">魔王</div><div class="dp-minion m1">魔</div><div class="dp-minion m2">穢</div><div class="dp-minion m3">穢</div>
        <div class="dp-beak"></div><div class="dp-peck">啄！啄！啄！</div><div class="dp-drop d1"></div><div class="dp-drop d2"></div><div class="dp-drop d3"></div>
        <div class="v19-readout dp-heal"><small>獻祭 ${e(d.count??'?')} 魔穢</small><strong>回復 ${e(d.heal??'?')} HP</strong></div>`);

    define('probabilityPassive','概率學・概率','標有真實機率的彩券掉進透明抽籤桶；彩球翻攪，唯一的籤紙彈出；紙條翻面揭示本次存活或死亡，兩種結果只顯示實際發生的一側。',[6350,300,1510,3380],d=>`
        <div class="pp-ticket">生存機率 <strong>${e(d.chance??'?')}%</strong></div><div class="pp-drum"><i></i><i></i><i></i><i></i><i></i></div><div class="pp-handle"></div>
        <div class="pp-draw ${d.fatal?'fatal':'safe'}">${d.fatal?'死亡':'存活'}</div><div class="pp-stamp">${d.fatal?'OUT':'SAFE'}</div>
        <div class="v19-readout pp-result">${e(d.chance??'?')}% 判定・<strong>${d.fatal?'死亡':'存活'}</strong></div>`);

    define('ordinary','一般・你也是很一般','原角色在聚光燈下展示；一般拉下巨型標準化壓模，特效和裝飾被壓平；輸送帶送出「一般般」，檢驗單列出原牌與 HP／ATK。',[6100,250,1410,3220],d=>`
        <div class="od-showcase"><span>${e(d.from||'對手')}</span><i>✦ ✦ ✦</i></div><div class="od-belt"></div><div class="od-press">一般標準</div><div class="od-sfx">平！</div>
        <div class="od-plain">${e(d.name||'一般般')}</div><div class="v19-readout od-report"><small>${e(d.from||'對手')} → ${e(d.name||'一般般')}</small><strong>HP 1 / ATK 1</strong></div>`);

    define('soccerKick','足球・踢足球','邊線哨響；足球沿兩次短傳拉開防守，最後從腳尖踢出弧線射門；球網上的傷害印記飛向實際對手並留下每回合傷害。',[5700,170,1100,2930],d=>`
        <div class="sk-pitch"><i></i></div><div class="sk-whistle">嗶——！</div><div class="sk-foot">足球</div><div class="sk-ball"><i></i></div><div class="sk-pass a"></div><div class="sk-pass b"></div>
        <div class="sk-goal"><i></i></div><div class="sk-goal-word">GOAL!</div><div class="v19-readout sk-burn"><small>${e(d.target||'對手')}被擊中</small><strong>每回合 -${e(d.damage??5)} HP</strong></div>`);

    define('momentSleepWake','神益州・晚安（甦醒）','夜色仍包住沉睡者；鬧鐘走到日出刻度，角色睜眼拉開窗簾；晨光撕開夢境，實際甦醒者姓名在光中顯現。',[6500,420,1730,3550],d=>`
        <div class="sw-night"><i>✦</i><i>✦</i><i>✦</i></div><div class="sw-sleeper">${e(d.character||'角色')}<small>ZZZ</small></div><div class="sw-clock"><i></i></div>
        <div class="sw-curtain left"></div><div class="sw-curtain right"></div><div class="sw-sun"></div><div class="sw-awake">醒來！</div>
        <div class="v19-readout sw-result"><strong>${e(d.character||'受影響角色')}甦醒</strong><small>可再次行動</small></div>`);

    define('momentReplace','不平凡・註定平凡','兩位玩家各拿一本命運簿；舊角色名字被同時剪斷，兩張新角色籤分別落進正確的簿頁；最後逐人揭示真實替換。',[6700,400,1720,3540],d=>{
        const changes = d.changes||[]; const a=changes[0]||{player:'玩家1',from:'舊角色',to:'新角色'}; const b=changes[1]||{player:'玩家2',from:'舊角色',to:'新角色'};
        return `<div class="mr-book left"><small>${e(a.player)}</small><b>${e(a.from)}</b><em>${e(a.to)}</em></div><div class="mr-book right"><small>${e(b.player)}</small><b>${e(b.from)}</b><em>${e(b.to)}</em></div>
            <div class="mr-scissors">✂</div><div class="mr-cross">換！</div><div class="v19-readout mr-list"><span>${e(a.player)}：${e(a.from)} → ${e(a.to)}</span><span>${e(b.player)}：${e(b.from)} → ${e(b.to)}</span></div>`;
    });

    define('v10ZhouPassive','周瑜・既生瑜何生亮','赤壁兩岸的軍旗對峙；周瑜打開羽扇計算風向，敵箭越過江面時被扇風彎開；水霧合成護壁，顯示閃避與減傷。',[6100,280,1420,3210],()=>`
        <div class="zp-cliff left">周瑜</div><div class="zp-cliff right">對岸</div><div class="zp-river"></div><div class="zp-fan"><i></i><i></i><i></i></div>
        <div class="zp-arrow a">➤</div><div class="zp-arrow b">➤</div><div class="zp-wind"></div><div class="zp-mist">呼——！</div>
        <div class="v19-readout zp-guard"><b>閃避 +15%</b><b>減傷 +15%</b></div>`);

    define('v10ZhouCall','周瑜・呼喚','周瑜在船首擊鼓傳令；三座江上烽火逐一燃起；黃蓋的戰船順著鼓聲破浪駛進前景，備戰結果印上船旗。',[6600,290,1660,3590],()=>`
        <div class="zc-river"></div><div class="zc-drum">咚！</div><div class="zc-beacon b1"></div><div class="zc-beacon b2"></div><div class="zc-beacon b3"></div>
        <div class="zc-ship"><i></i><b>黃蓋</b></div><div class="zc-wave">嘩啦！</div><div class="v19-readout zc-reinforce">黃蓋加入備戰區</div>`);

    define('v10Royal','英國紳士・皇室','宮廷長廊為紳士亮起王冠徽章；皇家護衛將權杖敲地，金色拱門擋住來襲；攻擊碎成光點流入生命杯。',[6400,390,1570,3450],()=>`
        <div class="ry-hall"><i></i><i></i></div><div class="ry-crown">♛</div><div class="ry-guard">皇室</div><div class="ry-cane"></div><div class="ry-bolt">➤</div>
        <div class="ry-arch"></div><div class="ry-gold g1"></div><div class="ry-gold g2"></div><div class="ry-gold g3"></div>
        <div class="v19-readout ry-decree"><small>ROYAL DECREE</small><strong>下次免傷・80% 最大生命轉為回復</strong></div>`);

    define('v10Snipe','赫特・狙擊','風速旗先顯示氣流；赫特屏息轉動瞄具，準星校正到目標；子彈一條直線穿過畫面，彈殼落下並揭示 50 傷害。',[6900,510,2060,3870],d=>`
        <div class="sn-wind">風速 →</div><div class="sn-rifle"><i></i></div><div class="sn-scope"><i></i><b>${e(d.target||'目標')}</b></div>
        <div class="sn-breath">屏息</div><div class="sn-shot"></div><div class="sn-shell"></div><div class="sn-impact">砰！</div>
        <div class="v19-readout sn-confirm">${e(d.target||'目標')}受到 <strong>50 傷害</strong></div>`);

    define('v10ChefCook','廚師・煮','主廚翻開菜單挑出三種食材；食材逐顆落進炒鍋，火焰升起；主廚翻鍋使料理騰空，鍋鏟接成一張食物牌。',[5850,220,1320,3070],()=>`
        <div class="ck-menu">今日菜單</div><div class="ck-food f1">●</div><div class="ck-food f2">◆</div><div class="ck-food f3">✦</div><div class="ck-flame">♨</div><div class="ck-wok"><i></i></div>
        <div class="ck-spatula"></div><div class="ck-flip">翻！</div><div class="ck-card">食物</div><div class="v19-readout ck-serve">食物資源 <strong>+1</strong></div>`);

    define('v10ChefServe','廚師・吃我的食物啦','主廚把料理放滿長桌；一旁的秤將食物份數與攻擊力相乘；桌布猛地一抽，餐盤帶著整桌料理飛向對手。',[5650,170,1050,2810],d=>`
        <div class="sv-table"></div><div class="sv-tray"><i></i><i></i><i></i></div><div class="sv-scale">食物 × ATK</div><div class="sv-cloth"></div>
        <div class="sv-flight">接招！</div><div class="v19-readout sv-damage">${e(d.result||'食物數 × ATK 傷害')}</div>`);

    define('v10IceLast','冰淇淋・破釜沉舟','冰淇淋腳下的冰杯裂開；生命柱融到只剩最後一點；碎杯聚成尖冰刃向前刺出，失去的生命轉成傷害。',[6350,300,1490,3390],()=>`
        <div class="ic-cream"><i></i></div><div class="ic-cup"></div><div class="ic-health"><b></b><span>HP 1</span></div><div class="ic-crack c1"></div><div class="ic-crack c2"></div>
        <div class="ic-blade"></div><div class="ic-shards">破！</div><div class="v19-readout ic-last"><small>HP 降至 1</small><strong>失去生命 ×60% 轉為傷害</strong></div>`);

    define('v10FistPassive','拳・爆擊','拳套踏入擂台；爆擊率指針逐格升到本次實值；拳頭敲響挑戰鐘，若達進化門檻便亮出拳王資格。',[6200,260,1460,3350],d=>`
        <div class="fp-ring"><i></i><i></i><i></i></div><div class="fp-glove">拳</div><div class="fp-meter"><span>CRIT</span><b>${e(d.rate??'?')}%</b><i></i></div>
        <div class="fp-bell"></div><div class="fp-hit">鐺！</div><div class="v19-readout fp-result">爆擊率 <strong>${e(d.rate??'?')}%</strong>${Number(d.rate)>=100?'<small>拳王進化就緒</small>':''}</div>`);

    define('v10GalileoFar','伽利略・望遠','天文台圓頂打開，星圖指出來襲彈道；望遠鏡旋轉對準遠方，伽利略預先側身；鏡片把攻擊折回原路。',[6500,370,1740,3530],()=>`
        <div class="gf-dome"></div><div class="gf-stars">✦　✦　　 ✦</div><div class="gf-scope"><i></i></div><div class="gf-threat">➤</div><div class="gf-redirect"></div>
        <div class="gf-word">折返！</div><div class="v19-readout gf-forecast"><b>閃避 80%</b><b>成功時反彈 60%</b></div>`);

    define('v10SunStorm','太陽・太陽風暴','太陽黑子相連並扭出磁弧；電漿牆由日面推進敵方技能欄；三個技能格逐個燒黑，顯示 40 傷害與 2 回合沉默。',[6250,330,1530,3340],()=>`
        <div class="ss-sun"><i></i><i></i><i></i></div><div class="ss-magnet"></div><div class="ss-plasma"></div><div class="ss-skill k1">技能 I</div><div class="ss-skill k2">技能 II</div><div class="ss-skill k3">技能 III</div>
        <div class="ss-boom">轟！</div><div class="v19-readout ss-silence"><strong>40 傷害</strong><small>沉默 2 回合</small></div>`);

    define('v10SunFlare','太陽・閃焰','日緣的小火舌沿弧線升高，轉成巨大的閃焰鞭；鞭尾抽向敵方生命尺，當前 HP 的一半熄滅。',[6000,280,1430,3230],()=>`
        <div class="sf-sun"></div><div class="sf-corona"></div><div class="sf-flare"></div><div class="sf-hp"><b></b><i></i></div><div class="sf-word">閃！</div>
        <div class="v19-readout sf-half">目標當前 HP <strong>×50% 傷害</strong></div>`);

    define('v10Steal','小偷・偷','敵方備戰櫃上鎖；小偷的影子沿牆滑入，手指夾住真正目標；卡牌從袖口現身，若無牌可偷就攤開空手。',[6700,430,1840,3650],d=>`
        <div class="st-locker"><small>對手備戰區</small><i></i><i></i></div><div class="st-keyhole">●</div><div class="st-shadow"></div><div class="st-hand">✋</div>
        <div class="st-card ${d.name==='空手而回'?'empty':''}">${e(d.name==='空手而回'?'空':d.name||'目標')}</div><div class="st-sfx">${d.name==='空手而回'?'空手！':'得手！'}</div>
        <div class="v19-readout st-report">${e(d.name||'空手而回')}</div>`);

    define('v10LiDrink','李白・喝酒','李白在月下酒肆傾葫蘆斟酒；杯中的月影定住片刻，酒杯沿長桌飛向敵方；命中時碎杯，失手時反彈，揭示實際結果。',[6250,270,1400,3300],d=>`
        <div class="ld-moon"></div><div class="ld-banner">酒</div><div class="ld-gourd"></div><div class="ld-stream"></div><div class="ld-table"></div><div class="ld-cup ${/失手/.test(d.result||'')?'miss':''}"></div>
        <div class="ld-splash">${/失手/.test(d.result||'')?'失手！':'乾杯！'}</div><div class="v19-readout ld-result">${e(d.result||'酒杯擊中對手')}</div>`);

    define('v10LiPoem','李白・吟詩','宣紙沿江面展開；李白的筆尖停在月影上方，墨字逐筆寫出；最後一筆飛離紙張化成墨刃，擊中敵牌並強化攻擊。',[6800,430,1800,3710],()=>`
        <div class="lp-river"></div><div class="lp-scroll"></div><div class="lp-brush"></div><div class="lp-ink i1">舉</div><div class="lp-ink i2">杯</div><div class="lp-ink i3">月</div>
        <div class="lp-blade"></div><div class="lp-word">吟！</div><div class="v19-readout lp-buff"><strong>60 傷害</strong><small>ATK +5</small></div>`);

    define('v10OppenDeath','奧本海默・死神','機密文件拆封並顯示本次計畫值；原子核心在三條效果管線間蓄能；符合條件的一路亮起，報告蓋上真實傷害、回復或護盾結果。',[7200,470,1970,3940],d=>`
        <div class="op-envelope">TOP SECRET</div><div class="op-plan">PLAN <strong>${e(d.plan??'?')}</strong></div><div class="op-core"><i></i></div>
        <div class="op-route r1">傷害</div><div class="op-route r2">回復</div><div class="op-route r3">護盾</div><div class="op-flash">臨界！</div>
        <div class="v19-readout op-report"><small>實驗報告</small><strong>${e(d.result||`計畫 ${d.plan??'?'}・效果結算`)}</strong></div>`);

    define('v10Eggplant','變身茄子・變身','茄子連著綠色蒂頭從菜籃躍上舞台；紫色身體被聚光燈拉成目標輪廓，兩側果皮像幕布揭開；真實角色卡登場，失敗則幕布合回。',[6400,310,1510,3450],d=>{
        const failed=String(d.name||'').startsWith('變身失敗');
        return `<div class="eg-basket"></div><div class="eg-spotlight"></div><div class="eg-eggplant"><i></i></div><div class="eg-shadow"></div>
            <div class="eg-peel left"></div><div class="eg-peel right"></div><div class="eg-card ${failed?'failed':''}">${e(failed?'茄子':d.name||'新角色')}</div><div class="eg-word">變！</div>
            <div class="v19-readout eg-result">${e(failed?d.name:`變身為 ${d.name||'新角色'}`)}</div>`;
    });

    define('v10LiReturn','李白・要是能重來','李榮浩〈李白〉的現代演唱會：聚光燈照著歌手與麥克風，舞台字幕顯示「要是能重來」；唱片倒轉，燈束變成古卷，李太白從紙上登場。',[7100,460,1880,3910],()=>`
        <div class="lr-lights"><i></i><i></i><i></i></div><div class="lr-billboard">李榮浩〈李白〉</div><div class="lr-singer"><i></i></div><div class="lr-mic"></div><div class="lr-lyric">要是能重來</div>
        <div class="lr-record"><i></i></div><div class="lr-scroll"></div><div class="lr-taibai"><i class="lr-hat"></i><i class="lr-face"></i><i class="lr-robe"></i><b>李太白</b></div><div class="v19-readout lr-encore">李太白加入手牌</div>`);

    define('machine','機器之神合成','機器人 I、II、III 從三個不規則漫畫格衝出；齒輪、胸甲與雙臂撞破格線，三次「喀」逐次鎖合；巨大機器之神踩破最後一格揭示結果。',[6850,360,1550,3680],d=>`
        <div class="mc-panel p1"><b>I</b><i></i></div><div class="mc-panel p2"><b>II</b><i></i></div><div class="mc-panel p3"><b>III</b><i></i></div>
        <div class="mc-gear">⚙</div><div class="mc-sfx s1">喀！</div><div class="mc-sfx s2">咔！</div><div class="mc-sfx s3">轟！</div>
        <div class="mc-god"><i class="head"></i><i class="chest"></i><i class="arm left"></i><i class="arm right"></i><i class="leg left"></i><i class="leg right"></i></div>
        <div class="v19-readout mc-result">${e(d.to||'機器之神')}合成完成</div>`);

    define('v10PhoenixFlame','鳳凰・焰','鳳凰展翼射出一根火羽；火羽命中後沿原路飛回，分裂成對稱長羽與短羽；羽枝交織成帶冠羽、琥珀核心的火盾，數值在盾心揭示。',[6400,260,1360,3360],()=>`
        <div class="ph-bird"><i></i><b></b></div><div class="ph-feather"></div><div class="ph-trail"></div><div class="ph-hit">焰！</div>
        <div class="ph-shield"><i class="outer"></i><i class="inner"></i><i class="crest"></i><i class="gem"></i><i class="barb b1"></i><i class="barb b2"></i><i class="barb b3"></i><i class="barb b4"></i></div>
        <div class="v19-readout ph-guard">下次攻擊依傷害 <strong>×80%</strong> 獲得護盾</div>`);

    define('v10TeaDraw','大吉・大吉領紅茶','大吉嶺茶罐翻出標籤；茶壺先對準第一只杯口，傾斜讓單股茶流注滿杯子，放平再平移；依序倒完三杯，揭示實際抽到的紅茶牌。',[7100,410,1700,3900],d=>`
        <div class="td-tin">大吉嶺<br>紅茶</div><div class="td-table"></div><div class="td-pot"><i class="spout"></i><i class="handle"></i><i class="lid"></i><i class="stream"></i></div>
        <div class="td-cup c1"><i></i></div><div class="td-cup c2"><i></i></div><div class="td-cup c3"><i></i></div><div class="td-steam">♨　♨　♨</div>
        <div class="v19-readout td-draw">${e(d.name||'紅茶・紅茶・紅茶')}加入牌組</div>`);

    global.SignatureMotionV19 = {descriptions,kinds:Object.keys(descriptions)};
})(window);
