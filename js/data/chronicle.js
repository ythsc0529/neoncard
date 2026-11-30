/* Manga presentation. All dialogue comes from story.js. */
(function (root) {
    const frame = (lines, scene, caption) => ({ type: 'frame', lines, scene, caption });
    const view = (id, title, hint, scene, frames) => ({ id, title, hint, scene, frames });
    const focus = (id, views) => ({ type: 'focus', id, views });
    const chapters = {
        main_1: { place: '破碎程式碼荒原', color: '#ee533c', cover: 'wasteland', nodes: {
            0: [frame([0,1],'wasteland','破碎程式碼荒原'),focus('cliff',[
                view('counter','懸崖邊','跟隨握著計數器的身影','counter',[frame([2],'counter','臨界點之前')]),
                view('particles','身後的聲音','轉身看看躁動的粒子','einstein',[frame([3,4],'einstein','身後的聲音'),frame([5],'einstein','不確定性')])
            ]),frame([6,7],'physicists','理性與迷因'),frame([8,9],'radio','前線通訊'),frame([10],'silence','訊號中斷'),frame([11],'resolve','準備戰鬥')],
            2: [frame([0],'aftermath','戰後'),focus('carriage',[
                view('window','窗邊座位','看看計數器的變化','window',[frame([1,2],'window','下一個臨界點')]),
                view('corner','車廂角落','跟隨洗牌的聲音','dealer',[frame([3,4],'dealer','再來一次？'),frame([5,6],'cards','好戲才剛開始')])
            ])]
        }},
        main_2: { place: '手搖飲流域', color: '#efb82d', cover: 'valley', nodes: {
            0: [frame([0,1,2],'valley','半糖少冰的流域'),focus('train',[
                view('bandage','包紮中的座位','看看傷員的狀況','nurse',[frame([3,4],'nurse','拋物線係數不對')]),
                view('supplies','窗邊的討論','聽聽隊伍的盤點','window',[frame([5,6],'window','距離臨界點'),frame([7,8],'jobs','蘋果庫存'),frame([9,10,11],'powerbank','高階研發？')])
            ]),frame([12,13],'alarm','列車警報'),frame([14],'trainstop','珍珠沼澤'),frame([15,16,17],'vendors','攔路者'),frame([18,19,20],'tea','過路費'),frame([21,22,23,24],'gentleman','理智在燃燒')],
            2: [frame([0,1,2,3],'hunter','獵場的主人'),frame([4,5,6,7],'standoff','一觸即發'),frame([8,9,10],'vampire','天色暗了'),frame([11,12,13],'wolf','狼爪'),frame([14,15],'clash','獵刀與利爪'),frame([16,17],'chin','控制技能！')],
            4: [frame([0,1],'trainhit','撤退'),frame([2,3,4],'truce','戰後的流域'),frame([5,6],'hunter','尋找基地'),frame([7,8,9],'journey','更奇怪的人'),frame([10,11],'dealer','隊伍的最後'),frame([12,13],'blackcard','袖中的秘密'),frame([14],'sleep','遙遠的倒數'),frame([15],'valley','第二章 完')]
        }},
        main_3: { place: '至高數據塔', color: '#a8b6e9', cover: 'tower', nodes: {
            0: [frame([0,1,2],'tower','至高數據塔'),frame([3,4],'doctor','失敗了？'),frame([5,6,7],'woundedwolf','戰略性撤退'),frame([8,9],'doctor','標準作業程序'),frame([10,11],'scalpel','恢復力太差'),frame([12,13],'confrontation','神話並不稀奇')],
            1: [focus('hall',[
                view('feast','大廳另一側','跟隨地面的震動','glutton',[frame([0,1,2],'glutton','飢餓的盟友'),frame([3],'doctor','還有一個……')]),
                view('throne','大廳中央','看看那張巨大的王座','sleep',[frame([4,5,6],'sleep','沉睡的週期')])
            ]),frame([7,8,9],'singer','刺耳的旋律'),frame([10,11,12,13],'scheme','清理計畫'),frame([14,15,16],'recruits','預備隊抵達')],
            3: [frame([0,1],'purge','數據抹殺'),frame([2,3],'debris','執行完畢'),frame([4,5,6],'awake','少年醒了'),frame([7,8,9],'peter','怨念'),frame([10,11,12],'throne','頂標'),frame([13,14,15],'target','穿越空間')],
            4: [frame([0,1,2],'collapse','手搖飲流域邊緣'),frame([3,4],'rescue','因果律武器'),frame([5,6,7],'writing','超綱題'),frame([8,9],'scheme','誰去？'),frame([10,11,12],'elevator','電梯門關上'),frame([13,14],'countdown','第三章 完')]
        }},
        main_4: { place: '草東街', color: '#9eb9a5', cover: 'c4-street', nodes: {
            0: [frame([0,1],'c4-arrival','離開手搖飲流域'),frame([2],'c4-street','草東街'),focus('street',[
                view('song','街角的聲音','聽聽斑駁牆邊的歌聲','c4-guitarist',[frame([3,4],'c4-guitarist','前人們都說過了'),frame([5],'c4-song-heal','稍作喘息')]),
                view('complaint','隊伍的牢騷','看看賈伯斯的最後一顆蘋果','c4-last-apple',[frame([6],'c4-last-apple','文青濾鏡')])
            ]),frame([7],'c4-tavern-door','山海')],
            1: [frame([0,1],'c4-tavern','怪人谷的日常'),frame([2,3],'c4-li-bai','將進酒'),frame([4],'c4-table-smash','喝酒判定'),frame([5,6,7],'c4-wang','角落裡的抓狂'),frame([8,9],'c4-self-stun','從從容容'),frame([10,11],'c4-doctor-corner','冰冷的聲音'),frame([12,13,14],'c4-tavern-standoff','老朋友'),frame([15,16],'c4-wang-rush','匆匆忙忙'),frame([17,18,19],'c4-dome-strike','小巨蛋'),frame([20,21],'c4-counter-seven','夠了！'),frame([22,23,24],'c4-card-demand','回收黑牌')],
            2: [frame([0,1,2],'c4-card-dispute','交，還是不交？'),frame([3,4],'c4-cleaning','清理程序'),frame([5,6,7],'c4-ssr-arrival','課長來了'),frame([8],'c4-two-draws','兩張牌'),frame([9,10],'c4-dimensional-entry','天花板之上的黑影'),frame([11,12],'c4-dimension-loss','降維'),frame([13,14,15],'c4-rogue-sop','清理一切異常'),frame([16,17],'c4-black-hole','五回合後'),frame([18],'c4-counter-eight','臨界點：8'),frame([19,20,21],'c4-retreat-orders','帶他們撤退'),frame([22,23],'c4-death-light','完全解禁')],
            4: [frame([0],'c4-subspace','亞空間'),frame([1,2],'c4-dealer-outcry','我受夠了'),frame([3,4],'c4-card-slam','黑牌上桌'),frame([5,6],'c4-red-shadow','濾鏡碎裂'),frame([7,8,9],'c4-self-strike','只剩 1 點血'),frame([10],'c4-pressure','無形壓力'),frame([11,12],'c4-three-collision','三股數據流'),frame([13],'c4-error','邏輯鏈斷裂'),frame([14,15],'c4-fracture','大當機'),frame([16,17],'c4-revival-die','廢墟之下'),frame([18,19,20],'c4-exam','遙遠的至高數據塔'),frame([21,22],'c4-peter-pro','第四章 完')]
        }},
        main_5: { place: '資源回收筒', color: '#d8b65c', cover: 'c5-golden-road', nodes: {
            0: [frame([0,1],'c5-whiteout','草東街，已被抹除'),frame([2],'c5-red-remains','白色世界裡的紅影')],
            1: [frame([0,1],'c5-dump','承擔者的背影'),focus('survivors',[
                view('watch','廢棄機櫃旁','看看停擺的懷錶','c5-survivors',[frame([2],'c5-survivors','傷痕與停擺')]),
                view('apples','隊伍後方','聽聽賈伯斯的盤點','c5-empty-apples',[frame([3],'c5-empty-apples','蘋果，全沒了')])
            ]),frame([4,5],'c5-burden-back','是他擋下來的'),frame([6,7],'c5-burden-cracks','被動疊加的重擔'),frame([8,9,10],'c5-burden-heal','我還行'),frame([11,12],'c5-strategist','機櫃頂上的軍師'),frame([13,14],'c5-zhou-fan','只是喜歡看戲'),frame([15,16],'c5-single-draw','妙計：一張牌')],
            2: [frame([0,1,2],'c5-pro-orbit','至高數據塔'),frame([3,4,5],'c5-judgment-hand','頂標之上'),frame([6,7],'c5-exam-rain','滿級分'),frame([8,9,10],'c5-k-dive','K 型戰機'),frame([11,12,13],'c5-l-transform','回合結束：姿態切換')],
            3: [frame([0,1,2],'c5-no-tank','審判，正在逼近'),frame([3,4,5],'c5-call','呼喚'),frame([6,7,8],'c5-ur-entrance','金色裂縫'),frame([9,10,11],'c5-black-credit','大課長的黑卡'),frame([12,13,14],'c5-quarter-hit','最大血量的四分之一'),frame([15,16,17],'c5-card-rain','暴力印卡'),frame([18,19,20],'c5-army','免洗筷大軍'),frame([21,22],'c5-red-charge','十層承擔'),frame([23,24,25],'c5-golden-road','暴怒：黃金大道'),frame([26],'c5-plan-again','軍師，再次出牌')],
            5: [frame([0,1,2],'c5-shark-card','再抽一張'),frame([3,4,5],'c5-shark-bite','後期，已經到了'),frame([6],'c5-shark-fin','第五章 完')]
        }},
        main_6: { place: '資源回收筒與數據塔交界', color: '#94abc5', cover: 'c6-eye-emerges', nodes: {
            0: [frame([0,1,2],'c6-meteor','暴怒，直指塔頂'),frame([3,4,5],'c6-tower-impact','150 真傷 / 200 護盾'),frame([6,7],'c6-ruler','分科：500'),frame([8,9],'c6-burden-fall','承擔，墜落')],
            1: [frame([0,1,2],'c6-army-orders','混亂的盛宴'),frame([3,4],'c6-fin-behind','水窪後方'),frame([5,6],'c6-three-swallowed','一次，三個'),frame([7,8],'c6-whale-prey','下一個目標'),frame([9,10],'c6-miscalculation','中立野怪失控')],
            2: [frame([0,1,2,3],'c6-eye-emerges','凝視深淵'),frame([4,5,6],'c6-vip-sealed','洞察：封禁一回合'),frame([7,8,9],'c6-iru-entrance','伊魯帕恩'),frame([10,11,12],'c6-shark-shoulder','堅韌'),frame([13,14,15],'c6-blood-sacrifice','血祭'),frame([16],'c6-jobs-reaction','血越少，打越痛？')],
            3: [frame([0,1],'c6-last-resort','死亡的鐵道'),frame([2,3,4],'c6-steam-arrival','廢棄的鐵軌'),frame([5,6,7],'c6-bento','火車便當：50 護盾'),frame([8,9],'c6-train-charge','無人駕駛'),frame([10,11,12],'c6-die-rise','死亡骰子'),frame([13,14],'c6-six','最後停在：6'),frame([15,16],'c6-causal-ray','一半現有生命的代價'),frame([17,18],'c6-mutual-destruction','同歸於盡')],
            5: [frame([0,1],'c6-eye-above','最終的倒數'),focus('sky',[
                view('eye','低空的凝視','看看尚在充能的魔眼','c6-eye-charge',[frame([2],'c6-eye-charge','弱點破解，充能中')]),
                view('tower','塔頂的資料','抬頭看看更高的天際','c6-second-judgment',[frame([3],'c6-second-judgment','第二次審判之前')])
            ]),frame([4,5],'c6-footsteps','沒有能扛傷害的人了'),frame([6,7],'c6-red-return','1 HP / 1000 ATK'),frame([8,9,10],'c6-eye-alarm','第六章 完')]
        }},
        main_7: { place: '資源回收筒', color: '#cf7772', cover: 'c7-three-rifts', nodes: {
            0: [frame([0,1,2],'c7-red-advance','無差別的紅光'),frame([3,4],'c7-defense-failure','防禦協議失效'),frame([5,6],'c7-pressure-all','共機擾台'),frame([7,8],'c7-poverty','沒有邏輯的錯誤')],
            1: [frame([0,1,2],'c7-eye-lock','絕對防禦的崩潰'),frame([3,4],'c7-death-ray','300 點真實傷害'),frame([5,6,7],'c7-red-collapse','紅色外殼，解體'),frame([8,9],'c7-emp','無聲的海嘯'),frame([10,11],'c7-shield-strip','護盾碎裂，HP 仍是 300'),frame([12,13],'c7-hidden-barrel','就是現在'),frame([14,15],'c7-sniper','赫特的等待')],
            3: [frame([0,1],'c7-bullet','致命爆擊'),frame([2,3,4],'c7-eye-shatter','神話級，陣亡'),frame([5,6,7,8],'c7-victory-above','燃盡與抽卡'),frame([9,10,11],'c7-burning-card','最後一個程序'),frame([12,13],'c7-reverse-galaxy','另一種摧毀'),frame([14,15],'c7-black-eyes','是備取')],
            4: [frame([0,1,2],'c7-waiting-domain','備取的煉獄'),frame([3,4],'c7-waiting-jobs','備取第 13 名'),frame([5],'c7-waiting-numbers','45 / 2 / 99'),frame([6,7],'c7-waiting-descent','永無止盡的審查'),focus('waiting',[
                view('reason','理性的裂縫','跟隨抱住頭的身影','c7-waiting-einstein',[frame([8],'c7-waiting-einstein','無法計算的等待')]),
                view('credit','失效的黑卡','看看不再有用的資本','c7-waiting-ur',[frame([9],'c7-waiting-ur','資格審查中')])
            ]),frame([10,11],'c7-waiting-one','備取第 1 名'),frame([12,13,14],'c7-cardboard','盲牌的奇蹟'),frame([15,16,17],'c7-unlisted','沒有號碼的小個子'),frame([18,19],'c7-old-deck','50 HP / 10 ATK'),frame([20,21],'c7-three-draws','抽卡：三張')],
            6: [frame([0,1],'c7-three-rifts','灰白世界裡的三道裂縫'),frame([2],'c7-three-mysteries','酒氣、金屬、空白'),frame([3,4,5],'c7-card-grin','第七章 完')]
        }}
    };
    function getPlan(chapterId, nodeIndex) { return chapters[chapterId]?.nodes[nodeIndex] || null; }
    function createState() { return { step: 0, active: null, offset: 0, seen: {}, entries: [] }; }
    function pending(plan, state) {
        const step = plan[state.step];
        if (!step) return { type: 'end' };
        if (step.type === 'frame') return { type: 'next', frame: step };
        if (state.active) return { type: 'next', frame: step.views.find(v => v.id === state.active).frames[state.offset] };
        return { type: 'choice', group: step, seen: state.seen[step.id] || [] };
    }
    function act(plan, state, action) {
        const next = pending(plan, state);
        if (next.type === 'choice') {
            if (action?.type !== 'choose' || next.seen.includes(action.id)) return false;
            const selected = next.group.views.find(v => v.id === action.id);
            if (!selected) return false;
            state.active = selected.id; state.offset = 0;
            state.entries.push({ type: 'heading', title: selected.title });
            return true;
        }
        if (next.type !== 'next' || action?.type !== 'next') return false;
        state.entries.push(next.frame);
        const step = plan[state.step];
        if (step.type === 'focus') {
            const selected = step.views.find(v => v.id === state.active);
            state.offset++;
            if (state.offset === selected.frames.length) {
                (state.seen[step.id] ||= []).push(selected.id);
                state.active = null; state.offset = 0;
                if (state.seen[step.id].length === step.views.length) state.step++;
            }
        } else state.step++;
        return true;
    }
    function restore(plan, actions) {
        const state = createState(), valid = [];
        for (const action of Array.isArray(actions) ? actions.slice(0,300) : []) {
            if (!act(plan, state, action)) break;
            valid.push(action);
        }
        return { state, actions: valid };
    }
    // A scroll-reading run ends only at an explicit perspective choice or passage end.
    function flow(plan, state, actions) {
        while (pending(plan,state).type === 'next') {
            const action = { type: 'next' };
            act(plan,state,action);
            actions.push(action);
        }
        return pending(plan,state);
    }
    function route(page, chapterId, nodeIndex) {
        const preview = typeof location !== 'undefined' && location.pathname.startsWith('/preview/');
        if (preview) return `/preview/${page}?chapter=${encodeURIComponent(chapterId)}&node=${nodeIndex}`;
        return page;
    }
    function prepareBattle(storage) {
        storage.setItem('gameMode','story');
        for (const key of ['fromCompetitiveMode','isBotRankedMatch','isRankedMatch','botMatchName']) storage.removeItem(key);
    }
    const api = { chapters, getPlan, createState, pending, act, restore, flow, route, prepareBattle };
    root.Chronicle = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
