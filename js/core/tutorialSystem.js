// Untimed lessons use the real battle. Only a victory after independent practice completes training.
const TutorialSystem = {
    isActive: false,
    currentStepIndex: 0,
    inspectionOpen: false,
    inspectionModals: new Set(),
    tutorialDeck: ['戰士', '赫特', '醫生'],
    enemyDeck: ['小混混', '戰士', '醫生'],
    steps: [
        { title: '先認識這場對戰', text: '你和對手各有 3 名角色。每次只有 1 名在戰鬥區，其餘待在備戰區。角色卡揭曉後會自動進入首發選擇。', trigger: 'onDrawCards', action: 'draw_revealed', target: '#animationOverlay' },
        { title: '選擇首發角色', text: 'HP 是生命值，ATK 是普攻傷害。先點第一張「戰士」：他有 100 HP、20 ATK，技能「砍一刀」造成 30 傷害。其餘兩張會留在備戰區。', trigger: 'onSelectionPhase', action: 'select_warrior', target: '#drawnCards .select-card:first-child' },
        { title: '讓戰士上場', text: '已選好的牌會有選取標記。按「確認選擇」後，戰士進入戰鬥區，赫特和醫生留在備戰區。', trigger: 'onSelectionPhase', action: 'click_confirm', target: '#confirmSelection' },
        { title: '先停下來看清楚', text: '教學沒有回合倒數，你可以慢慢讀。這場分成「認識牌桌、攻擊與技能、換人與防守、治療與實戰」四課。說明讀完才按繼續；需要操作時，照亮的地方就是這一步的目標。', trigger: 'onPlayerTurn', action: 'continue', target: '#p1BattleCard' },
        { title: '生命與攻擊怎麼看？', text: 'HP 是目前生命／生命上限，例如 100／100。受到傷害會減少目前生命，降到 0 就會退場。ATK 是普通攻擊的基礎傷害；技能傷害要看各技能說明，不一定等於 ATK。', trigger: 'onPlayerTurn', action: 'continue', target: '#p1BattleCard' },
        { title: '看懂對手', text: '對手的戰鬥區顯示同樣的 HP、ATK 和護盾。攻擊會打向對手目前上場的角色。', trigger: 'onPlayerTurn', action: 'continue', target: '#p2BattleCard' },
        { title: '備戰區是後援', text: '赫特和醫生還能上場。打倒對手目前的角色並不等於勝利；必須讓對手的戰鬥區和備戰區都沒有存活角色。', trigger: 'onPlayerTurn', action: 'continue', target: '#p1Standby' },
        { title: '先做一個判斷', text: '輪到你時，哪一種說法正確？', trigger: 'onPlayerTurn', action: 'quiz', answers: [{ label: '每回合可普攻，再用所有技能', correct: false }, { label: '普攻、技能或撤退，選一種行動', correct: true }], feedback: '每次只選一種行動。使用技能或撤退後，也會把回合交給對手。' },
        { title: '第一個回合：普攻', text: '點「普攻」讓戰士對對手造成傷害。行動完成後回合會交給對手。', trigger: 'onPlayerTurn', action: 'click_attack', target: '#p1Actions .attack-btn' },
        { title: '觀察對手回合', text: '現在由教學機器人行動。注意雙方血量的變化；輪到你時，我們改用技能。', trigger: 'onEnemyTurn', action: 'wait' },
        { title: '剛才發生了什麼？', text: () => `你的普攻打掉對手 20 HP，機器人也反擊了。戰士現在是 ${GameState.player1.battleCard?.hp}／${GameState.player1.battleCard?.maxHp} HP。下方戰鬥紀錄可回查傷害、技能和狀態。你不必記住所有變化，先學會看數字。`, trigger: 'onPlayerTurn', action: 'continue', target: '#battleLog' },
        { title: '第二個回合：技能', text: '技能的效果和普攻不同。點「使用技能」，看看戰士能使用什麼招式。', trigger: 'onPlayerTurn', action: 'click_skill', target: '#p1SkillBtn' },
        { title: '施放「砍一刀」', text: '選擇「砍一刀」造成 30 傷害。技能使用後會進入冷卻；冷卻數字歸零之前不能再次使用。', trigger: 'onSkillPanelOpen', action: 'click_skill_option', target: '#skillModalOptions .skill-btn-modal:not(:disabled)' },
        { title: '觀察技能結果', text: '對照戰鬥紀錄和血量，確認技能的效果。下一回合看看如何換人。', trigger: 'onEnemyTurn', action: 'wait' },
        { title: '冷卻不是技能消失', text: '「砍一刀」剛用過，現在還在冷卻。冷卻會在自己的新回合減少，備戰角色也會減少冷卻；顯示 0 才能再用。技能面板的深色條紋和「冷卻中」表示暫時不能施放。', trigger: 'onPlayerTurn', action: 'continue', target: '#p1BattleCard' },
        { title: '技能冷卻時怎麼辦？', text: '如果想用的技能還在冷卻，你可以怎麼做？', trigger: 'onPlayerTurn', action: 'quiz', answers: [{ label: '一直點冷卻中的技能', correct: false }, { label: '普攻，或撤退換隊友', correct: true }], feedback: '冷卻中的技能不能用。普攻不需等待技能冷卻，備戰區有隊友時也可以撤退。' },
        { title: '第三個回合：撤退', text: '想保護受傷的戰士，或換一名更適合的角色時，按「撤退」。撤退也會用掉這個回合。', trigger: 'onPlayerTurn', action: 'click_retreat', target: '#p1Actions .retreat-btn' },
        { title: '選一名隊友接手', text: '選擇赫特上場。原本的戰士會回到備戰區，仍可在之後再次出戰。赫特的「狙擊」能造成 50 傷害。', trigger: 'onRetreatPanelOpen', action: 'choose_hette', target: '#retreatOptions .select-card:first-child' },
        { title: '換人後等對手行動', text: '撤退已完成。等機器人行動後，換你獨立判斷要普攻、使用技能，還是再次撤退。', trigger: 'onEnemyTurn', action: 'wait' },
        { title: '換人不是把牌丟掉', text: '現在戰鬥區是赫特，受傷的戰士回到備戰區。換人會保留角色目前 HP、技能冷卻、資源和狀態。備戰區仍會計算狀態的回合與持續傷害，撤退也消耗本次行動。', trigger: 'onPlayerTurn', action: 'continue', target: '#p1Standby' },
        { title: '先學會防守', text: '赫特除了狙擊，也能用「隱蔽」取得護盾。先打開技能面板。這次不是要攻擊，是要準備承受對手的下一次傷害。', trigger: 'onPlayerTurn', action: 'click_skill', target: '#p1SkillBtn' },
        { title: '使用「隱蔽」', text: '點第二個技能「隱蔽」增加 100 護盾。留意護盾數字出現在哪裡，再看對手攻擊後生命有沒有下降。', trigger: 'onSkillPanelOpen', action: 'click_skill_option', skillIndex: 1, target: '#skillModalOptions .skill-btn-modal:nth-child(2)' },
        { title: '讓護盾接住反擊', text: '觀察這次受傷先扣的是護盾，還是生命。這是實際攻擊結算，下一步一起對照結果。', trigger: 'onEnemyTurn', action: 'wait' },
        { title: '護盾替你承受傷害', text: () => `赫特目前有 ${GameState.player1.battleCard?.shield || 0} 護盾、${GameState.player1.battleCard?.hp} HP。一般傷害先扣護盾，超出的部分再扣生命。有些技能會穿透或直接扣生命，要另外讀技能說明。`, trigger: 'onPlayerTurn', action: 'continue', target: '#p1BattleCard' },
        { title: '檢查一下護盾觀念', text: '一般攻擊造成 20 傷害，你還有 30 護盾時會怎樣？', trigger: 'onPlayerTurn', action: 'quiz', answers: [{ label: '護盾剩 10，生命不變', correct: true }, { label: '護盾不變，生命減 20', correct: false }], feedback: '一般傷害先由護盾承受：30 − 20 = 10，所以這次不扣生命。' },
        { title: '再試不同的技能', text: '再次打開技能面板。隱蔽在冷卻，但另一個技能「狙擊」仍然可以使用；每個技能分開計算冷卻。', trigger: 'onPlayerTurn', action: 'click_skill', target: '#p1SkillBtn' },
        { title: '用「狙擊」完成擊倒', text: '選第一個技能「狙擊」，造成 50 傷害。這次足以擊倒對手目前的角色。觀察對手的備戰區與新上場角色。', trigger: 'onSkillPanelOpen', action: 'click_skill_option', skillIndex: 0, target: '#skillModalOptions .skill-btn-modal:first-child' },
        { title: '擊倒後仍會繼續', text: '對手會從備戰區派下一名角色。擊倒一張牌還沒有贏；接下來練習治療與長期安排。', trigger: 'onEnemyTurn', action: 'wait' },
        { title: '輪到醫生練習', text: '先按撤退。這次我們要派醫生，體驗受到傷害後如何恢復，而不是把治療留到生命已經歸零。', trigger: 'onPlayerTurn', action: 'click_retreat', target: '#p1Actions .retreat-btn' },
        { title: '選擇「醫生」', text: '點第二張醫生。赫特會帶著剩餘護盾回到備戰區；每張角色的生命、護盾和技能各自保存。', trigger: 'onRetreatPanelOpen', action: 'choose_doctor', target: '#retreatOptions .select-card:nth-child(2)' },
        { title: '先承受這次攻擊', text: '醫生換上場後由對手行動。注意他的 HP 減少，再來試自我治療。', trigger: 'onEnemyTurn', action: 'wait' },
        { title: '治療也算一次行動', text: '打開醫生的技能。治療不會順便普攻，也無法超過生命上限；這回合的選擇，是用傷害換取存活時間。', trigger: 'onPlayerTurn', action: 'click_skill', target: '#p1SkillBtn' },
        { title: '施放「自我治療」', text: '自我治療最多恢復 20 HP。接近滿血時只恢復缺少的量，不會把生命上限提高。觀察技能動畫與紀錄。', trigger: 'onSkillPanelOpen', action: 'click_skill_option', skillIndex: 0, target: '#skillModalOptions .skill-btn-modal:first-child' },
        { title: '比較治療與反擊', text: '你先恢復生命，然後對手又會攻擊。下一個回合看到的是兩個動作都結算後的血量，可用紀錄分辨各自增減。', trigger: 'onEnemyTurn', action: 'wait' },
        { title: '回看這次治療', text: () => `醫生目前是 ${GameState.player1.battleCard?.hp}／${GameState.player1.battleCard?.maxHp} HP。紀錄中的「恢復」是實際治療量；之後又會承受反擊，所以戰鬥區最後的數字不一定比治療前多 20。`, trigger: 'onPlayerTurn', action: 'continue', target: '#battleLog' },
        { title: '被動與角色資源', text: '這三名練習角色沒有被動。其他角色的卡面會列出被動與資源：被動在指定條件自動觸發，不需要按技能；資源可能是彈藥、蘋果或次數，必須讀該角色的能力說明。稀有度不能代替你判斷技能是否適合當前局面。', trigger: 'onPlayerTurn', action: 'continue', target: '#p1BattleCard' },
        { title: '看懂狀態才決定要不要換人', text: '沉默會限制技能，暈眩會讓角色無法行動，中毒、燃燒、侵蝕等會持續結算。狀態可能按回合或受擊次數結束；撤退不會清除，備戰時回合與持續傷害仍繼續。不同技能的規則請看說明和卡面狀態。', trigger: 'onPlayerTurn', action: 'continue', target: '#p1BattleCard' },
        { title: '自己的角色倒下時', text: 'HP 歸零後，若沒有成功復活，會要求你從備戰區派一名新角色；這不是主動撤退。沒有備戰角色時就會落敗。提早換人能保留隊友，卻也會把一次行動交給對手，要看血量和冷卻決定。', trigger: 'onPlayerTurn', action: 'continue', target: '#p1Standby' },
        { title: '確認勝利條件', text: '如果對手戰鬥區的角色倒下，但備戰區還有角色，接下來會發生什麼事？', trigger: 'onPlayerTurn', action: 'quiz', answers: [{ label: '立刻獲勝', correct: false }, { label: '對手派備戰角色上場，戰鬥繼續', correct: true }] },
        { title: '實戰練習：現在由你決定', text: '請自己完成至少 3 次行動，並擊敗對手全部剩餘角色。想一想：能否這回合擊倒對手？哪個技能可用？是否需要保護受傷的隊友？提示可收起或隨時重看。只有贏下這場，才會記錄教學完成。', trigger: 'onPlayerTurn', action: 'practice' }
    ],

    init() {
        if (GameState.mode !== 'tutorial') return;
        this.isActive = true;
        this.completedThisBattle = false;
        this.currentStepIndex = 0;
        this.inspectionOpen = false;
        this.inspectionModals = new Set();
        this.practiceActions = 0;
        this.overlayContainer = document.createElement('div');
        this.overlayContainer.className = 'tutorial-spotlight';
        this.overlayBlocks = Array.from({ length: 4 }, () => {
            const block = document.createElement('div');
            block.className = 'tutorial-shade';
            this.overlayContainer.appendChild(block);
            return block;
        });
        document.body.appendChild(this.overlayContainer);
        this.dialogElement = document.createElement('section');
        this.dialogElement.className = 'tutorial-guide';
        this.dialogElement.setAttribute('role', 'status');
        this.dialogElement.setAttribute('aria-live', 'polite');
        document.body.appendChild(this.dialogElement);
    },

    checkTrigger(triggerName) {
        if (!this.isActive) return;
        const step = this.steps[this.currentStepIndex];
        if (!step) return;
        if (step.action === 'wait' && triggerName === 'onPlayerTurn') {
            // endTurn emits its hook before the battle UI redraws.
            setTimeout(() => {
                if (this.isActive && this.steps[this.currentStepIndex] === step) this.nextStep();
            }, 0);
        } else if (step.action === 'practice' && this.dialogElement.style.display === 'block') {
            // Keep the player's hint preference across later turns.
            return;
        } else if (step.trigger === triggerName) {
            this.showStep(step);
        }
    },

    showStep(step) {
        this.stopHighlightTracking();
        if (window.innerWidth <= 900) {
            const battle = document.getElementById('battleContainer');
            const showingOpponent = battle.classList.contains('show-opponent-mobile');
            if (step.target === '#p2BattleCard' && !showingOpponent) toggleMobileView();
            if (step.target?.startsWith('#p1') && showingOpponent) toggleMobileView();
        }
        this.dialogElement.replaceChildren();
        const progress = document.createElement('div');
        progress.className = 'tutorial-progress';
        progress.textContent = `新手教學 ${this.currentStepIndex + 1} / ${this.steps.length}`;
        const title = document.createElement('h2');
        title.textContent = step.title;
        const copy = document.createElement('p');
        copy.textContent = typeof step.text === 'function' ? step.text() : step.text;
        this.dialogElement.append(progress, title, copy);
        if (step.action === 'continue') {
            this.addButton('我懂了，繼續', () => this.nextStep());
        } else if (step.action === 'quiz') {
            const feedback = document.createElement('div');
            feedback.className = 'tutorial-feedback';
            step.answers.forEach(answer => this.addButton(answer.label, () => {
                if (answer.correct) this.nextStep();
                else feedback.textContent = step.feedback || '再想想：對手還有備戰角色可以上場。';
            }));
            this.dialogElement.appendChild(feedback);
        } else if (step.action === 'practice') {
            const checklist = document.createElement('p');
            checklist.className = 'tutorial-checklist';
            checklist.textContent = `自主行動 ${this.practiceActions}／3 · 擊敗剩餘對手後完成`;
            this.dialogElement.appendChild(checklist);
            this.addButton('收起提示', () => {
                this.dialogElement.classList.toggle('tutorial-collapsed');
                this.dialogElement.querySelector('button').textContent = this.dialogElement.classList.contains('tutorial-collapsed') ? '顯示提示' : '收起提示';
            });
            this.addButton('重看重點', () => {
                const help = this.dialogElement.querySelector('.tutorial-help');
                if (help) { help.remove(); return; }
                const reminder = document.createElement('p');
                reminder.className = 'tutorial-help';
                reminder.textContent = '一回合一行動。普攻看ATK；技能看效果與冷卻；撤退保留角色但消耗行動。護盾先擋一般傷害；治療不超過上限。備戰狀態仍計時。清空對手全部存活角色才會贏。';
                this.dialogElement.appendChild(reminder);
                this.dialogElement.classList.remove('tutorial-collapsed');
            });
        }
        this.dialogElement.classList.toggle('tutorial-practice', step.action === 'practice');
        this.dialogElement.classList.remove('tutorial-collapsed');
        this.dialogElement.style.display = 'block';
        this.overlayContainer.style.display = ['wait', 'practice'].includes(step.action) ? 'none' : 'block';
        this.highlightElement = step.target ? document.querySelector(step.target) : null;
        if (step.target && !this.highlightElement) this.overlayContainer.style.display = 'none';
        else if (this.highlightElement) {
            this.highlightElement.classList.add('tutorial-focus');
            this.highlightElement.scrollIntoView({ block: 'center', behavior: 'auto' });
            this.startHighlightTracking();
        }
        else if (!['wait', 'practice'].includes(step.action)) this.coverWholeScreen();
    },

    addButton(label, handler) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tutorial-guide-button';
        button.textContent = label;
        button.addEventListener('click', handler);
        this.dialogElement.appendChild(button);
    },

    nextStep() {
        if (!this.isActive) return;
        this.stopHighlightTracking();
        this.overlayContainer.style.display = 'none';
        this.dialogElement.style.display = 'none';
        this.currentStepIndex++;
        const step = this.steps[this.currentStepIndex];
        if (!step) return;
        const currentTrigger = document.getElementById('skillPanelModal').classList.contains('active') ? 'onSkillPanelOpen'
            : document.getElementById('retreatModal').classList.contains('active') ? 'onRetreatPanelOpen'
            : !document.getElementById('selectionPhase').classList.contains('hidden') ? 'onSelectionPhase'
            : GameState.currentPlayer === 1 ? 'onPlayerTurn' : 'onEnemyTurn';
        if (step.trigger === currentTrigger) this.showStep(step);
    },

    onActionCompleted(actionName, detail) {
        if (!this.isActive) return;
        const step = this.steps[this.currentStepIndex];
        if (!step) return;
        if (step.action === 'practice') {
            if (['click_attack', 'click_skill_option', 'click_retreat_option'].includes(actionName)) {
                this.practiceActions = (this.practiceActions || 0) + 1;
                const checklist = this.dialogElement.querySelector?.('.tutorial-checklist');
                if (checklist) checklist.textContent = `自主行動 ${this.practiceActions}／3 · 擊敗剩餘對手後完成`;
            }
            return;
        }
        if (step.action === 'select_warrior' && actionName === 'click_card') {
            if (detail === 0) this.nextStep();
            else this.showFeedback('這次先選第一張「戰士」，其他角色稍後會上場。');
        } else if (step.action === 'choose_hette' && actionName === 'click_retreat_option') {
            if (detail === 0) this.nextStep();
            else this.showFeedback('這次先選第一張「赫特」，觀察換人的效果。');
        } else if (step.action === 'choose_doctor' && actionName === 'click_retreat_option') {
            if (detail === 1) this.nextStep();
        } else if (step.action === actionName && (step.skillIndex === undefined || step.skillIndex === detail)) this.nextStep();
    },

    showFeedback(message) {
        let feedback = this.dialogElement.querySelector('.tutorial-feedback');
        if (!feedback) {
            feedback = document.createElement('div');
            feedback.className = 'tutorial-feedback';
            this.dialogElement.appendChild(feedback);
        }
        feedback.textContent = message;
    },

    onBattleFinished() {
        if (!this.isActive) return;
        if (GameState.winner === 1 && this.steps[this.currentStepIndex]?.action === 'practice' && this.practiceActions >= 3) {
            this.completedThisBattle = true;
            localStorage.setItem('tutorialCompleted', 'true');
        }
        this.isActive = false;
        this.stopHighlightTracking();
        this.overlayContainer.remove();
        this.dialogElement.remove();
    },

    allowAction(action, detail) {
        if (!this.isActive) return true;
        const step = this.steps[this.currentStepIndex];
        if (step?.action === 'practice') return true;
        if (step?.action === action && (step.skillIndex === undefined || step.skillIndex === detail)) return true;
        if (action === 'click_retreat_option' && ((step?.action === 'choose_hette' && detail === 0) || (step?.action === 'choose_doctor' && detail === 1))) return true;
        this.showFeedback('先完成目前亮起的步驟。你可以慢慢看，不用急著操作。');
        return false;
    },

    setInspectionOpen(modalId, open) {
        if (!this.isActive) return;
        if (open) this.inspectionModals.add(modalId);
        else this.inspectionModals.delete(modalId);
        const inspecting = this.inspectionModals.size > 0;
        if (this.inspectionOpen === inspecting) return;
        this.inspectionOpen = inspecting;
        // Nested read-only dialogs must all close before this lesson resumes.
        this.overlayContainer.classList.toggle('tutorial-inspecting', inspecting);
        this.dialogElement.classList.toggle('tutorial-inspecting', inspecting);
        if (inspecting) this.stopHighlightTracking();
        else if (this.highlightElement) {
            this.highlightElement.classList.add('tutorial-focus');
            this.startHighlightTracking();
        }
    },

    startHighlightTracking() {
        if (this.inspectionOpen) return;
        const track = () => {
            if (!this.isActive || !this.highlightElement) return;
            const rect = this.highlightElement.getBoundingClientRect();
            if (rect.width && rect.height) {
                const pad = 6;
                const top = Math.max(0, rect.top - pad);
                const left = Math.max(0, rect.left - pad);
                const right = Math.min(window.innerWidth, rect.right + pad);
                const bottom = Math.min(window.innerHeight, rect.bottom + pad);
                const blocks = this.overlayBlocks;
                Object.assign(blocks[0].style, { top: '0px', left: '0px', width: '100%', height: `${top}px` });
                Object.assign(blocks[1].style, { top: `${bottom}px`, left: '0px', width: '100%', height: `${window.innerHeight - bottom}px` });
                Object.assign(blocks[2].style, { top: `${top}px`, left: '0px', width: `${left}px`, height: `${bottom - top}px` });
                Object.assign(blocks[3].style, { top: `${top}px`, left: `${right}px`, width: `${window.innerWidth - right}px`, height: `${bottom - top}px` });
                this.dialogElement.classList.toggle('tutorial-guide-top', rect.top + rect.height / 2 > window.innerHeight / 2);
            }
            this.trackingFrame = requestAnimationFrame(track);
        };
        track();
    },

    stopHighlightTracking() {
        if (this.trackingFrame) cancelAnimationFrame(this.trackingFrame);
        this.trackingFrame = null;
        this.highlightElement?.classList.remove('tutorial-focus');
        this.dialogElement?.classList.remove('tutorial-guide-top');
    },

    coverWholeScreen() {
        Object.assign(this.overlayBlocks[0].style, { top: '0px', left: '0px', width: '100%', height: '100%' });
        this.overlayBlocks.slice(1).forEach(block => Object.assign(block.style, { width: '0px', height: '0px' }));
    }
};

window.TutorialSystem = TutorialSystem;
