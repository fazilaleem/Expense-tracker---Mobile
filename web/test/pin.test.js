// PIN lock: the web app's calls need the PIN once one is set; Shortcut / Wallet posts and the
// Android notification check keep working with the key alone. Build first: node web/build.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { ctx, props } = require('./gas-harness.js');
const key = props.KEY;
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).text);
const get = p => JSON.parse(ctx.doGet({ parameter: Object.assign({ k: key }, p) }).text);
const fn = (name, pin, ...args) => post({ k: key, fn: name, args, pin });

test('no PIN by default: everything works with the key', () => {
  assert.deepEqual(fn('api_pinStatus').result, { enabled: false });
  assert.equal(fn('api_getData').ok, true);
});

test('setting a PIN stores only a salted hash', () => {
  assert.equal(fn('api_setPin', null, '12ab').ok, false);   // digits only
  assert.equal(fn('api_setPin', null, '123').ok, false);    // at least 4
  assert.deepEqual(fn('api_setPin', null, '4821').result, { enabled: true });
  assert.ok(props.PIN_HASH && props.PIN_SALT);
  assert.ok(!JSON.stringify(props).includes('4821'));
  assert.deepEqual(fn('api_pinStatus').result, { enabled: true });
});

test('web app calls need the right PIN', () => {
  const none = fn('api_getData');
  assert.equal(none.ok, false); assert.match(none.error, /^PIN_REQUIRED/);
  const wrong = fn('api_getData', '0000');
  assert.equal(wrong.ok, false); assert.match(wrong.error, /^PIN_WRONG/);
  assert.equal(fn('api_unlock', '4821').ok, true);
  assert.equal(fn('api_getData', '4821').ok, true);
  assert.equal(get({ action: 'data' }).ok, false);           // the JSON data endpoint is covered too
  assert.ok(Array.isArray(get({ action: 'data', pin: '4821' }).transactions));
});

test('Shortcut SMS, Wallet posts and the Android check still work without the PIN', () => {
  assert.equal(post({ k: key, text: 'BHD 0.100 has been debited from your account XXXX1111 at PIN TEST on 28/11' }).status, 'logged');
  assert.equal(post({ k: key, kind: 'wallet', amount: 'BHD 0.200', merchant: 'Costa Coffee', card: 'KFH Visa' }).status, 'logged');
  assert.ok(Array.isArray(get({ action: 'since', t: '0' }).alerts));
  assert.equal(post({ k: 'wrong', text: 'BHD 1.000 debited at X' }).status, 'error');   // the key is still required
});

test('changing the PIN needs the current one', () => {
  assert.equal(fn('api_setPin', '0000', '1111').ok, false);
  assert.equal(fn('api_setPin', '4821', '5555').ok, true);
  assert.equal(fn('api_getData', '4821').ok, false);
  assert.equal(fn('api_getData', '5555').ok, true);
});

test('5 wrong PINs lock it for 5 minutes, even for the right PIN', () => {
  for (let i = 0; i < 5; i++) assert.match(fn('api_unlock', '9999').error, /^PIN_WRONG/);
  assert.match(fn('api_unlock', '5555').error, /^PIN_LOCKED/);
  props.PIN_LOCK_UNTIL = String(Date.now() - 1);   // time passes
  assert.equal(fn('api_unlock', '5555').ok, true);
});

test('turning the PIN off, and resetPin() from the editor', () => {
  assert.deepEqual(fn('api_setPin', '5555', '').result, { enabled: false });
  assert.equal(fn('api_getData').ok, true);
  fn('api_setPin', null, '2468');
  ctx.resetPin();
  assert.ok(!props.PIN_HASH && !props.PIN_SALT);
  assert.equal(fn('api_getData').ok, true);
});
