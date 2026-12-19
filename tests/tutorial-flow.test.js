const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeTutorial() {
    const state = { selection: true, skill: false, retreat: false };
    const storage = new Map();
    const game = { mode: 'tutorial', currentPlayer: 1, winner: null };
    const document = {
        getElementById(id) {
            return {
                classList: {
                    contains(name) {
                        if (id === 'selectionPhase' && name === 'hidden') return !state.selection;
                        if (id === 'skillPanelModal' && name === 'active') return state.skill;
                        if (id === 'retreatModal' && name === 'active') return state.retreat;
                        return false;
                    }
                }
            };
        }
    };
    const context = {
        window: {}, document, GameState: game, setTimeout, clearTimeout,
        localStorage: { setItem: (key, value) => storage.set(key, value) }
    };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/core/tutorialSystem.js'), 'utf8'), context);
    const tutorial = context.window.TutorialSystem;
    const shown = [];
    tutorial.isActive = true;
    tutorial.overlayContainer = { style: {}, remove() {} };
    tutorial.dialogElement = { style: {}, remove() {} };
    tutorial.stopHighlightTracking = () => {};
    tutorial.showStep = step => shown.push(step.action);
    tutorial.showFeedback = message => { tutorial.lastFeedback = message; };
    return { tutorial, state, storage, game, shown, context, document };
}

test('guided actions follow the actual turn and modal events', async () => {
    const { tutorial: t, state, game, shown, storage } = makeTutorial();
    t.checkTrigger('onDrawCards');
    assert.equal(shown.at(-1), 'draw_revealed');
    t.onActionCompleted('draw_revealed');
    assert.equal(shown.at(-1), 'select_warrior');
    t.onActionCompleted('click_card', 1);
    assert.equal(t.currentStepIndex, 1, 'wrong first card must not advance');
    t.onActionCompleted('click_card', 0);
    assert.equal(shown.at(-1), 'click_confirm');
    t.onActionCompleted('click_confirm');
    state.selection = false;
    t.checkTrigger('onPlayerTurn');
    assert.equal(shown.at(-1), 'continue');
    while (t.steps[t.currentStepIndex].action === 'continue') t.nextStep();
    assert.equal(shown.at(-1), 'quiz');
    assert.equal(storage.has('tutorialCompleted'), false);
    t.nextStep();
    assert.equal(shown.at(-1), 'click_attack');
    t.onActionCompleted('click_attack');
    game.currentPlayer = 2;
    t.checkTrigger('onEnemyTurn');
    assert.equal(shown.at(-1), 'wait');
    game.currentPlayer = 1;
    t.checkTrigger('onPlayerTurn');
    await new Promise(resolve => setTimeout(resolve, 5));
    assert.equal(shown.at(-1), 'continue');
    t.nextStep();
    assert.equal(shown.at(-1), 'click_skill');
    state.skill = true;
    t.onActionCompleted('click_skill');
    assert.equal(shown.at(-1), 'click_skill_option');
    t.onActionCompleted('click_skill_option');
    state.skill = false;
    game.currentPlayer = 2;
    t.checkTrigger('onEnemyTurn');
    game.currentPlayer = 1;
    t.checkTrigger('onPlayerTurn');
    await new Promise(resolve => setTimeout(resolve, 5));
    assert.equal(shown.at(-1), 'continue');
    t.nextStep(); t.nextStep();
    assert.equal(shown.at(-1), 'click_retreat');
    state.retreat = true;
    t.onActionCompleted('click_retreat');
    assert.equal(shown.at(-1), 'choose_hette');
    t.onActionCompleted('click_retreat_option', 1);
    assert.equal(t.steps[t.currentStepIndex].action, 'choose_hette', 'wrong replacement must not advance');
    t.onActionCompleted('click_retreat_option', 0);
    state.retreat = false;
    game.currentPlayer = 2;
    t.checkTrigger('onEnemyTurn');
    game.currentPlayer = 1;
    t.checkTrigger('onPlayerTurn');
    await new Promise(resolve => setTimeout(resolve, 5));
    assert.equal(shown.at(-1), 'continue');
    // Walk the second lesson's actual modal/turn contracts, including a required
    // non-first skill and a different replacement index. Explanations never auto-advance.
    let safety=0;
    while(t.steps[t.currentStepIndex].action !== 'practice' && safety++ < 60) {
        const step=t.steps[t.currentStepIndex];
        if(['continue','quiz'].includes(step.action)) t.nextStep();
        else if(step.action==='click_skill') {
            state.skill=true;t.onActionCompleted('click_skill');t.checkTrigger('onSkillPanelOpen');
        } else if(step.action==='click_skill_option') {
            if(step.skillIndex===1) {
                assert.equal(t.allowAction('click_skill_option',0),false);
                t.onActionCompleted('click_skill_option',0);
                assert.equal(t.steps[t.currentStepIndex],step,'wrong skill must not advance');
            }
            t.onActionCompleted('click_skill_option',step.skillIndex??0);state.skill=false;
        } else if(step.action==='click_retreat') {
            state.retreat=true;t.onActionCompleted('click_retreat');t.checkTrigger('onRetreatPanelOpen');
        } else if(step.action==='choose_doctor') {
            assert.equal(t.allowAction('click_retreat_option',0),false);
            t.onActionCompleted('click_retreat_option',1);state.retreat=false;
        } else if(step.action==='wait') {
            game.currentPlayer=2;t.checkTrigger('onEnemyTurn');
            game.currentPlayer=1;t.checkTrigger('onPlayerTurn');
            await new Promise(resolve=>setTimeout(resolve,5));
        } else assert.fail(`Unvisited tutorial action: ${step.action}`);
    }
    assert.equal(shown.at(-1), 'practice');
    assert.equal(t.allowAction('click_attack'),true);
    for(const action of ['click_attack','click_skill_option','click_retreat_option']) t.onActionCompleted(action,0);
    assert.equal(t.practiceActions,3);
    game.winner = 1;
    t.onBattleFinished();
    assert.equal(storage.get('tutorialCompleted'), 'true');
    assert.equal(t.completedThisBattle, true);
});

