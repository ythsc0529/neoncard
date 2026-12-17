// Read-only comparison; credentials remain in memory and are never logged.
const fs = require('node:fs');
const path = require('node:path');
const auth = require(process.env.APPDATA + '/npm/node_modules/firebase-tools/lib/auth');
(async () => {
  const account = auth.getGlobalDefaultAccount();
  if (!account) throw new Error('Firebase CLI is not signed in');
  const token = await auth.getAccessToken(account.tokens.refresh_token, ['https://www.googleapis.com/auth/cloud-platform']);
  async function read(url) {
    const response = await fetch(url, { headers: { Authorization: 'Bearer ' + token.access_token } });
    if (!response.ok) throw new Error('Read-only rules API HTTP ' + response.status);
    return response.json();
  }
  const release = await read('https://firebaserules.googleapis.com/v1/projects/neoncard-c4e2c/releases/cloud.firestore');
  const ruleset = await read('https://firebaserules.googleapis.com/v1/' + release.rulesetName);
  const content = ruleset.source.files.find(file => file.name === 'firestore.rules').content;
  const root = path.resolve(__dirname, '../..');
  fs.mkdirSync(path.join(root, 'artifacts/reporting'), { recursive: true });
  fs.writeFileSync(path.join(root, 'artifacts/reporting/cloud-baseline.rules'), content);
  const prior = JSON.parse(fs.readFileSync(path.join(root, 'artifacts/release-firestore-rules-original.json'))).source.files[0].content;
  console.log(JSON.stringify({ readOnly: true, unchangedFromLocalExport: prior.trim() === content.trim(), ruleLines: content.split('\n').length }));
})().catch(error => { console.error(error.message); process.exitCode = 1; });
