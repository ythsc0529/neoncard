const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function loadMotion() {
    const calls = [];
    const motion = {
        scenes: {},
        preview(kind, data) { calls.push({ kind, data }); return Promise.resolve(); },
        combat() { calls.push({ kind: 'fallback' }); return Promise.resolve(); }
    };
    const context = vm.createContext({ window: { SignatureMotion: motion }, console });
    vm.runInContext(read('js/ui/signatureStoryboardsV10.js'), context);
    return { motion, calls, registry: context.window.SignatureMotionV10.registry };
}

test('all 38 requested actions have their own artwork and paced reveal', () => {
    const { motion, registry } = loadMotion();
    assert.equal(registry.length, 38);
    assert.equal(new Set(registry.map(item => item.kind)).size, 38);
    const art = [];
    for (const item of registry) {
        const scene = motion.scenes[item.kind];
        const html = scene.markup(item.data);
        assert.match(html, new RegExp(`v10-${item.kind}`), item.kind);
        assert.match(html, /v10-verdict/, item.kind);
        assert.equal(scene.cues.length, 3, item.kind);
        assert.ok(scene.duration > scene.cues[2][0], item.kind);
        art.push(html.split('</strong></div>')[1].match(/class="([^"]+)"/)[1]);
    }
    assert.equal(new Set(art).size, 38);
    assert.ok(new Set(registry.map(item => motion.scenes[item.kind].duration)).size > 10);
    assert.match(read('game.html'), /signatureStoryboardsV10\.js/);
    assert.match(read('game.html'), /signature-storyboards-v10\.css/);
});

test('combat routing uses named skills and waits for rolled outcomes', async () => {
    const { motion, calls } = loadMotion();
    const cases = [
        ['不死者','侵蝕','v10Erosion'], ['周瑜','呼喚','v10ZhouCall'],
        ['赫特','狙擊','v10Snipe'], ['廚師','煮','v10ChefCook'],
        ['鳳凰','俯衝','v10PhoenixDive'], ['拳','超拳','v10FistSuper'],
        ['太陽','閃焰','v10SunFlare'], ['李白','吟詩','v10LiPoem'],
        ['奧本海默','死神','v10OppenDeath']
    ];
    for (const [name, skill, kind] of cases) {
        await motion.combat({ attacker: { name, resources: { plan: 8, has_nuke: true } }, defender: { name: '靶牌' }, skill: { name: skill } });
        assert.equal(calls.at(-1).kind, kind);
        assert.match(motion.scenes[kind].markup(calls.at(-1).data), /v10-verdict/);
    }
    assert.doesNotMatch(motion.scenes.v10ZhouCall.markup({ name: undefined }), /undefined/);
    assert.match(motion.scenes.v10OppenDeath.markup(calls.at(-1).data), /原子彈 \+50/);
    const count = calls.length;
    for (const [name, skill] of [['周瑜','妙計'],['大吉','大吉領紅茶'],['小偷','偷'],['豬自清','橘子'],['李白','喝酒'],['庫裡面','三分球'],['變身茄子','變身']]) {
        await motion.combat({ attacker: { name }, skill: { name: skill } });
    }
    assert.equal(calls.length, count);
});

test('chance scenes display the actual success or failure', () => {
    const { motion } = loadMotion();
    assert.match(motion.scenes.v10PhoenixRise.markup({ result: '復活失敗' }), /v10-failed/);
    assert.match(motion.scenes.v10Curry.markup({ result: '未命中・球彈框而出' }), /v10-failed/);
    assert.match(motion.scenes.v10Orange.markup({ result: '橘子落空', bonus: 'ATK +10' }), /橘子落空 ATK \+10/);
    assert.match(motion.scenes.v10Eggplant.markup({ name: '變身失敗・無目標' }), /<strong>變身失敗・無目標<\/strong>/);
    assert.match(motion.scenes.v10OppenPlan.markup({ plan: 3 }), /v10-locked/);
    assert.match(motion.scenes.v10OppenPlan.markup({ plan: 8 }), /原子彈解鎖/);
    assert.doesNotMatch(motion.scenes.v10Snipe.markup({ target: '<script>' }), /<script>/);
});
