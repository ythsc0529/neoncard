const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function setup() {
    const context = vm.createContext({ document: { createElement: () => ({
        dataset: {}, style: {}, setAttribute() {}, addEventListener() {}
    }) } });
    context.window = context;
    // Exercise the actual shop script order: a missing roster must not silently show a joker.
    for (const [,file] of read('shop.html').matchAll(/<script src="(js\/(?:data\/characters[^"?]*|ui\/(?:chronicleArt|sportMotorcycleArt|characterArt)[^"?]*)\.js)(?:\?[^"]*)?"><\/script>/g)) {
        vm.runInContext(read(file), context, { filename: file });
    }
    const shop = read('js/ui/shop.js');
    vm.runInContext(shop.slice(shop.indexOf('const EXP_CONVERSION'), shop.indexOf('// ── Init')), context);
    vm.runInContext('const allCharacters = ALL_CHARACTERS;'+shop.slice(shop.indexOf('function getGachaCharacter'), shop.indexOf('function beginGachaReveal')), context);
    return context;
}

test('shop results use the matching approved artwork and stats for every character', () => {
    const context = setup();
    const characters = vm.runInContext('ALL_CHARACTERS', context);
    assert.equal(characters.length, 304);
    for (const character of characters) {
        const card = context.createGachaCard({ type: 'char', name: character.name, rarity: character.rarity, isDupe: false }, 0);
        assert.ok(card.innerHTML.includes(context.CharacterArt.render(character.id)), character.name);
        assert.match(card.innerHTML, /gc-stats/);
        assert.match(card.innerHTML, /NEW/);
    }
    const randomHp = characters.find(character => typeof character.hp === 'object');
    const card = context.createGachaCard({ type: 'char', name: randomHp.name, rarity: randomHp.rarity, isDupe: true }, 0);
    assert.ok(card.innerHTML.includes(randomHp.hp.min + '–' + randomHp.hp.max));
    assert.match(card.innerHTML, /EXP/);
    assert.doesNotMatch(card.innerHTML, /\[object Object\]/);
});

test('title rewards keep their own face and unknown characters have a safe fallback', () => {
    const context = setup();
    const title = context.createGachaCard({ type: 'title', name: '<測試&稱號>', rarity: 'EPIC', isDupe: false }, 0);
    assert.match(title.innerHTML, /🎖️/);
    assert.match(title.innerHTML, /&lt;測試&amp;稱號&gt;/);
    assert.doesNotMatch(title.innerHTML, /<svg|gc-stats/);
    const unknown = context.createGachaCard({ type: 'char', name: '尚未收錄', rarity: 'COMMON', isDupe: false }, 0);
    assert.match(unknown.innerHTML, /🃏/);
    assert.doesNotMatch(unknown.innerHTML, /<svg|undefined|NaN/);
});
