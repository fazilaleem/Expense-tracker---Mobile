// Runs dist/Code.gs against a minimal Apps Script stand-in. Build first: node web/build.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { ctx, props } = require('./gas-harness.js');
const key = props.KEY;
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).text);

test('setup created a key and BHD currency', () => { assert.ok(key && key.length >= 24); assert.equal(props.CURRENCY, 'BHD'); });
test('wrong key is rejected', () => assert.equal(post({ k: 'nope', text: 'BHD 1.000 debited at X' }).status, 'error'));
test('Shortcut SMS post records an expense', () => {
  const r = post({ k: key, text: 'Dear Client,  BHD2.132 has been debited from your account XXXX81150000 at APPLE.COM/BILL ITUNES.COM IE on 14/11 at 10:00.', recordAs: 'expense' });
  assert.equal(r.status, 'logged'); assert.equal(r.entry.category, 'Subscriptions'); assert.equal(r.entry.merchant, 'Apple');
});
test('same SMS twice is merged, not double counted', () => {
  const sms = 'BHD 3.000 has been debited from your account XXXX1111 at TEST SHOP on 28/11';
  assert.equal(post({ k: key, text: sms }).status, 'logged');
  assert.equal(post({ k: key, text: sms }).status, 'merged');
});
test('Wallet post', () => {
  const r = post({ k: key, kind: 'wallet', amount: 'BHD 1.250', merchant: 'Costa Coffee', card: 'KFH Visa' });
  assert.equal(r.status, 'logged'); assert.equal(r.entry.category, 'Food & Dining'); assert.equal(r.entry.bank, 'KFH');
});
test('web app API through doPost', () => {
  const d = post({ k: key, fn: 'api_getData', args: [] });
  assert.equal(d.ok, true); assert.ok(d.result.transactions.length >= 3); assert.equal(d.result.currency, 'BHD');
  assert.equal(post({ k: key, fn: 'eval', args: [] }).ok, false);
});
test('page is served with key and API URL filled in', () => {
  const html = ctx.doGet({ parameter: { k: key } }).html;
  assert.ok(html.includes(`window.__PP_K = '${key}'`)); assert.ok(html.includes("window.__PP_U = 'https://script.google.com"));
  // HtmlService strips JS comments with a naive scanner: the served script must contain nothing it could mistake for one.
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const outsideUrl = script.replace(/'https:\/\/[^']*'/, "''");
  assert.ok(!outsideUrl.includes('/*') && !outsideUrl.includes('//'));
  const b64 = script.match(/\('([A-Za-z0-9_-]{100,})'\)/)[1];
  const code = Buffer.from(b64.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  assert.ok(code.includes('const KEY = window.__PP_K;') && code.includes('accept="image/*"'));
  new Function(code);   // decodes to valid JavaScript
});

test('own-account transfer: KFH out + Al Salam in become one internal transfer', () => {
  const out = post({ k: key, text: 'BHD 5.000 transferred to IBAN BH45ALSA00188681150000 from your KFH account XXXX2021', bank: 'KFH', recordAs: 'expense' });
  assert.equal(out.entry.type, 'expense');
  const inn = post({ k: key, text: 'BHD 5.000 has been credited to your account XXXX81150000 via Fawri+', bank: 'Al Salam Bank' });
  assert.equal(inn.entry.type, 'transfer');
  const data = post({ k: key, fn: 'api_getData', args: [] }).result.transactions;
  const legs = data.filter(t => Math.abs(Number(t.amount) - 5) < 1e-6);
  assert.equal(legs.length, 2);
  assert.ok(legs.every(t => t.type === 'transfer' && t.category === 'Transfers'));
});

test('same-amount expense and income at the same bank are not a transfer', () => {
  post({ k: key, text: 'BHD 7.000 has been debited from your account XXXX1111 at CARREFOUR on 12/12', bank: 'KFH' });
  const r = post({ k: key, text: 'BHD 7.000 refund credited to your account XXXX1111', bank: 'KFH' });
  assert.equal(r.entry.type, 'income');
});
