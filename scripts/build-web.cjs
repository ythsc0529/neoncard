// Publish only game runtime assets. Never ship backend sources or local secrets.
const fs = require('node:fs');
const path = require('node:path');
require('./build-casino-data.cjs');
require('../tools/reporting/prepare.cjs');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'artifacts', 'web');
const directories = ['css', 'js', 'pic', 'hao_pic', 'item_pic', 'race_pic', 'logo', 'audio', '.well-known'];
const pages = ['index', 'game', 'characters', 'profile', 'balance', 'privacy', 'player', 'pass', 'strategy', 'story_runner', 'story_menu', 'shop', 'missions', 'redeem', 'trial', 'team', 'treasure'];
const files = [...pages.map(name => `${name}.html`), 'sw.js', 'manifest.json', 'version.json', '_redirects', '_headers'];
// The deletion target is a fixed build directory inside this checkout.
if (path.relative(root, output) !== path.join('artifacts', 'web')) throw new Error('Invalid publish directory');
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
for (const name of [...directories, ...files]) {
    const source = path.join(root, name);
    if (fs.existsSync(source)) fs.cpSync(source, path.join(output, name), { recursive: true });
    else if (files.includes(name)) throw new Error(`Missing runtime file: ${name}`);
}
console.log('Built runtime-only website in artifacts/web');
