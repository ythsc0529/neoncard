// Local-only visual fixtures. Never loaded by the game or copied into www.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const profile = { uid: 'preview-only', displayName: '墨線玩家', exp: 680, level: 7, trialClaims: [1,2],
    inventory: { money: 2400, landDeed: 120, drawNormal: 10, drawPremium: 3, drawSpecial: 2, passToken: 0 },
    battlePass: { points: 325, premiumActive: false, claimed: { free: [1,2], premium: [] } },
    trialClaimed: [1,2], claimedTrialLevels: [1,2], ownedCharacters: ['戰士'], characters: {}, titles: [],
    dailyResetTime: {}, missions: {}, dailyStats: {}, stats: {} };
const icons = fs.readFileSync(path.join(root,'js/core/userProfile.js'),'utf8').split('const UserProfile')[0];
const mock = `<script>${icons}
const fixtureProfile = ${JSON.stringify(profile)};
window.AuthManager = { init(){}, onAuthChanged(fn){ document.addEventListener('DOMContentLoaded',()=>fn({uid:'preview-only'})); }, getCurrentUser(){return {uid:'preview-only'}} };
window.UserProfile = { getProfile:async()=>structuredClone(fixtureProfile), updateProfile:async(_,data)=>Object.assign(fixtureProfile,data), getExpRequirement:level=>[10,40,80,150,250,380,570,700,870][level]||1070 };
window.NotificationManager = { refresh(){}, update(){}, init(){} };
window.SoundManager = { play(){}, init(){} };
</script>`;
function preview(name, mobile, searchParams = new URLSearchParams()) {
    let html = fs.readFileSync(path.join(root, name + '.html'), 'utf8');
    const originalHtml = html;
    const allowInline = ['characters','team','strategy','missions','story_menu','story_runner','redeem'].includes(name);
    html = html.replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, (tag, attrs) => {
        const src = attrs.match(/src="([^"]+)"/)?.[1];
        if (!src) return allowInline || name === 'player' && tag.includes("get('fromBattle')") ? tag : '';
        return /^(js\/data\/|js\/theme|js\/ui\/(chronicleArt|chronicleReader|chronicleMenu|comicMotion|signatureMotion|characterSignatureMotion|signatureStoryboards|shop|trial|pass))/.test(src) ? tag : '';
    });
    html = html.replace('<head>', '<head><base href="/">' + mock);
    if (name === 'story_menu' || name === 'story_runner') {
        // Preview progress is isolated from the player's real local/cloud progress.
        html = html.replace('<script src="js/data/story.js"></script>', `<script src="js/data/story.js"></script><script>
            getStoryProgress = function() {
                let progress;
                try { progress = JSON.parse(sessionStorage.getItem('preview:storyProgress')); } catch {}
                if(!progress?.unlockedNodes || !progress?.completedNodes) progress={unlockedNodes:{},completedNodes:{}};
                const fixture=${JSON.stringify(['fresh','reading','finished'].includes(searchParams.get('storyState')) ? searchParams.get('storyState') : 'open')};
                if(fixture==='fresh') return {unlockedNodes:{main_1_0:true},completedNodes:{}};
                if(fixture==='reading' || fixture==='finished') {
                    progress={unlockedNodes:{},completedNodes:{}};
                    STORY_CHAPTERS.filter(c=>c.type==='main').forEach((c,ci)=>c.nodes.forEach((_,i)=>{
                        if(fixture==='finished'||ci<2){progress.unlockedNodes[c.id+'_'+i]=true;progress.completedNodes[c.id+'_'+i]=true;}
                        if(fixture==='reading'&&ci===2&&i<2){progress.unlockedNodes[c.id+'_'+i]=true;if(i===0)progress.completedNodes[c.id+'_'+i]=true;}
                    }));
                    return progress;
                }
                STORY_CHAPTERS.filter(c=>window.Chronicle?.chapters[c.id]).forEach(c=>c.nodes.forEach((_,i)=>progress.unlockedNodes[c.id+'_'+i]=true));
                return progress;
            };
            saveStoryProgress = function(progress) {
                const updated=new Set(STORY_CHAPTERS.filter(c=>window.Chronicle?.chapters[c.id]).map(c=>c.id));
                for(const id of Object.keys(progress.unlockedNodes)) if(!updated.has(id.slice(0,id.lastIndexOf('_')))) delete progress.unlockedNodes[id];
                sessionStorage.setItem('preview:storyProgress',JSON.stringify(progress));
            };
        </script>`);
    }
    const isMain = name === 'index';
    let boot = `document.querySelectorAll('#pageLoading,#resourcePreloader,#privacyModal,#authOverlay,#pgLoading').forEach(el=>el.style.display='none');
        document.querySelectorAll('#mainMenu,#shopPage,#trialPage,#passPage,#teamPage,#missionsPage,#playerPage,#profilePage').forEach(el=>el.style.display='block');`;
    if (name === 'story_menu') boot += `
        const trialBar=document.createElement('div');
        trialBar.style.cssText='padding:12px 18px;background:#f3c644;color:#171717;border-bottom:3px solid #171717;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px;font-size:14px';
        trialBar.innerHTML='<span>本機漫畫試讀 · 收錄 '+STORY_CHAPTERS.filter(c=>window.Chronicle?.chapters[c.id]).length+' 話</span><button type="button" style="padding:7px 10px;border:2px solid #171717;background:#fffdf7;color:#171717;font:inherit;cursor:pointer">重置試讀進度</button>';
        const fixtureSelect=document.createElement('select');
        fixtureSelect.setAttribute('aria-label','試讀情境');
        fixtureSelect.style.cssText='max-width:100%;padding:7px;border:2px solid #171717;background:#fffdf7;font:inherit';
        fixtureSelect.innerHTML='<option value="open">全部開放</option><option value="fresh">首次閱讀</option><option value="reading">閱讀中</option><option value="finished">全部讀畢</option>';
        fixtureSelect.value=new URLSearchParams(location.search).get('storyState')||'open';
        fixtureSelect.onchange=()=>{const target=new URL(location.href);target.searchParams.set('storyState',fixtureSelect.value);location.href=target.href;};
        trialBar.appendChild(fixtureSelect);
        trialBar.querySelector('button').onclick=()=>{
            sessionStorage.removeItem('preview:storyProgress');
            sessionStorage.removeItem('preview:neonCardComicDeskV1');
            sessionStorage.removeItem('preview:neonCardComicArrival');
            STORY_CHAPTERS.filter(c=>window.Chronicle?.chapters[c.id]).forEach(c=>c.nodes.forEach((_,i)=>sessionStorage.removeItem('preview:neonCardComicReaderV1:'+c.id+':'+i)));
            location.reload();
        };
        document.body.prepend(trialBar);`;
    if (isMain) boot += `document.getElementById('statsCard').classList.remove('hidden');document.getElementById('mainMenuRankName').textContent='骸 II';`;
    if (isMain && ['login', 'loading', 'error'].includes(searchParams.get('authState'))) {
        const screenCode = originalHtml.slice(originalHtml.indexOf('function showScreen(screen)'), originalHtml.indexOf('function showMain(user, profile)'));
        const errorCode = originalHtml.slice(originalHtml.indexOf('function showLoginError(message)'), originalHtml.indexOf('// ── App Init'));
        const loginCode = originalHtml.slice(originalHtml.indexOf('async function handleGoogleSignIn()'), originalHtml.indexOf('// ── First-time Setup'));
        boot += `${screenCode}\n${errorCode}\n${loginCode}
            window.handleGoogleSignIn=handleGoogleSignIn;
            AuthManager.signInWithGoogle=async()=>{throw new Error('瀏覽器阻擋了 Google 登入視窗。請允許此網站的彈出式視窗，再按一次「使用 Google 登入」。')};
            showScreen(${JSON.stringify(searchParams.get('authState') === 'loading' ? 'loading' : 'login')});
            ${searchParams.get('authState') === 'error' ? `showLoginError('讀取雲端帳戶逾時，請確認網路連線後按「重新載入」。既有遊戲進度不會被重設。');` : ''}`;
    }
    if (name === 'profile') boot += `
        document.getElementById('nameDisplay').textContent='墨線玩家';
        document.getElementById('bioDisplay').textContent='喜歡用奇怪的組合打出漂亮的一局。歡迎一起挑戰！';
        document.getElementById('uidDisplay').textContent='preview-only';
        document.getElementById('joinDateDisplay').textContent='2026 年 6 月 12 日';
        document.getElementById('favCharsRow').innerHTML='<span class="fav-chip">勇者</span><span class="fav-chip">火星</span><span class="fav-chip">烏龍茶</span>';
        document.getElementById('profileLevel').textContent='7';document.getElementById('profileExp').textContent='680';document.getElementById('profileMoney').textContent='2,400';document.getElementById('profileDeeds').textContent='120';
        document.getElementById('friendList').innerHTML='<div class="friend-card"><div class="friend-card-row"><div class="friend-avatar">👤</div><div class="friend-info"><div class="friend-name">星軌旅人</div><div class="friend-bio">今晚有人要打一場嗎？</div><div>● 在線</div></div><div class="friend-actions"><button class="btn btn-sm btn-gold">邀請對戰</button><button class="btn btn-sm">查看</button></div></div><div class="friend-stats-bar">🏆 競賽 <b>67%</b>（12勝6敗）</div></div><div class="friend-card"><div class="friend-card-row"><div class="friend-avatar">👤</div><div class="friend-info"><div class="friend-name">撞球大師</div><div class="friend-bio">練習炸杆中</div><div>離線</div></div><div class="friend-actions"><button class="btn btn-sm">查看</button></div></div></div>';
    `;
    if (name === 'player') boot += `
        document.getElementById('heroName').textContent='星軌旅人';
        document.getElementById('heroBio').textContent='收藏星球牌，也喜歡和朋友研究新戰術。';
        document.getElementById('heroMeta').textContent='📅 加入於 2026 年 6 月 12 日';
        document.getElementById('uidText').textContent='UID: preview-friend';
        document.getElementById('heroLevel').textContent='LV. 12 / 星軌旅人';
        document.getElementById('favSection').style.display='block';
        document.getElementById('favChips').innerHTML='<div class="fav-chip">地球</div><div class="fav-chip">火星</div><div class="fav-chip">奧沙利文</div>';
        document.getElementById('rankTitleSection').style.display='block';
        document.getElementById('playerRankName').textContent='璀璨 III';
        document.getElementById('playerRankImg').style.display='none';
        document.getElementById('playerRankStars').textContent='★★★';
        document.getElementById('playerTitleBlock').style.display='block';
        document.getElementById('playerTitleImg').style.display='none';
        document.getElementById('playerTitleName').textContent='銀河挑戰者';
        document.getElementById('statsSection').style.display='block';
        document.getElementById('statsGrid').innerHTML='<div class="stat-card"><div class="stat-mode">🏆 競賽</div><div class="stat-rate">67%</div><div class="stat-detail">12勝 6敗</div></div><div class="stat-card"><div class="stat-mode">🌐 線上</div><div class="stat-rate">58%</div><div class="stat-detail">14勝 10敗</div></div>';
        document.getElementById('historySection').style.display='block';
        document.getElementById('historyList').innerHTML='<div class="match-item"><div class="match-result-badge win">勝</div><div class="match-info"><div class="match-opponent">對戰 墨線玩家</div><div class="match-meta">🏆 排位賽 · 勝利</div></div><div class="match-time">昨天</div></div>';
        document.getElementById('actionBar').innerHTML='<button class="btn btn-gold">邀請對戰</button><button class="btn">加為好友</button>';
    `;
    if (name === 'shop') boot += `const testBtn=document.createElement('button');testBtn.className='btn';testBtn.textContent='預覽十連動畫（測試資料）';testBtn.onclick=()=>showGachaModal(Array.from({length:10},(_,i)=>({name:['戰士','醫生','魔眼','伊魯帕恩'][i%4],rarity:i===9?'MYTHIC':i===8?'LEGENDARY':i%2?'RARE':'COMMON',type:'char',isDupe:i<3})));document.getElementById('shopPage').prepend(testBtn);`;
    if (name === 'game') {
        html = html.replace('</head>', '<script src="js/core/gameState.js"></script><script src="js/ui/animations.js"></script></head>');
        const profileCode = originalHtml.slice(originalHtml.indexOf('function openBattleProfile(uid)'), originalHtml.indexOf('function viewMyProfile()')).replace('`player.html?uid=', '`/preview/player.html?uid=');
        const surrenderCode = originalHtml.slice(originalHtml.indexOf('function surrenderBattle()'), originalHtml.indexOf('let isProcessing = false;', originalHtml.indexOf('function surrenderBattle()')));
        boot += `document.querySelectorAll('.modal-overlay,#selectionPhase,#loadingScreen').forEach(el=>el.classList.add('hidden'));
        document.getElementById('battleContainer').style.display='';
        Object.assign(GameState,{phase:'battle',mode:'classic',type:'pve',winner:null,currentPlayer:1,turnCount:8});
        GameState.player1.name='墨線玩家';GameState.player2.name='練習電腦';
        document.getElementById('player1Area').classList.add('active-turn');
        document.getElementById('mobileToggleBtn').onclick=()=>document.getElementById('battleContainer').classList.toggle('show-opponent-mobile');
        let isProcessing=false;
        function getLocalPlayerKey(){return 'player1'}
        function updateUI(){document.getElementById('surrenderBtn').disabled=GameState.phase!=='battle'}
        function updateBattleLog(){document.getElementById('battleLog').textContent=GameState.battleLog.map(entry=>entry.message).join('\\n')}
        ${profileCode}
        ${surrenderCode}
        window.surrenderBattle=surrenderBattle;
        document.getElementById('p1Name').onclick=()=>openBattleProfile('preview-only');
        document.getElementById('p2Name').onclick=()=>openBattleProfile('NPC_preview');
        const surrenderBtn=document.getElementById('surrenderBtn');surrenderBtn.classList.remove('hidden');
        Animations.victory=async name=>{document.getElementById('turnIndicator').textContent='投降：'+name+' 勝利';};
        const bar=document.createElement('div');bar.style.cssText='position:relative;z-index:10000;display:flex;gap:12px;padding:12px';
        const p1=document.getElementById('p1BattleCard'),p2=document.getElementById('p2BattleCard');
        for(const [name,type] of [['普通攻擊',null],['烈焰斬','damage'],['生命復甦','heal'],['鋼鐵壁壘','shield'],['夥伴召喚','summon']]){
          const b=document.createElement('button');b.className='btn';b.textContent=name;b.onclick=async()=>{b.disabled=true;await ComicMotion.combat({attacker:{name:'戰士'},defender:{name:'魔眼'},skill:type?{name,effect:{type}}:null,kind:type?'skill':'attack',source:p1,target:p2});b.disabled=false};bar.append(b);
        }document.body.prepend(bar);`;
    }
    html = html.replace('</body>', `<script>document.addEventListener('DOMContentLoaded',()=>{${boot}});</script></body>`);
    if (mobile) {
        const innerParams = new URLSearchParams();
        for (const key of ['chapter','node','storyState','authState']) if (searchParams.has(key)) innerParams.set(key,searchParams.get(key));
        const query = innerParams.size ? '?' + innerParams.toString().replaceAll('&','&amp;') : '';
        return `<!doctype html><html><head><title>390px / ${name}</title><style>body{margin:0;height:100vh;overflow:hidden;background:#ccc;display:grid;place-items:start center}iframe{width:min(390px,100vw);height:min(844px,100vh);border:0}</style></head><body><iframe src="/preview/${name}.html${query}" title="Mobile preview"></iframe></body></html>`;
    }
    return html;
}
http.createServer((req,res) => {
    try {
        const url = new URL(req.url,'http://localhost');
        if (url.pathname === '/signature-gallery.html') {
            res.writeHead(302, { Location: '/preview/signature-gallery.html' });
            return res.end();
        }
        if (url.pathname === '/preview/signature-gallery.html') {
            const galleryPath = path.join(__dirname, 'signature-gallery.html');
            if (!fs.existsSync(galleryPath)) {
                res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
                return res.end('本機動畫試映頁尚未建立');
            }
            res.setHeader('Content-Type','text/html; charset=utf-8');
            res.setHeader('Cache-Control','no-store');
            if (url.searchParams.has('mobile')) {
                return res.end('<!doctype html><html lang="zh-Hant"><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>手機預覽 / 專屬動畫試映室</title><style>body{margin:0;height:100vh;overflow:hidden;background:#d3d3d3;display:grid;place-items:start center}iframe{width:390px;height:min(844px,100vh);border:0;background:#fff}</style></head><body><iframe src="/preview/signature-gallery.html" title="390px 手機版專屬動畫試映室"></iframe></body></html>');
            }
            return res.end(fs.readFileSync(galleryPath, 'utf8'));
        }
        const match = url.pathname.match(/^\/preview\/(\w+)\.html$/);
        if (match && fs.existsSync(path.join(root,match[1]+'.html'))) {
            res.setHeader('Content-Type','text/html; charset=utf-8'); return res.end(preview(match[1],url.searchParams.has('mobile'),url.searchParams));
        }
        if (!/^\/(?:[\w-]+\.html|(?:css|js|pic|logo|audio|item_pic|race_pic|hao_pic)\/[^?]+)$/.test(url.pathname)) { res.writeHead(404); return res.end(); }
        const file = path.resolve(root,'.'+decodeURIComponent(url.pathname));
        if (!file.startsWith(root+path.sep)) { res.writeHead(403);return res.end(); }
        res.setHeader('Cache-Control','no-store');
        res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'})[path.extname(file)]||'application/octet-stream');
        fs.createReadStream(file).on('error',()=>res.end()).pipe(res);
    } catch(error) { res.writeHead(500);res.end(error.message); }
}).listen(4175,'127.0.0.1',()=>console.log('Visual fixtures: http://127.0.0.1:4175/preview/index.html'));
