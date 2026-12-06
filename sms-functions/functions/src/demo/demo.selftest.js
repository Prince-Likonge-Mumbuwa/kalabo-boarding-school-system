// node --test src/demo/demo.selftest.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { DEMO_STAFF, DEMO_PASSWORD, DEMO_DATABASE_ID } = require('./staff');

test('demo staff have unique ids and emails', () => {
  assert.strictEqual(new Set(DEMO_STAFF.map(s => s.uid)).size, DEMO_STAFF.length);
  assert.strictEqual(new Set(DEMO_STAFF.map(s => s.email)).size, DEMO_STAFF.length);
  for (const s of DEMO_STAFF) assert.ok(s.uid.startsWith('demo-'), s.uid);
});

test('the demo database is never the real one', () => {
  assert.strictEqual(DEMO_DATABASE_ID, 'demo');
});

test('the app shows the same logins and password (client/lib/demoMode.ts)', () => {
  const file = path.resolve(__dirname, '../../../../client/lib/demoMode.ts');
  if (!fs.existsSync(file)) return; // functions folder copied on its own
  const src = fs.readFileSync(file, 'utf8');
  assert.ok(src.includes(`'${DEMO_PASSWORD}'`), 'password differs');
  for (const s of DEMO_STAFF.filter(x => x.login)) assert.ok(src.includes(s.email), `${s.email} missing in demoMode.ts`);
});
