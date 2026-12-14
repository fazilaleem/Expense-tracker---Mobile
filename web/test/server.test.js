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

test('split into instalments: equal parts, same day each month, exact total', () => {
  const first = post({ k: key, fn: 'api_save', args: [{ amount: 100, currency: 'BHD', type: 'expense', category: 'Shopping',
    merchant: 'Sharaf DG', date: '2026-01-31T10:00:00.000Z', splitMonths: 3 }] }).result;
  const all = post({ k: key, fn: 'api_getData', args: [] }).result.transactions.filter(t => t.series === first.series);
  assert.equal(all.length, 3);
  const amounts = all.map(t => Number(t.amount));
  assert.deepEqual(amounts, [33.333, 33.333, 33.334]);
  assert.ok(Math.abs(amounts.reduce((a, b) => a + b, 0) - 100) < 1e-9);
  const days = all.map(t => new Date(t.date));
  assert.deepEqual(days.map(d => d.getMonth()), [0, 1, 2]);          // Jan, Feb, Mar
  assert.equal(days[1].getDate(), new Date(2026, 2, 0).getDate());   // 31 Jan → last day of Feb
  assert.equal(days[2].getDate(), 31);
  assert.match(all[1].note, /Instalment 2\/3 of BHD 100\.000/);
});

test('split is capped at 12 months and can be deleted as a set', () => {
  const first = post({ k: key, fn: 'api_save', args: [{ amount: 120, currency: 'BHD', type: 'income', category: 'Income',
    date: '2026-12-14T09:00:00.000Z', splitMonths: 24 }] }).result;
  const n = post({ k: key, fn: 'api_getData', args: [] }).result.transactions.filter(t => t.series === first.series).length;
  assert.equal(n, 12);
  assert.equal(post({ k: key, fn: 'api_deleteSeries', args: [first.series] }).result, 12);
});

test('import a CSV exported by the iPhone app; importing it again adds nothing', () => {
  const csv = '\uFEFFDate,Merchant,Category,Amount,Currency,Type,Source,Bank,Account,Note,Raw Text\r\n' +
    '2026-10-01T08:15:00Z,Talabat,Food & Dining,4.250,BHD,Expense,SMS,KFH,1234,,"BHD 4.250 debited, at TALABAT"\r\n' +
    '2026-10-02T09:00:00Z,Salary,Income,"1,200.000",BHD,Income,Manual,NBB,,"Oct ""bonus"" incl.",\r\n' +
    '2026-10-03T10:00:00Z,,Transfers,50.000,BHD,Transfer,Manual,KFH,,,\r\n' +
    'not a date,X,Other,1,BHD,Expense,,,,,\r\n';
  const r = post({ k: key, fn: 'api_import', args: [csv] }).result;
  assert.equal(r.added, 3); assert.equal(r.skipped, 0); assert.equal(r.errorCount, 1);
  const tx = post({ k: key, fn: 'api_getData', args: [] }).result.transactions;
  const talabat = tx.find(t => t.merchant === 'Talabat');
  assert.equal(Number(talabat.amount), 4.25); assert.equal(talabat.source, 'sms'); assert.equal(talabat.account, '1234');
  assert.equal(talabat.raw, 'BHD 4.250 debited, at TALABAT');
  const salary = tx.find(t => t.merchant === 'Salary');
  assert.equal(salary.type, 'income'); assert.equal(Number(salary.amount), 1200); assert.equal(salary.note, 'Oct "bonus" incl.');
  assert.ok(tx.some(t => t.type === 'transfer' && Number(t.amount) === 50 && t.merchant === 'Unknown'));
  const again = post({ k: key, fn: 'api_import', args: [csv] }).result;
  assert.equal(again.added, 0); assert.equal(again.skipped, 3);
});

test('export CSV round-trips through import without duplicates', () => {
  const csv = post({ k: key, fn: 'api_exportCsv', args: [] }).result;
  const lines = csv.trim().split('\r\n');
  assert.equal(lines[0], 'Date,Merchant,Category,Amount,Currency,Type,Source,Bank,Account,Note,Raw Text,Series');
  assert.ok(lines.some(l => l.includes(',Talabat,Food & Dining,4.250,BHD,Expense,SMS,KFH,1234,')));
  const before = post({ k: key, fn: 'api_getData', args: [] }).result.transactions.length;
  const r = post({ k: key, fn: 'api_import', args: [csv] }).result;
  assert.equal(r.added, 0); assert.equal(r.skipped, before);
});

test('import rejects a file without Date and Amount columns', () => {
  const r = post({ k: key, fn: 'api_import', args: ['foo,bar\n1,2\n'] }).result;
  assert.equal(r.added, 0); assert.equal(r.errorCount, 1);
});
