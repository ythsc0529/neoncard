/* Ink-cut storyboards. V14 supplies character-specific drawings and live results;
   this pass gives every reviewed scene its own camera and page composition. */
(function (global) {
    const motion = global.SignatureMotion;
    if (!motion || !global.SignatureMotionV14) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    // The first two crops are chosen for the prop or gesture in that scene.
    // The large action frame is laid out independently in the matching CSS rule.
    const plans = {
        basketball: ['球落地','籃框前的假動作','70 190 145 150','265 110 125 165','地板一格一格追著堯冥運球；防守者封框時鏡頭貼近球與籃板；堯冥變向起跳，球擦板入網，記分板亮出傷害與籃球。'],
        heroShop: ['推開店門','裝備抽屜','26 90 155 230','130 155 205 150','勇者踏進像遊戲選單的商店，三個裝備抽屜逐一開合；真正取得的一件裝備彈出畫框，被勇者接住，收據蓋章收尾。'],
        heroShoes: ['鞋帶繫緊','飛箭鎖定','34 170 120 130','16 235 186 95','鞋帶特寫後，跑道畫格拉長；追擊飛箭貼著勇者肩膀掠過，勇者急停滑步再衝過終點，箭釘在空跑道。'],
        demonPeck: ['王座的影子','魔穢被圈選','38 80 164 235','229 205 130 122','王座陰影罩住魔穢，王冠影子長成尖喙；連續三聲啄擊後，魔穢化作紅色生命滴回流魔王，顯示實際消耗與回復。'],
        probabilityPassive: ['機率硬幣','兩條生死路','155 75 90 100','75 165 250 170','一枚硬幣掉進分岔棋盤，機率門依實際數值收窄；硬幣滾進本次判定的出口，只亮起存活或死亡一側。'],
        ordinary: ['華麗舊牌','標準化刻度','70 120 160 200','206 100 120 240','舊角色踏上展示輸送帶，一般拉下測量尺；華麗輪廓被刮成素面卡，原角色與一般般的替換對照印成檢驗單。'],
        soccerKick: ['罰球點','門將的預判','115 235 95 95','255 115 125 195','哨聲切入罰球點，門將先往左撲；足球從腳邊沿彎曲軌跡飛進右下角，再撞上敵牌留下逐回合傷害標記。'],
        momentSleepWake: ['夢裡的人','鬧鐘指針','152 165 115 155','262 192 112 125','黑色夢頁仍包著受影響角色；鬧鐘走到晨間刻度，角色親手撕開夢頁，晨光灌入，實際甦醒者的名字浮現。'],
        momentReplace: ['兩張舊角色','命運交叉口','38 115 295 180','165 100 120 220','兩位玩家的命運軌道分列畫頁左右，舊牌各自滑入；軌道交錯後新牌同時落下，逐一列出真實的兩組替換。'],
        v10ZhouPassive: ['江岸的周瑜','箭越過赤壁','43 125 135 220','166 198 195 105','遠景先露出赤壁兩岸與對岸軍旗，敵箭掠過江面；周瑜揮羽扇捲起江風，箭偏航，水霧化作減傷屏障。'],
        v10ZhouCall: ['船首火令','烽台逐座亮起','35 130 125 190','135 120 185 140','周瑜在船首點燃火令，三座江上烽台接力回應；黃蓋戰船從細小遠景逆流衝到畫框前，船名與備戰結果揭示。'],
        v10Royal: ['紅毯盡頭','權杖與徽章','135 75 130 185','210 138 145 188','宮廷紅毯推向護衛，權杖敲地點亮王冠徽章；來襲攻擊撞碎於拱形護壁，碎片化金流入生命杯。'],
        v10Snipe: ['彈匣入膛','鏡片收焦','25 105 175 175','185 85 185 195','子彈被推入彈匣，畫面縮成瞄準鏡的圓；準星追上目標後短暫屏息，子彈筆直穿過畫格，彈殼落地。'],
        v10ChefCook: ['食材進鍋','鍋蓋震動','75 195 180 135','105 100 205 135','俯視食材落鍋，主廚翻炒讓爐火竄起；鍋蓋被蒸氣頂開，熱氣凝成一張食物牌，鍋蓋落回。'],
        v10ChefServe: ['堆滿的托盤','對手的餐桌','35 110 205 215','240 155 130 190','主廚把堆滿料理的托盤端上長桌，食物數與攻擊力刻度同時升起；一掀桌，整盤料理沿長畫格飛向對手。'],
        v10IceLast: ['杯底的最後一滴','生命只剩一格','98 115 190 175','224 115 155 205','冰杯後的退路塌掉，生命尺迅速降到 1；杯壁碎成冰刃向前爆開，失去的生命轉成反擊傷害。'],
        v10FistPassive: ['拳館銅鐘','爆擊刻度','40 132 175 190','190 105 175 208','拳手踏進拳館，爆擊刻度一路跳向本次數值；拳頭敲響門檻銅鐘，拳王腰帶從震波後落下。'],
        v10GalileoFar: ['圓頂打開','鏡中的彈道','32 75 178 170','195 110 185 215','天文台圓頂打開，望遠鏡先看見逼近的攻擊；鏡片轉向，伽利略側身閃開，來襲軌跡沿反射線折回。'],
        v10SunStorm: ['太陽黑子','三格技能欄','40 85 180 200','215 185 170 155','黑子在太陽表面連成磁弧；電漿浪從太陽一側掃向敵方技能欄，把三格文字依次燒空並封鎖。'],
        v10SunFlare: ['日食黑盤','日冕鼓起','50 80 200 210','180 100 180 165','日食黑盤遮住太陽，邊緣亮點膨脹到畫框外；一道弧形閃焰像長鞭抽掉敵方生命尺的半格。'],
        v10Steal: ['敵方備戰櫃','萬能鑰匙','30 95 182 235','210 105 165 180','敵方備戰牌在多重鎖後閃現，小偷以萬能鑰匙撬開真正目標；鉤索把卡從暗道拖回我方，空櫃時則顯示空手而回。'],
        v10LiDrink: ['酒葫蘆傾斜','酒杯落桌','45 96 150 185','165 165 190 185','李白在酒肆倒酒，酒杯沿長桌滑出；命中時撞上敵方，失手時反彈回自己，酒漬圈住本次真實判定。'],
        v10LiPoem: ['宣紙展開','筆尖落墨','35 80 195 190','165 155 200 210','宣紙從湖面展開，李白落筆成詩；最後一筆離紙化作墨龍，穿越畫格衝向敵牌，墨跡留下強化數值。'],
        v10OppenDeath: ['機密計畫值','三道效果門','25 85 175 155','120 175 260 170','曼哈頓計畫檔案亮出本次計畫值，三道門只有符合條件者點亮；原子核心通過該門後揭示實際傷害、回復與護盾。'],
        v10Eggplant: ['菜籃裡的茄子','目標投影','45 120 160 230','185 95 175 225','茄子從菜籃彈到聚光燈下，影子投出真正要變的角色；紫色外皮左右拉成舞台幕，新角色牌從中間登場。'],
        v10LiReturn: ['現代歌曲〈李白〉','要是能重來','32 90 185 200','175 105 195 195','現代演唱舞台亮出〈李白〉歌名，歌手剪影對著麥克風唱出「要是能重來」；唱片倒轉，舞台翻成古代詩頁，李太白角色牌從書頁走出。'],
        machine: ['I／II／III 三格','中央合體印','25 95 350 215','143 210 130 140','三台機器人各佔一格漫畫頁，中央「合」字重重蓋下；格框像零件向內折，頭、胸、雙臂依序鎖合，巨像踏破最後一道黑框。'],
        v10PhoenixFlame: ['尾羽展翼','火矢回流','65 70 270 195','165 168 190 145','鳳凰金羽凝成火矢擊敵，再沿回程分成三層翼羽；羽枝在胸前交織成有羽紋、金色內芯的盾，留下溫暖的火光。'],
        v10TeaDraw: ['大吉嶺茶罐','壺嘴對準杯口','28 80 130 185','205 125 170 195','茶罐標籤翻出大吉嶺紅茶，茶壺保持在杯口上方自然傾斜；單股茶流依序倒滿三杯，壺身放平後列出實際抽得的茶牌。']
    };
    const descriptions = {};
    for (const [kind, plan] of Object.entries(plans)) {
        const old = motion.scenes[kind];
        if (!old) throw new Error(`Missing reviewed storyboard: ${kind}`);
        descriptions[kind] = plan[4];
        motion.scenes[kind] = {
            ...old,
            markup(data = {}) {
                const original = old.markup(data);
                const art = original.match(/<svg class="s14-art"[^>]*>([\s\S]*?)<\/svg>/)?.[1];
                const title = original.match(/<header class="s14-header">[\s\S]*?<strong>(.*?)<\/strong>/)?.[1];
                const result = original.match(/<div class="s14-result"><small>(.*?)<\/small><strong>([\s\S]*?)<\/strong><\/div>/);
                const impact = original.match(/<div class="s14-impact-word">(.*?)<\/div>/)?.[1];
                if (!art || !title || !result) throw new Error(`Incomplete reviewed storyboard: ${kind}`);
                const failed = original.includes('s14-failed');
                const shot = (part, label, viewBox) => `<div class="s17-shot s17-${part}" aria-hidden="true"><b>${esc(label)}</b><svg class="s14-art" viewBox="${viewBox}" preserveAspectRatio="xMidYMid slice">${art}</svg></div>`;
                return `<div class="s14-stage s17-stage s14-${kind}${failed ? ' s14-failed' : ''}">
                    <div class="s14-inkdots"></div><div class="s14-speed"></div>
                    <header class="s14-header"><small>NEONCARD / 漫畫分鏡</small><strong>${title}</strong></header>
                    ${shot('entry', plan[0], plan[2])}${shot('prep', plan[1], plan[3])}
                    <div class="s14-panel"><div class="s14-panel-noise"></div><div class="s14-panel-corner">${esc(impact || '出手！')}</div><svg class="s14-art" viewBox="0 0 400 420" role="img" aria-label="${esc(plan[4])}">${art}</svg></div>
                    <div class="s14-impact-word">${impact || '砰！'}</div>
                    <div class="s14-result"><small>${result[1]}</small><strong>${result[2]}</strong></div>
                </div>`;
            }
        };
    }
    global.SignatureMotionV17 = { descriptions, kinds: Object.keys(plans) };
})(window);