test('explanations block unrelated combat and an early practice victory is not completion',()=>{
    const {tutorial:t,game,storage}=makeTutorial();
    t.currentStepIndex=t.steps.findIndex(step=>step.action==='continue');
    assert.equal(t.allowAction('click_attack'),false);
    assert.equal(t.allowAction('click_skill'),false);
    t.currentStepIndex=t.steps.length-1;t.practiceActions=2;game.winner=1;
    t.onBattleFinished();assert.equal(storage.has('tutorialCompleted'),false);
});

test('losing before independent practice does not complete the tutorial', () => {
    const { tutorial: t, game, storage } = makeTutorial();
    t.currentStepIndex = 7;
    game.winner = 2;
    t.onBattleFinished();
    assert.equal(storage.has('tutorialCompleted'), false);
});

test('the real action hook excludes NPC attacks from independent-practice credit',()=>{
    const html=fs.readFileSync(path.join(__dirname,'../game.html'),'utf8');
    const hook=html.slice(html.indexOf("if (type === 'attack') {",html.indexOf('async function doAction(')),html.indexOf("} else if (type === 'skill') {",html.indexOf('async function doAction(')));
    let count=0;
    for(const currentPlayer of [1,2]){
        const source=hook.replace(/^if \(type === 'attack'\) \{/, '').replace(/await BattleSystem.normalAttack[\s\S]*$/,'');
        vm.runInNewContext(source,{GameState:{currentPlayer},TutorialSystem:{isActive:true,onActionCompleted(){count++;}}});
    }
    assert.equal(count,1);
});

test('viewing a standby card suspends the lesson and both real close paths resume the same step',()=>{
    const {tutorial:t,context,document,state}=makeTutorial();
    const classList=()=>{
        const names=new Set();
        return {add:name=>names.add(name),remove:name=>names.delete(name),contains:name=>names.has(name),toggle(name,on){if(on)names.add(name);else names.delete(name);}};
    };
    const modal={classList:classList()},content={innerHTML:''};
    const originalGet=document.getElementById;
    document.getElementById=id=>id==='cardDetailsModal'?modal:id==='cardDetailsContent'?content:originalGet(id);
    t.overlayContainer.classList=classList();
    t.dialogElement.classList=classList();
    t.dialogElement.style.display='block';
    const originalDialog=t.dialogElement;
    t.currentStepIndex=t.steps.findIndex(step=>step.target==='#p1Standby');
    const originalIndex=t.currentStepIndex;
    state.selection=false;
    t.practiceActions=2;
    t.highlightElement={classList:classList()};
    let trackingResumed=0;
    t.startHighlightTracking=()=>trackingResumed++;
    context.getRarityName=value=>value;
    const html=fs.readFileSync(path.join(__dirname,'../game.html'),'utf8');
    vm.runInNewContext(html.slice(html.indexOf('function escapeBattleHtml'),html.indexOf('function openBattleCardDetails')),context);
    const backdropStart=html.indexOf('// Close inspection dialogs on outside click.');
    vm.runInNewContext(html.slice(backdropStart,html.indexOf('// Battle dialogue',backdropStart)),context);
    const card={id:6,name:'赫特',rarity:'R',hp:200,maxHp:200,atk:15,skills:[]};
    function open(){
        context.showCardDetails(card);
        assert.equal(modal.classList.contains('active'),true);
        assert.equal(t.overlayContainer.classList.contains('tutorial-inspecting'),true);
        assert.equal(t.dialogElement.classList.contains('tutorial-inspecting'),true);
        assert.equal(t.allowAction('click_attack'),false,'inspecting must not unlock unrelated combat');
    }
    function resumed(){
        assert.equal(modal.classList.contains('active'),false);
        assert.equal(t.overlayContainer.classList.contains('tutorial-inspecting'),false);
        assert.equal(t.dialogElement.classList.contains('tutorial-inspecting'),false);
        assert.equal(t.currentStepIndex,originalIndex);
        assert.equal(t.dialogElement,originalDialog,'preserve the existing lesson controls and feedback');
        assert.equal(t.dialogElement.style.display,'block');
        assert.equal(t.practiceActions,2);
    }
    open();
    const closeHandler=content.innerHTML.match(/class="btn card-detail-close"[^>]+onclick="([^"]+)"/)[1];
    vm.runInNewContext(closeHandler,context);
    resumed();
    open();
    modal.onclick({target:{id:'cardDetailsContent'}});
    assert.equal(modal.classList.contains('active'),true,'reading inside the dialog keeps it open');
    modal.onclick({target:{id:'cardDetailsModal'}});
    resumed();
    assert.equal(trackingResumed,2);
    t.nextStep();
    assert.equal(t.currentStepIndex,originalIndex+1,'the next lesson remains reachable');
    t.isActive=false;
    context.showCardDetails(card);
    assert.equal(modal.classList.contains('active'),true,'ordinary battles still allow inspecting cards');
    assert.equal(t.dialogElement.classList.contains('tutorial-inspecting'),false);
    context.closeCardDetails();
    assert.equal(modal.classList.contains('active'),false);
});

