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
  assert.ok(html.includes(`const KEY = '${key}'`)); assert.ok(html.includes("const API_URL = 'https://script.google.com"));
});
