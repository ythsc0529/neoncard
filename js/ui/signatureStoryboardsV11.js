/* Second-pass storyboards for the 26 gallery selections. V10 owns routing; these
 * scenes replace its artwork and timing while retaining its resolved battle data. */
(function (global) {
    const motion = global.SignatureMotion;
    if (!motion) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const scene = (kind, description, artwork, verdict, timing = [260, 1280, 2660, 4450]) => {
        const previous = motion.scenes[kind];
        if (!previous) throw new Error(`Missing signature scene: ${kind}`);
        const entry = global.SignatureMotionV10?.registry.find(item => item.kind === kind);
        if (entry) entry.description = description;
        motion.scenes[kind] = {
            character: true, duration: timing[3], cues: [[timing[0], 1], [timing[1], 2], [timing[2], 3]],
            markup(data = {}) {
                const defaults = entry?.data || {};
                const d = { ...defaults, ...data };
                return `<div class="b11-stage b11-${kind}${/失敗|落空|未命中|熄滅/.test(d.result || '') ? ' b11-fail' : ''}${kind === 'v10OppenPlan' && Number(d.plan) < 8 ? ' b11-locked' : ''}">
                    <div class="b11-grain"></div><header class="b11-heading"><small>NEON CARD / 新分鏡</small><b>${esc(entry?.title || kind)}</b></header>
                    <div class="b11-art">${artwork(d)}</div>
                    <div class="b11-verdict"><small>結果揭示</small><strong>${esc(typeof verdict === 'function' ? verdict(d) : verdict)}</strong></div>
                </div>`;
            }
        };
    };

    scene('v10Erosion','入場：敵牌困在黑白病理切片；蓄勢：紫色孢子在培養皿增殖；主動作：侵蝕沿血管分岔蔓延；揭示：生命格被染黑；退場：切片收進封袋。',d=>`
        <div class="e11-slide"><small>標本 / ${esc(d.target || '對手')}</small><i></i><i></i><i></i><i></i><i></i></div><div class="e11-dish"><b>✳</b><em>✳</em><span>✳</span></div><div class="e11-vein"></div><div class="e11-contam">侵蝕！</div>`, '每回合扣 10% 當前 HP・持續 2 回合');
    scene('v10ZhouPassive','入場：周瑜的軍營沙盤展開；蓄勢：敵方箭路落在兩枚算籌間；主動作：一枚算籌改道、一枚削去箭鋒；揭示：閃避與減傷各 15%；退場：沙盤摺合。',()=>`
        <div class="zp11-map"><i></i><i></i></div><div class="zp11-arrow">➤</div><div class="zp11-token dodge">閃</div><div class="zp11-token guard">減</div><div class="zp11-routes">↗　↘</div>`, '閃避 15%・減傷 15%');
    scene('v10ZhouDraw','入場：錦囊封口占滿畫格；蓄勢：封蠟裂出一道光；主動作：計策紙條抽出並摺成角色牌；揭示：翻出真實抽牌；退場：錦囊落回桌面。',d=>`
        <div class="zd11-pouch">妙計<i></i></div><div class="zd11-seal">瑜</div><div class="zd11-slip">計策已定</div><div class="zd11-card"><small>抽得</small><b>${esc(d.name)}</b></div>`,d=>d.name === '未抽到牌' ? d.name : `抽到 ${d.name}`);
    scene('v10ZhouDouble','入場：鏡頭俯視一條赤壁水道；蓄勢：兩支火船從上下游包抄；主動作：火船在敵艦交會；揭示：雙倍傷害印記升起；退場：河道燃盡。',()=>`
        <div class="zx11-river"></div><div class="zx11-ship a">火船</div><div class="zx11-ship b">火船</div><div class="zx11-target">敵艦</div><div class="zx11-cross">×2</div>`, '下次造成的傷害 ×2');
    scene('v10Royal','入場：皇室敕令從上方垂落；蓄勢：封緘成一面獅紋盾；主動作：敵方傷害撞盾後化作金色水滴；揭示：水滴注入生命量尺；退場：敕令捲起。',()=>`
        <div class="ro11-decree">BY ROYAL ORDER</div><div class="ro11-lion">♜</div><div class="ro11-projectile">➤</div><div class="ro11-drop">♦ ♦ ♦</div><div class="ro11-life">MAX HP ↑</div>`, '下一次免疫傷害・其中 80% 轉為最大生命');
    scene('v10Snipe','入場：夜色裡的四扇窗逐一亮起；蓄勢：狙擊鏡只留下目標一窗；主動作：槍口閃光後彈道貫穿窗格；揭示：命中 50 傷害；退場：窗光熄滅。',d=>`
        <div class="sn11-building"><i></i><i></i><i></i><i></i></div><div class="sn11-scope"><span>+</span></div><div class="sn11-flash">✦</div><div class="sn11-line"></div><div class="sn11-mark">${esc(d.target || '對手')}</div>`, '狙擊・50 傷害');
    scene('v10IceLast','入場：冰淇淋站在逐格縮短的生命尺上；蓄勢：最後一格結成透明冰晶；主動作：冰晶炸成尖刺直衝對手；揭示：只剩 1 HP 與反擊傷害；退場：刺片溶成水。',()=>`
        <div class="il11-bar"><i></i><i></i><i></i><i></i><i></i></div><div class="il11-cone">🍦</div><div class="il11-crystal">◆</div><div class="il11-spikes">✦ ✦ ✦</div><div class="il11-one">HP 1</div>`, '生命降至 1・失去生命的 60% 轉為傷害');
    scene('v10BeakerBurn','入場：兩隻燒杯放上天平；蓄勢：傷害砝碼壓低左側；主動作：導管把傷害轉成發亮藥液；揭示：右側最大生命上升；退場：天平歸零。',()=>`
        <div class="bb11-scale"></div><div class="bb11-weight">傷害</div><div class="bb11-tube"></div><div class="bb11-flask"><i></i></div><div class="bb11-gain">MAX HP ↑</div>`, '下次受到的傷害轉為最大生命');
    scene('v10PhoenixRise','入場：燒焦的羽毛飄落；蓄勢：羽軸迸出一顆心跳火點；主動作：成功時火點長出完整火鳥，失敗時被灰覆蓋；揭示：實際復活結果；退場：火羽飛離。',d=>`
        <div class="pr11-feather">╱╱╱</div><div class="pr11-heart">♥</div><div class="pr11-ash">灰</div><div class="pr11-bird"><i></i><b>鳳</b><i></i></div><div class="pr11-spark">✦ ✦</div>`,d=>d.result);
    scene('v10PhoenixFlame','入場：鳳凰尾羽像火柴排成扇形；蓄勢：第一根尾羽點燃整排；主動作：火舌先劃過敵牌再折回我方；揭示：返程火焰結成護盾；退場：餘燼落下。',()=>`
        <div class="pf11-feathers"><i></i><i></i><i></i><i></i></div><div class="pf11-flame">焰</div><div class="pf11-loop"></div><div class="pf11-enemy">敵</div><div class="pf11-shield">盾</div>`, '下次攻擊依造成傷害 ×80% 獲得護盾');
    scene('v10PhoenixDive','入場：地面映出掠過的巨大鳥影；蓄勢：鏡頭仰望鳳凰盤旋成火環；主動作：鳥影縮成尖錐垂直俯衝；揭示：敵方地面炸開；退場：煙柱掠出畫格。',d=>`
        <div class="pd11-shadow"></div><div class="pd11-ring"></div><div class="pd11-bird">鳳凰</div><div class="pd11-trail"></div><div class="pd11-ground">${esc(d.target || '對手')}</div><div class="pd11-crater">轟！</div>`, '造成 80–200% ATK 傷害');
    scene('v10PhoenixAge','入場：火鳥的舊羽落在年曆上；蓄勢：年曆快速翻頁；主動作：新羽從舊羽中央抽長並點亮翼尖；揭示：攻擊力增加；退場：羽片劃出火線。',()=>`
        <div class="pa11-calendar"><i>Ⅰ</i><i>Ⅱ</i><i>Ⅲ</i></div><div class="pa11-old">舊羽</div><div class="pa11-new">新羽</div><div class="pa11-wings">╱　╲</div><div class="pa11-atk">ATK +10</div>`, '攻擊力 +10');
    scene('v10FistPassive','入場：拳的爆擊數字投在拳館牆上；蓄勢：指針從當前值推進到 55%；主動作：警鈴敲響達標線；揭示：進化門檻達成；退場：鏡頭移向既有拳王進化動畫。',d=>`
        <div class="fp11-gauge"><span>0</span><b>55%</b></div><div class="fp11-needle"></div><div class="fp11-bell">！</div><div class="fp11-rate">${esc(d.rate)}%</div><div class="fp11-ready">進化門檻達成</div>`,d=>`爆擊率 ${d.rate}%・準備進化`);
    scene('v10FistPunch','入場：拳館的吊沙包搖入畫面；蓄勢：拳套沿螺旋線後撤；主動作：拳套從下往上打穿沙包；揭示：爆擊刻度增加 5%；退場：沙包向後盪出。',d=>`
        <div class="fu11-chain"></div><div class="fu11-bag">${esc(d.target || '對手')}</div><div class="fu11-glove">拳</div><div class="fu11-spiral"></div><div class="fu11-five">爆擊 +5%</div>`, '爆擊率 +5%・造成 ATK 傷害');
    scene('v10FistSuper','入場：擂台四角同時亮燈；蓄勢：拳影分成三個節拍；主動作：三拳按不同角度連續追擊；揭示：爆擊率與倍率一起上升；退場：燈光逐盞關閉。',()=>`
        <div class="fs11-ring"></div><div class="fs11-hit h1">一</div><div class="fs11-hit h2">二</div><div class="fs11-hit h3">三</div><div class="fs11-target">靶</div><div class="fs11-up">+10% / +10%</div>`, '爆擊率 +10%・倍率 +10%');
    scene('v10GalileoFar','入場：天文台圓頂打開；蓄勢：望遠鏡轉向來襲彈道；主動作：鏡片折光顯出安全空隙，伽利略側身穿過；揭示：彈道反射回去；退場：圓頂合上。',()=>`
        <div class="gf11-dome"></div><div class="gf11-scope">望遠鏡</div><div class="gf11-ray">➤</div><div class="gf11-gap"></div><div class="gf11-figure">伽利略</div><div class="gf11-return">↗ 反射</div>`, '80% 閃避下次攻擊・成功時 60% 反彈');
    scene('v10SunStorm','入場：太陽表面出現黑子；蓄勢：磁力線在黑子間扭結；主動作：日冕拋出電漿浪掃過技能欄；揭示：技能欄熔上沉默封印；退場：光浪穿出畫面。',()=>`
        <div class="ss11-sun"><i></i><i></i></div><div class="ss11-field"></div><div class="ss11-wave"></div><div class="ss11-skills"><b>技一</b><b>技二</b><b>技三</b></div><div class="ss11-silence">沉默</div>`, '40 傷害・沉默 2 回合');
    scene('v10LiDrink','入場：月下酒杯與李白的影子相對；蓄勢：酒杯旋轉停在判定線；主動作：成功時酒液成劍射出，失手時灑回本人；揭示：實際傷害；退場：空杯落桌。',d=>`
        <div class="ld11-moon"></div><div class="ld11-shadow">李白</div><div class="ld11-cup">酒</div><div class="ld11-splash">${/失手/.test(d.result) ? '↙' : '↗'}</div><div class="ld11-mark">${esc(d.result)}</div>`,d=>d.result);
    scene('v10LiPoem','入場：竹簡一片片落成詩行；蓄勢：墨滴停在句末；主動作：每片竹簡依序翻起，字化成飛刀射出；揭示：攻擊增幅；退場：空白竹簡合攏。',()=>`
        <div class="lp11-slats"><i>舉</i><i>杯</i><i>邀</i><i>明</i><i>月</i></div><div class="lp11-drop">●</div><div class="lp11-blade">➤</div><div class="lp11-ink">詩成</div><div class="lp11-atk">ATK +5</div>`, '60 傷害・ATK +5');
    scene('v10LiReturn','入場：兩個時間畫框一新一舊；蓄勢：詩頁夾在畫框間逆向飄動；主動作：時間線折回，舊畫框翻到前方；揭示：李太白卡牌現身；退場：新畫框暗下。',()=>`
        <div class="lr11-now">現在<br>李白</div><div class="lr11-then">過去<br>李太白</div><div class="lr11-timeline"></div><div class="lr11-page">若能重來</div><div class="lr11-arrow">↶</div>`, '李太白加入手牌');
    scene('v10OppenPlan','入場：機密檔案櫃拉開；蓄勢：八份研究報告逐份歸檔；主動作：印章落在最新報告上；揭示：進度達八時原子彈許可證翻出；退場：檔案櫃鎖上。',d=>`
        <div class="op11-drawer">MANHATTAN<br>PROJECT</div><div class="op11-folders">${Array.from({length:8},(_,i)=>`<i class="${i < Number(d.plan) ? 'done' : ''}">${i+1}</i>`).join('')}</div><div class="op11-stamp">機密</div><div class="op11-license">原子彈<br>許可</div>`,d=>Number(d.plan) >= 8 ? `計畫 ${d.plan}・原子彈解鎖` : `計畫值增加至 ${d.plan}`);
    scene('v10OppenDevelop','入場：半完成的防護工事剖面圖升起；蓄勢：施工尺對齊缺口；主動作：鋼板逐片沿缺口鉚接；揭示：護盾 100 與計畫 +1；退場：工事圖收進藍圖筒。',()=>`
        <div class="od11-cross"><i></i><i></i><i></i></div><div class="od11-ruler"></div><div class="od11-plates"><b></b><b></b><b></b></div><div class="od11-bolt">✚</div><div class="od11-value">護盾 100</div>`, '計畫值 +1・護盾 +100');
    scene('v10OppenDeath','入場：三頁絕密命令呈扇形攤開；蓄勢：計畫值化成紅線選中對應頁；主動作：被選命令送入控制台，核心亮起；揭示：只展示該次實際效果；退場：未選命令碎成灰。',d=>`
        <div class="ot11-orders">${['低<br>80 傷害','中<br>治療＋傷害','高<br>護盾＋傷害'].map((label,i)=>`<i class="${i === (Number(d.plan) < 3 ? 0 : Number(d.plan) <= 6 ? 1 : 2) ? 'selected' : ''}">${label}</i>`).join('')}</div><div class="ot11-selector" style="--order:${Number(d.plan) < 3 ? 0 : Number(d.plan) <= 6 ? 1 : 2}"></div><div class="ot11-console">計畫 ${esc(d.plan)}</div><div class="ot11-core">✦</div><div class="ot11-signal"></div>`,d=>d.result);
    scene('v10Orange','入場：車站人潮中只留下父親的背影；蓄勢：背影吃力越過月台欄杆到對面買橘子；主動作：他抱著橘子慢慢翻回並交到孩子手裡；揭示：吃到或落空的實際判定；退場：列車窗框滑過。',d=>`
        <div class="or11-station"></div><div class="or11-father"><i></i><b>父親</b></div><div class="or11-barrier"></div><div class="or11-stall">橘子攤</div><div class="or11-bundle">●●●</div><div class="or11-child">孩子</div><div class="or11-window"></div>`,d=>`${d.result} ${d.bonus}`,[300,1510,3150,5050]);
    scene('v10Curry','入場：球場三分線和 30 號球衣背影亮起；蓄勢：快速運球後從三分線外急停出手；主動作：球沿高拋弧越過防守伸手；揭示：命中時網袋翻起、失手時彈框；退場：球場燈熄。',d=>`
        <div class="cu11-court"></div><div class="cu11-jersey">30</div><div class="cu11-defender">防守</div><div class="cu11-ball"></div><div class="cu11-arc"></div><div class="cu11-hoop"><i></i></div><div class="cu11-net">${/未命中/.test(d.result) ? '彈框' : 'SWISH!'}</div>`,d=>d.result,[270,1570,3220,5150]);
    scene('v10MonaSacrifice','入場：霧中山稜與三處尚未點亮的族人火炬；蓄勢：莫那魯道的剪影走向樹下，繩影垂落；主動作：畫面切黑，以一聲鼓點帶過犧牲，三支巴萬火炬依序燃起；揭示：巴萬三名進備戰；退場：山霧覆蓋剪影。',()=>`
        <div class="mo11-ridge"></div><div class="mo11-figure">莫那魯道</div><div class="mo11-tree"></div><div class="mo11-rope"></div><div class="mo11-cut"></div><div class="mo11-torches"><i>巴萬</i><i>巴萬</i><i>巴萬</i></div>`, '莫那魯道犧牲・巴萬 ×3 加入備戰區',[340,1700,3300,5250]);
})(window);