test('opponent skills, nested summon details and status help resume only after the last viewer closes',()=>{
    const {tutorial:t,context,document}=makeTutorial();
    const classList=()=>{
        const names=new Set();
        return {add:name=>names.add(name),remove:name=>names.delete(name),contains:name=>names.has(name),toggle(name,on){if(on)names.add(name);else names.delete(name);}};
    };
    const nodes=new Map();
    const originalGet=document.getElementById;
    document.getElementById=id=>{
        if(!['cardDetailsModal','cardDetailsContent','viewSkillPanelModal','viewSkillModalOptions','viewSkillModalTitle','statusHelpModal','statusHelpTitle','statusHelpText'].includes(id))return originalGet(id);
        if(!nodes.has(id))nodes.set(id,{classList:classList(),innerHTML:'',children:[],appendChild(child){this.children.push(child);},insertAdjacentHTML(_,html){this.innerHTML+=html;},querySelector(){return{focus(){}};}});
        return nodes.get(id);
    };
    document.createElement=()=>({innerHTML:''});
    t.overlayContainer.classList=classList();t.dialogElement.classList=classList();
    t.dialogElement.style.display='block';
    t.currentStepIndex=t.steps.findIndex(step=>step.target==='#p2BattleCard');
    const index=t.currentStepIndex,dialog=t.dialogElement;
    const summoned={id:1,name:'戰士',rarity:'N',hp:100,atk:20,skills:[]};
    context.GameState.player2={name:'對手',battleCard:{name:'召喚者',statusEffects:[],cooldowns:[0],skills:[{name:'召喚',desc:'加入戰士',cd:1,effect:{type:'summon',target:'戰士'}}]}};
    Object.assign(context,{getRarityName:value=>value,getCharacterByName:()=>summoned,BALLS:[],PLANETS:[],TEAS:[],MOTORCYCLES:[],VEHICLES:[],battleStatusHelp:{silence:'無法施放技能'},battleResourceLabel:value=>value,battleResourceValue:value=>value});
    const html=fs.readFileSync(path.join(__dirname,'../game.html'),'utf8');
    for(const [start,end] of [['function escapeBattleHtml','function openBattleCardDetails'],['function isBattleSkillDisabled','function updateBattleLog'],['function showStatusHelp','function updatePlayerCard'],['// Close inspection dialogs on outside click.','// Battle dialogue']]){
        const from=html.indexOf(start);vm.runInNewContext(html.slice(from,html.indexOf(end,from)),context);
    }
    const paused=()=>t.overlayContainer.classList.contains('tutorial-inspecting');
    const isOpen=id=>document.getElementById(id).classList.contains('active');
    context.openViewSkillModal('player2');
    assert.equal(isOpen('viewSkillPanelModal'),true);assert.equal(paused(),true);
    context.showSummonDetails({dataset:{summonName:'戰士'}});
    assert.equal(isOpen('cardDetailsModal'),true);
    context.closeCardDetails();
    assert.equal(paused(),true,'the outer skill viewer must remain usable');
    assert.equal(isOpen('viewSkillPanelModal'),true);
    context.showSummonDetails({dataset:{summonName:'戰士'}});
    context.closeViewSkillModal();
    assert.equal(paused(),true,'closing the outer viewer first must not cover the inner card');
    document.getElementById('cardDetailsModal').onclick({target:{id:'cardDetailsModal'}});
    assert.equal(paused(),false);
    context.openViewSkillModal('player2');context.openViewSkillModal('player2');
    const viewButton=html.slice(html.indexOf('<div class="modal-overlay" id="viewSkillPanelModal">')).match(/onclick="([^"]+)"/)[1];
    vm.runInNewContext(viewButton,context);
    assert.equal(paused(),false,'refreshing a viewer must not leave an extra open count');
    context.openViewSkillModal('player2');
    document.getElementById('viewSkillPanelModal').onclick({target:{id:'viewSkillPanelModal'}});
    assert.equal(isOpen('viewSkillPanelModal'),false);assert.equal(paused(),false);
    context.showStatusHelp({type:'silence',turns:2});
    assert.equal(isOpen('statusHelpModal'),true);assert.equal(paused(),true);
    assert.match(document.getElementById('statusHelpText').textContent,/剩餘回合：2/);
    const statusButton=html.slice(html.indexOf('<div class="modal-overlay" id="statusHelpModal"')).match(/onclick="([^"]+)"/)[1];
    vm.runInNewContext(statusButton,context);
    assert.equal(paused(),false);assert.equal(isOpen('statusHelpModal'),false);
    assert.equal(t.currentStepIndex,index);assert.equal(t.dialogElement,dialog);
    assert.equal(t.allowAction('click_attack'),false);
    t.nextStep();assert.equal(t.currentStepIndex,index+1);
});
