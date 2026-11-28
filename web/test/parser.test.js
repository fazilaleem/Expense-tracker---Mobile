// Run with: node --test web/test
const test = require('node:test');
const assert = require('node:assert/strict');
const PP = require('../src/parser.js');

const parse = (s, cur = 'USD') => PP.parse(s, cur);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

test('Indian UPI debit', () => {
  const p = parse('Rs.1,250.00 debited from A/c XX1234 on 05-11-26 to VPA swiggy@icici. Ref 1234567.');
  close(p.amount, 1250); assert.equal(p.currency, 'INR'); assert.equal(p.merchant, 'swiggy');
  assert.equal(p.account, '1234'); assert.equal(p.isIncome, false);
});
test('UAE card ignores limit', () => {
  const p = parse('AED 45.50 spent on your Credit Card ending 4321 at CARREFOUR DUBAI on 06/11/2026. Avl Cr. limit AED 12,000.00');
  close(p.amount, 45.5); assert.equal(p.currency, 'AED'); assert.equal(p.merchant, 'Carrefour Dubai'); assert.equal(p.account, '4321');
});
test('dollar resolves to default dollar currency', () => {
  const p = parse('You spent $12.40 at Starbucks with card ending 9876.', 'CAD');
  close(p.amount, 12.4); assert.equal(p.currency, 'CAD'); assert.equal(p.merchant, 'Starbucks');
});
test('credit is income', () => {
  const p = parse('INR 500.00 credited to your a/c **1234 from JOHN DOE on 05-Nov. Avl Bal INR 10,000');
  assert.equal(p.isIncome, true); close(p.amount, 500); assert.equal(p.merchant, 'John Doe');
});
test('balance before amount skipped', () => {
  const p = parse('Your A/c XX5678 is debited with PKR 3,500.00 for purchase at KFC Gulberg on 06-Nov-26. Bal PKR 45,000');
  close(p.amount, 3500); assert.equal(p.merchant, 'KFC Gulberg');
});
test('European decimal comma', () => { const p = parse('12,50 € paid at Lidl Berlin'); close(p.amount, 12.5); assert.equal(p.currency, 'EUR'); });
test('lakh grouping', () => close(PP.number('1,00,000.50'), 100000.5));
test('OTP / promo / due ignored', () => {
  assert.equal(parse('Your OTP for txn of Rs 500 is 123456. Do not share'), null);
  assert.equal(parse('Get 20% off on orders above Rs 500! Shop now'), null);
  assert.equal(parse('Your credit card bill of AED 1,200 is due on 15-Nov.'), null);
});
test('Bahrain debit with fils', () => {
  const p = parse('BD 12.345 has been debited from your account XXXX81150000 at LULU HYPERMARKET on 07/11/2026', 'BHD');
  close(p.amount, 12.345); assert.equal(p.currency, 'BHD'); assert.equal(p.merchant, 'Lulu Hypermarket'); assert.equal(p.isIncome, false);
});
test('Kuwait card trx', () => {
  const p = parse('Trx on your card XXXX1234 for KWD 7.500 at TALABAT on 07-11-2026. Avl limit KWD 990.000', 'KWD');
  close(p.amount, 7.5); assert.equal(p.merchant, 'Talabat'); assert.equal(p.account, '1234');
});
test('credited to beneficiary IBAN is an expense', () => {
  const sms = 'BHD 50.000 credited to beneficiary IBAN BH12XXXXXXXX0001 from your account XXXX8115 on 07/11/2026';
  const p = parse(sms, 'BHD');
  assert.equal(p.isIncome, false); close(p.amount, 50); assert.equal(p.merchant, null);
  assert.equal(PP.categorize(p.merchant, sms, false), 'Transfers');
});
test('real income still income', () => assert.equal(parse('BHD 500.000 has been credited to your account XXXX8115', 'BHD').isIncome, true));
test('KFH Trx from merchant with double space', () => {
  const sms = 'You have a Trx on your Card no. XXXX2021 from ANWAR ALBAHRAIN PHONES for BHD  2.600 on 13-Nov at 7:16 PM  GMT+3 Available Bal';
  const p = parse(sms, 'BHD');
  close(p.amount, 2.6); assert.equal(p.merchant, 'Anwar Albahrain Phones'); assert.equal(p.account, '2021');
  assert.equal(PP.categorize(p.merchant, sms, false), 'Shopping');
});
test('Al Salam Apple billing', () => {
  const sms = 'Dear Client,  BHD2.132 has been debited from your account XXXX81150000 at APPLE.COM/BILL ITUNES.COM IE on 14/11 at 10:00.';
  const p = parse(sms, 'BHD');
  close(p.amount, 2.132); assert.equal(p.merchant, 'Apple'); assert.equal(PP.categorize(p.merchant, sms, false), 'Subscriptions');
});
test('country code stripped', () => {
  assert.equal(parse('BHD 5.000 has been debited from your account XXXX1111 at CITY CENTRE CAFE BH on 14/11', 'BHD').merchant, 'City Centre Cafe');
});
test('categorizer word boundaries', () => {
  assert.equal(PP.categorize('Carrefour Dubai', null, false), 'Groceries');
  assert.equal(PP.categorize('Coca-Cola Arena', null, false), 'Other');
  assert.equal(PP.categorize('Netflix.Com', null, false), 'Subscriptions');
});
test('bank detection', () => {
  assert.equal(PP.detectBank('Rs 500 debited', 'AD-HDFCBK'), 'HDFC Bank');
  assert.equal(PP.detectBank('Trx on your KFH card', null), 'KFH');
  assert.equal(PP.detectBank('BD 5.000 debited', 'ALSALAM'), 'Al Salam Bank');
  assert.equal(PP.detectBank('AED 45 spent at Carrefour', '+971501234567'), null);
  assert.equal(PP.walletBank('Emirates NBD Visa Infinite'), 'Emirates NBD');
  assert.equal(PP.walletBank('1234'), null);
});
test('wallet amount string', () => {
  assert.deepEqual(PP.parseAmountString('BHD 2.500', 'USD'), { value: 2.5, currency: 'BHD' });
  assert.deepEqual(PP.parseAmountString('18.75', 'BHD'), { value: 18.75, currency: 'BHD' });
});
