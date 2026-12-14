/* Pocket Pulse – Google Apps Script backend.
 * Stores everything in the Google Sheet this script is attached to.
 *
 *   doPost  ← iPhone Shortcuts (bank SMS / Apple Pay) and the Android app
 *   doGet   → the Pocket Pulse web app (HTML) or JSON for the Android app
 *
 * Every request must carry the secret key created by setup(). */

var SHEETS = {
  tx: { name: 'Transactions', cols: ['id', 'date', 'amount', 'currency', 'type', 'category', 'merchant', 'bank', 'account',
    'source', 'note', 'raw', 'review', 'created', 'photo', 'series'] },
  budgets: { name: 'Budgets', cols: ['id', 'category', 'period', 'limit', 'currency', 'start', 'end', 'warnAt', 'created'] },
  categories: { name: 'Categories', cols: ['name', 'icon', 'color'] },
  rules: { name: 'Rules', cols: ['merchant', 'category'] },
  alerts: { name: 'Alerts', cols: ['id', 'time', 'title', 'body', 'kind', 'ref'] }
};

// ---------- Setup ----------

/** Run once from the Apps Script editor (▶ Run ▸ setup). */
function setup() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(SHEETS).forEach(function (k) {
    var def = SHEETS[k];
    var sh = ss.getSheetByName(def.name) || ss.insertSheet(def.name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(def.cols);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, def.cols.length).setFontWeight('bold').setBackground('#D1FAE5');
    }
  });
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('KEY')) props.setProperty('KEY', Utilities.getUuid().replace(/-/g, ''));
  if (!props.getProperty('CURRENCY')) props.setProperty('CURRENCY', 'BHD');
  var def = ss.getSheetByName('Sheet1');
  if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);
  Logger.log('Secret key: ' + props.getProperty('KEY'));
  Logger.log('Now: Deploy ▸ New deployment ▸ Web app ▸ Execute as: Me ▸ Who has access: Anyone ▸ Deploy.');
  Logger.log('Then open:  <web app URL>?k=' + props.getProperty('KEY'));
}

function key_() { return PropertiesService.getScriptProperties().getProperty('KEY'); }
function currency_() { return PropertiesService.getScriptProperties().getProperty('CURRENCY') || 'BHD'; }
function checkKey_(k) {
  if (!k || k !== key_()) throw new Error('Invalid or missing key. Run setup() and use the URL with ?k=…');
}

// ---------- PIN lock for the web app ----------
// The PIN guards everything the web page reads or changes. Shortcut / Wallet posts and the Android
// notification check (action=since) keep working with the key alone. Only a salted hash is stored.

var PIN_MAX_TRIES = 5, PIN_LOCK_MS = 5 * 60 * 1000;

function pinHash_(pin, salt) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + pin, Utilities.Charset.UTF_8));
}
function pinEnabled_() { return !!PropertiesService.getScriptProperties().getProperty('PIN_HASH'); }
function checkPin_(pin) {
  var props = PropertiesService.getScriptProperties();
  var hash = props.getProperty('PIN_HASH');
  if (!hash) return;
  var until = Number(props.getProperty('PIN_LOCK_UNTIL') || 0);
  if (until > Date.now()) throw new Error('PIN_LOCKED: Too many wrong PINs. Try again in ' + Math.ceil((until - Date.now()) / 60000) + ' min.');
  if (pin === undefined || pin === null || pin === '') throw new Error('PIN_REQUIRED: Enter your PIN.');
  if (pinHash_(String(pin), props.getProperty('PIN_SALT')) === hash) {
    if (props.getProperty('PIN_FAILS')) props.setProperty('PIN_FAILS', '0');
    return;
  }
  var fails = Number(props.getProperty('PIN_FAILS') || 0) + 1;
  if (fails >= PIN_MAX_TRIES) { props.setProperty('PIN_LOCK_UNTIL', String(Date.now() + PIN_LOCK_MS)); fails = 0; }
  props.setProperty('PIN_FAILS', String(fails));
  throw new Error('PIN_WRONG: Wrong PIN.' + (fails ? ' ' + (PIN_MAX_TRIES - fails) + ' tries left.' : ' Locked for 5 min.'));
}

/** Forgot the PIN? Run this from the Apps Script editor (▶ Run ▸ resetPin) to remove it. */
function resetPin() {
  var props = PropertiesService.getScriptProperties();
  ['PIN_HASH', 'PIN_SALT', 'PIN_FAILS', 'PIN_LOCK_UNTIL'].forEach(function (p) { props.deleteProperty(p); });
  Logger.log('PIN removed. Open the web app and set a new one in Settings ▸ PIN lock.');
}

// ---------- HTTP ----------

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    checkKey_(p.k);
  } catch (err) {
    return HtmlService.createHtmlOutput('<h2 style="font-family:sans-serif">Pocket Pulse</h2><p style="font-family:sans-serif">' +
      'This link needs your secret key. Use the full link from setup (…/exec?k=…).</p>').setTitle('Pocket Pulse');
  }
  if (p.action === 'data') {
    try { checkPin_(p.pin); } catch (err) { return json_({ ok: false, error: String(err.message) }); }
    return json_(api_getData(p.k));
  }
  if (p.action === 'since') return json_(api_since(p.k, Number(p.t || 0)));
  if (p.action === 'ping') return json_({ ok: true, currency: currency_() });
  var safeKey = String(p.k).replace(/[^A-Za-z0-9]/g, '');
  var apiUrl = ScriptApp.getService().getUrl();
  return HtmlService.createHtmlOutput(PAGE_HTML
      .replace('__PP_KEY__', function () { return safeKey; })
      .replace('__PP_URL__', function () { return apiUrl; }))
    .setTitle('Pocket Pulse')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  var body = {};
  try {
    if (e && e.postData && e.postData.contents) {
      try { body = JSON.parse(e.postData.contents); } catch (x) { body = {}; }
    }
    var p = (e && e.parameter) || {};
    Object.keys(p).forEach(function (k) { if (body[k] === undefined) body[k] = p[k]; });
    checkKey_(body.k);
    // Web app / Android calls: {k, fn, args}
    if (body.fn) {
      if (API_FUNCTIONS.indexOf(body.fn) < 0) throw new Error('Unknown function ' + body.fn);
      if (body.fn !== 'api_pinStatus') checkPin_(body.pin);
      var args = [body.k].concat(body.args || []);
      var fn = (typeof globalThis !== "undefined" ? globalThis : this)[body.fn];
      return json_({ ok: true, result: fn.apply(null, args) });
    }
    var kind = String(body.kind || (body.amount && !body.text ? 'wallet' : 'sms')).toLowerCase();
    var result;
    if (kind === 'wallet') result = logWallet_(body);
    else if (kind === 'manual') result = { status: 'logged', entry: api_save(body.k, body.entry || body) };
    else result = logSms_(body);
    return json_(result);
  } catch (err) {
    var msg = String(err && err.message || err);
    return json_(body.fn ? { ok: false, error: msg } : { status: 'error', summary: msg });
  }
}

/** Functions the web app may call through doPost. */
var API_FUNCTIONS = ['api_getData', 'api_since', 'api_save', 'api_delete', 'api_parse', 'api_logSms', 'api_saveBudget',
  'api_deleteBudget', 'api_addCategory', 'api_deleteCategory', 'api_setCurrency', 'api_uploadPhoto',
  'api_pinStatus', 'api_unlock', 'api_setPin', 'api_deleteSeries', 'api_import', 'api_exportCsv'];

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Sheet helpers ----------

function sheet_(k) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(SHEETS[k].name);
  if (!sh) { setup(); sh = ss.getSheetByName(SHEETS[k].name); }
  // Add header cells for columns introduced by newer versions (e.g. "series").
  var cols = SHEETS[k].cols, head = sh.getRange(1, 1, 1, cols.length).getValues()[0];
  if (head[cols.length - 1] !== cols[cols.length - 1]) sh.getRange(1, 1, 1, cols.length).setValues([cols]);
  return sh;
}

function readAll_(k) {
  var sh = sheet_(k);
  var cols = SHEETS[k].cols;
  var n = sh.getLastRow() - 1;
  if (n <= 0) return [];
  return sh.getRange(2, 1, n, cols.length).getValues().map(function (r, i) {
    var o = { _row: i + 2 };
    cols.forEach(function (c, j) { o[c] = r[j] instanceof Date ? r[j].toISOString() : r[j]; });
    return o;
  });
}

function rowOf_(k, obj) { return SHEETS[k].cols.map(function (c) { return obj[c] === undefined || obj[c] === null ? '' : obj[c]; }); }

function findRow_(k, id) {
  var rows = readAll_(k);
  for (var i = 0; i < rows.length; i++) if (String(rows[i].id) === String(id)) return rows[i];
  return null;
}

function learnedRules_() {
  var map = {};
  readAll_('rules').forEach(function (r) { if (r.merchant) map[String(r.merchant).toLowerCase()] = r.category; });
  return map;
}

function learn_(merchant, category) {
  var m = String(merchant || '').toLowerCase().trim();
  if (!m || m === 'unknown' || !category || category === 'Other' || category === 'Income') return;
  var sh = sheet_('rules');
  var rows = readAll_('rules');
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].merchant).toLowerCase() === m) { sh.getRange(rows[i]._row, 2).setValue(category); return; }
  }
  sh.appendRow([m, category]);
}

// ---------- Recording ----------

function logSms_(b) {
  var text = String(b.text || b.message || '').trim();
  if (!text) return { status: 'ignored', summary: 'No message text (normal when the Shortcut is run by hand).' };
  var cur = currency_();
  var parsed = PP.parse(text, cur);
  if (!parsed) return { status: 'ignored', summary: 'Not a transaction (no amount, OTP, promo or reminder).' };
  var recordAs = String(b.recordAs || 'auto').toLowerCase();
  if (recordAs === 'expense') parsed.isIncome = false;
  if (recordAs === 'income') parsed.isIncome = true;
  var category = PP.categorize(parsed.merchant, text, parsed.isIncome, learnedRules_());
  var bank = (b.bank && String(b.bank).trim()) || PP.detectBank(text, b.sender) || '';
  return record_({
    amount: parsed.amount, currency: parsed.currency, type: parsed.isIncome ? 'income' : 'expense',
    category: category, merchant: parsed.merchant || 'Unknown', bank: bank, account: parsed.account || '',
    source: 'sms', raw: text, review: parsed.confidence < 0.6 ? 1 : 0
  });
}

function logWallet_(b) {
  var cur = currency_();
  var money = PP.parseAmountString(String(b.amount || ''), cur);
  if (!money || !(money.value > 0)) return { status: 'ignored', summary: 'No amount from the Wallet trigger.' };
  var merchant = String(b.merchant || '').trim();
  var card = String(b.card || '').trim();
  return record_({
    amount: money.value, currency: money.currency, type: 'expense',
    category: PP.categorize(merchant, null, false, learnedRules_()), merchant: merchant || 'Unknown',
    bank: (b.bank && String(b.bank).trim()) || PP.walletBank(card) || '',
    account: (card.match(/(\d{4})(?!.*\d)/) || [])[1] || '', source: 'wallet',
    raw: 'Wallet: ' + b.amount + ' at ' + (merchant || '?') + (card ? ' – ' + card : ''), review: merchant ? 0 : 1
  });
}

/** Insert with duplicate merging (Wallet + SMS for the same purchase, or one SMS caught by two automations). */
function record_(entry) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var now = new Date();
    var rows = readAll_('tx');
    var dup = null;
    for (var i = rows.length - 1; i >= 0 && i >= rows.length - 50; i--) {
      var r = rows[i];
      var dt = Math.abs(now - new Date(r.date));
      if (dt <= 15 * 60 * 1000 && Math.abs(Number(r.amount) - entry.amount) < 0.0005 && r.currency === entry.currency &&
          (r.type === entry.type || (r.type === 'transfer' && r.raw === entry.raw)) &&
          (r.source !== entry.source || r.raw === entry.raw)) { dup = r; break; }
    }
    if (dup) {
      var sh = sheet_('tx');
      if ((!dup.bank) && entry.bank) sh.getRange(dup._row, SHEETS.tx.cols.indexOf('bank') + 1).setValue(entry.bank);
      if ((dup.merchant === 'Unknown' || !dup.merchant) && entry.merchant !== 'Unknown')
        sh.getRange(dup._row, SHEETS.tx.cols.indexOf('merchant') + 1).setValue(entry.merchant);
      return { status: 'merged', summary: fmt_(entry.amount, entry.currency) + ' was already recorded – merged.', entry: dup };
    }
    entry.id = Utilities.getUuid();
    entry.date = entry.date || now.toISOString();
    entry.created = now.toISOString();

    // Money moved between your own accounts: the out-going and in-coming legs become one internal transfer.
    var leg = findTransferLeg_(entry, rows);
    if (leg) {
      var out = entry.type === 'expense' ? entry : leg, inn = entry.type === 'expense' ? leg : entry;
      markTransfer_(leg);
      entry.type = 'transfer';
      entry.category = 'Transfers';
      sheet_('tx').appendRow(rowOf_('tx', entry));
      pushAlert_('tx', '⇄ ' + fmt_(entry.amount, entry.currency) + ' · Transfer',
        (out.bank || '?') + ' → ' + (inn.bank || '?'), entry.id);
      return { status: 'logged', entry: entry,
        summary: 'Internal transfer ' + fmt_(entry.amount, entry.currency) + ' ' + (out.bank || '') + ' → ' + (inn.bank || '') +
          ' (not counted as income or expense)' };
    }

    sheet_('tx').appendRow(rowOf_('tx', entry));
    pushAlert_('tx', (entry.type === 'income' ? '+' : '−') + fmt_(entry.amount, entry.currency) + ' · ' + entry.category,
      [entry.merchant !== 'Unknown' ? entry.merchant : '', entry.bank].filter(String).join(' · ') || entry.source, entry.id);
    checkBudgets_(entry);
    return {
      status: 'logged', entry: entry,
      summary: 'Recorded ' + fmt_(entry.amount, entry.currency) + ' · ' + entry.category +
        (entry.merchant !== 'Unknown' ? ' · ' + entry.merchant : '')
    };
  } finally {
    lock.releaseLock();
  }
}

// ---------- Internal transfers ----------

var TRANSFER_WINDOW_MS = 15 * 60 * 1000;

function transferLike_(t) {
  return t.category === 'Transfers' ||
    /\b(transfer(?:red)?|trf|iban|fawri\+?|fawateer|benefit ?pay|beneficiary|own account|between accounts)\b/i.test(String(t.raw || ''));
}

/** Same amount & currency, one expense + one income, within 15 minutes, different (or unknown) banks, and transfer-like. */
function isTransferPair_(a, b) {
  var types = [a.type, b.type].sort().join('/');
  if (types !== 'expense/income') return false;
  if (a.currency !== b.currency || Math.abs(Number(a.amount) - Number(b.amount)) >= 0.0005) return false;
  if (Math.abs(new Date(a.date) - new Date(b.date)) > TRANSFER_WINDOW_MS) return false;
  if (a.bank && b.bank && String(a.bank).toLowerCase() === String(b.bank).toLowerCase()) return false;
  return transferLike_(a) || transferLike_(b);
}

function findTransferLeg_(entry, rows) {
  for (var i = rows.length - 1; i >= 0 && i >= rows.length - 50; i--) {
    if (isTransferPair_(entry, rows[i])) return rows[i];
  }
  return null;
}

function markTransfer_(row) {
  var sh = sheet_('tx');
  sh.getRange(row._row, SHEETS.tx.cols.indexOf('type') + 1).setValue('transfer');
  sh.getRange(row._row, SHEETS.tx.cols.indexOf('category') + 1).setValue('Transfers');
  row.type = 'transfer';
  row.category = 'Transfers';
}

/** Re-scan everything recorded so far and turn matching out/in pairs into internal transfers. Safe to run any time. */
function fixTransfers() {
  var rows = readAll_('tx').sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
  var fixed = 0;
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].type === 'transfer') continue;
    for (var j = i + 1; j < rows.length && new Date(rows[j].date) - new Date(rows[i].date) <= TRANSFER_WINDOW_MS; j++) {
      if (rows[j].type !== 'transfer' && isTransferPair_(rows[i], rows[j])) {
        markTransfer_(rows[i]); markTransfer_(rows[j]); fixed++; break;
      }
    }
  }
  Logger.log('Internal transfers found: ' + fixed);
  return fixed;
}

function fmt_(v, cur) {
  var d = (cur === 'BHD' || cur === 'KWD' || cur === 'OMR') ? 3 : (cur === 'JPY' ? 0 : 2);
  return cur + ' ' + Number(v).toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// ---------- Alerts (polled by the Android app for notifications) ----------

function pushAlert_(kind, title, body, ref) {
  var sh = sheet_('alerts');
  sh.appendRow([Utilities.getUuid(), new Date().toISOString(), title, body, kind, ref || '']);
  var extra = sh.getLastRow() - 1 - 300;          // keep the last 300
  if (extra > 0) sh.deleteRows(2, extra);
}

// ---------- Budgets ----------

function budgetInterval_(b, at) {
  at = at || new Date();
  var s, e;
  switch (b.period) {
    case 'daily': s = new Date(at.getFullYear(), at.getMonth(), at.getDate()); e = new Date(s); e.setDate(e.getDate() + 1); break;
    case 'weekly':
      s = new Date(at.getFullYear(), at.getMonth(), at.getDate() - ((at.getDay() + 6) % 7)); // Monday
      e = new Date(s); e.setDate(e.getDate() + 7); break;
    case 'yearly': s = new Date(at.getFullYear(), 0, 1); e = new Date(at.getFullYear() + 1, 0, 1); break;
    case 'custom':
      s = new Date(b.start); e = new Date(b.end); e.setDate(e.getDate() + 1); break;
    default: s = new Date(at.getFullYear(), at.getMonth(), 1); e = new Date(at.getFullYear(), at.getMonth() + 1, 1);
  }
  return { start: s, end: e };
}

function checkBudgets_(entry) {
  if (entry.type !== 'expense') return;
  var budgets = readAll_('budgets');
  if (!budgets.length) return;
  var txs = readAll_('tx');
  var props = PropertiesService.getScriptProperties();
  budgets.forEach(function (b) {
    if (b.category && b.category !== entry.category) return;
    if ((b.currency || currency_()) !== entry.currency) return;
    var iv = budgetInterval_(b);
    var spent = txs.filter(function (t) {
      var d = new Date(t.date);
      return t.type === 'expense' && t.currency === entry.currency && d >= iv.start && d < iv.end &&
        (!b.category || t.category === b.category) && String(t.id) !== String(entry.id);
    }).reduce(function (a, t) { return a + Number(t.amount); }, 0) +
      (new Date(entry.date || Date.now()) >= iv.start && new Date(entry.date || Date.now()) < iv.end ? Number(entry.amount) : 0);
    var ratio = spent / Number(b.limit || 1);
    var warn = Number(b.warnAt || 0.8);
    var key = 'alert-' + b.id + '-' + iv.start.getTime();
    var level = ratio >= 1 ? 'over' : ratio >= warn ? 'warn' : '';
    if (!level || props.getProperty(key) === 'over' || props.getProperty(key) === level) return;
    props.setProperty(key, level);
    var name = b.category || 'Overall';
    pushAlert_('budget', level === 'over' ? name + ' budget exceeded' : name + ' budget ' + Math.round(ratio * 100) + '% used',
      level === 'over' ? 'Over by ' + fmt_(spent - b.limit, entry.currency)
        : fmt_(b.limit - spent, entry.currency) + ' left', b.id);
  });
}

// ---------- API for the web app (google.script.run) and the Android app ----------

function api_getData(k) {
  checkKey_(k);
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('TRANSFER_FIX_V1')) {
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try { fixTransfers(); props.setProperty('TRANSFER_FIX_V1', '1'); } finally { lock.releaseLock(); }
  }
  return {
    currency: currency_(),
    url: ScriptApp.getService().getUrl(),
    transactions: readAll_('tx').map(clean_),
    budgets: readAll_('budgets').map(clean_),
    categories: readAll_('categories').map(clean_),
    builtins: PP.CATEGORIES
  };
}

function api_since(k, t) {
  checkKey_(k);
  var alerts = readAll_('alerts').filter(function (a) { return new Date(a.time).getTime() > t; }).map(clean_);
  return { now: Date.now(), alerts: alerts };
}

function clean_(o) { var c = {}; Object.keys(o).forEach(function (x) { if (x !== '_row') c[x] = o[x]; }); return c; }

/** Create or update a transaction from the web/Android form. */
function api_save(k, e) {
  checkKey_(k);
  var amount = Number(e.amount);
  if (!(amount > 0)) throw new Error('Enter an amount.');
  var entry = {
    id: e.id || '', date: e.date ? new Date(e.date).toISOString() : new Date().toISOString(), amount: amount,
    currency: e.currency || currency_(), type: e.type === 'income' || e.type === 'transfer' ? e.type : 'expense',
    category: e.category || (e.type === 'income' ? 'Income' : 'Other'),
    merchant: (e.merchant && String(e.merchant).trim()) || 'Unknown', bank: e.bank || '', account: e.account || '',
    source: e.source || 'manual', note: e.note || '', raw: e.raw || '', review: 0, photo: e.photo || ''
  };
  if (e.rememberCategory) learn_(entry.merchant, entry.category);
  var months = Math.min(12, Math.max(0, parseInt(e.splitMonths, 10) || 0));
  if (months >= 2) return saveInstallments_(entry, months);
  if (entry.id) {
    var existing = findRow_('tx', entry.id);
    if (existing) entry.series = existing.series || '';
  }
  if (entry.id) {
    var row = findRow_('tx', entry.id);
    if (!row) throw new Error('Entry not found.');
    entry.created = row.created;
    sheet_('tx').getRange(row._row, 1, 1, SHEETS.tx.cols.length).setValues([rowOf_('tx', entry)]);
    return entry;
  }
  return record_(entry).entry;
}

// ---------- Instalments ----------

function decimals_(cur) { return (cur === 'BHD' || cur === 'KWD' || cur === 'OMR') ? 3 : (cur === 'JPY' ? 0 : 2); }

/** Equal parts rounded to the currency's decimals; the last part absorbs the rounding so the sum is exact. */
function splitAmounts_(total, n, cur) {
  var f = Math.pow(10, decimals_(cur));
  var per = Math.floor(Math.round(total * f) / n) / f;
  var parts = [];
  for (var i = 0; i < n - 1; i++) parts.push(per);
  parts.push(Math.round((total - per * (n - 1)) * f) / f);
  return parts;
}

/** Same day of the month, i months later (31 Jan + 1 → 28/29 Feb). */
function addMonthsSameDay_(iso, i) {
  var d = new Date(iso), y = d.getFullYear(), m = d.getMonth() + i;
  var last = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(d.getDate(), last), d.getHours(), d.getMinutes(), d.getSeconds()).toISOString();
}

/** Splits one entry (new, or an existing row) into `months` monthly instalments. */
function saveInstallments_(entry, months) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var total = entry.amount, parts = splitAmounts_(total, months, entry.currency);
    var series = Utilities.getUuid(), now = new Date(), sh = sheet_('tx'), first = null;
    var baseNote = entry.note ? entry.note + ' · ' : '';
    var existing = entry.id ? findRow_('tx', entry.id) : null;
    if (entry.id && !existing) throw new Error('Entry not found.');
    for (var i = 0; i < months; i++) {
      var inst = {};
      Object.keys(entry).forEach(function (c) { inst[c] = entry[c]; });
      inst.amount = parts[i];
      inst.date = addMonthsSameDay_(entry.date, i);
      inst.note = baseNote + 'Instalment ' + (i + 1) + '/' + months + ' of ' + fmt_(total, entry.currency);
      inst.series = series;
      if (i === 0 && existing) {
        inst.id = existing.id; inst.created = existing.created;
        sh.getRange(existing._row, 1, 1, SHEETS.tx.cols.length).setValues([rowOf_('tx', inst)]);
      } else {
        inst.id = Utilities.getUuid(); inst.created = now.toISOString();
        if (i > 0) { inst.raw = ''; inst.photo = i === 0 ? inst.photo : ''; }
        sh.appendRow(rowOf_('tx', inst));
      }
      if (new Date(inst.date) <= now) checkBudgets_(inst);
      if (i === 0) first = inst;
    }
    pushAlert_('tx', (entry.type === 'income' ? '+' : '−') + fmt_(total, entry.currency) + ' · ' + entry.category,
      'Split into ' + months + ' monthly instalments of ' + fmt_(parts[0], entry.currency), first.id);
    first.instalments = months;
    return first;
  } finally {
    lock.releaseLock();
  }
}

/** Deletes every instalment of a split. */
function api_deleteSeries(k, series) {
  checkKey_(k);
  if (!series) return 0;
  var sh = sheet_('tx'), n = 0;
  readAll_('tx').filter(function (r) { return r.series === series; }).reverse().forEach(function (r) { sh.deleteRow(r._row); n++; });
  return n;
}

// ---------- Import / export (CSV shared with the iPhone app) ----------

/** Columns written by both apps' Export CSV. */
var CSV_COLS = ['Date', 'Merchant', 'Category', 'Amount', 'Currency', 'Type', 'Source', 'Bank', 'Account', 'Note', 'Raw Text', 'Series'];
/** Header names accepted on import (lower-case, spaces/underscores removed) → field. Covers both apps and the Sheet. */
var CSV_ALIASES = { date: 'date', datetime: 'date', time: 'date', when: 'date', amount: 'amount', value: 'amount',
  currency: 'currency', cur: 'currency', type: 'type', direction: 'type', category: 'category', merchant: 'merchant',
  payee: 'merchant', description: 'merchant', bank: 'bank', account: 'account', card: 'account', source: 'source',
  note: 'note', notes: 'note', rawtext: 'raw', raw: 'raw', message: 'raw', sms: 'raw', series: 'series' };

/** RFC 4180 CSV → array of rows (handles quotes, doubled quotes, commas and newlines inside quotes, CRLF, BOM). */
function parseCsv_(text) {
  var s = String(text || '').replace(/^\uFEFF/, ''), rows = [], row = [], f = '', q = false;
  for (var i = 0; i < s.length; i++) {
    var c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(f); f = ''; rows.push(row); row = [];
    } else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); });
}

function csvField_(v) {
  var t = v === undefined || v === null ? '' : String(v);
  return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
}

/** ISO 8601, "2026-12-14 10:05", or day-first "14/12/2026 10:05". */
function parseCsvDate_(v) {
  var t = String(v || '').trim();
  if (!t) return null;
  var m = t.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})(?:[ T,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 12), +(m[5] || 0), +(m[6] || 0));
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ ](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 12), +(m[5] || 0), +(m[6] || 0));
  var d = new Date(t);
  return isNaN(d.getTime()) ? null : d;
}

function csvSource_(v) {
  var t = String(v || '').toLowerCase();
  if (/sms|message/.test(t)) return 'sms';
  if (/wallet|apple pay/.test(t)) return 'wallet';
  if (/notif/.test(t)) return 'notification';
  if (/manual/.test(t)) return 'manual';
  return 'import';
}

/** Turns CSV text into transaction entries. Returns { entries, errors }. */
function csvToEntries_(text, defaultCurrency) {
  var rows = parseCsv_(text);
  if (rows.length < 2) return { entries: [], errors: ['The file has no transactions (a header row and at least one row are needed).'] };
  var map = rows[0].map(function (h) { return CSV_ALIASES[String(h).toLowerCase().replace(/[\s_]/g, '')] || null; });
  if (map.indexOf('date') < 0 || map.indexOf('amount') < 0) {
    return { entries: [], errors: ['The header row needs at least a Date and an Amount column.'] };
  }
  var entries = [], errors = [];
  for (var i = 1; i < rows.length; i++) {
    var o = {};
    map.forEach(function (f, j) { if (f && o[f] === undefined) o[f] = String(rows[i][j] === undefined ? '' : rows[i][j]).trim(); });
    var date = parseCsvDate_(o.date);
    var num = parseFloat(String(o.amount || '').replace(/[^0-9.\-]/g, ''));
    if (!date || !(Math.abs(num) > 0)) { errors.push('Row ' + (i + 1) + ': no valid date or amount'); continue; }
    var ty = String(o.type || '').toLowerCase();
    var type = /transfer/.test(ty) ? 'transfer' : /income|credit|in$/.test(ty) ? 'income' : 'expense';
    var cur = String(o.currency || defaultCurrency).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) || defaultCurrency;
    entries.push({
      date: date.toISOString(), amount: Math.round(Math.abs(num) * 1000) / 1000, currency: cur, type: type,
      category: o.category || (type === 'income' ? 'Income' : type === 'transfer' ? 'Transfers' : 'Other'),
      merchant: o.merchant || 'Unknown', bank: o.bank || '', account: String(o.account || '').replace(/\D/g, '').slice(-4),
      source: csvSource_(o.source), note: o.note || '', raw: o.raw || '', review: 0, photo: '', series: o.series || ''
    });
  }
  return { entries: entries, errors: errors };
}

/** Already recorded: same currency and amount within 2 minutes (direction must match unless one side is a transfer). */
function isSameTx_(a, b) {
  return a.currency === b.currency && Math.abs(Number(a.amount) - Number(b.amount)) < 0.0005 &&
    Math.abs(new Date(a.date) - new Date(b.date)) <= 2 * 60 * 1000 &&
    (a.type === b.type || a.type === 'transfer' || b.type === 'transfer');
}

/** Imports a CSV exported by the iPhone app, this web app or a spreadsheet. Entries already present are skipped. */
function api_import(k, text) {
  checkKey_(k);
  var parsed = csvToEntries_(text, currency_());
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var existing = readAll_('tx'), now = new Date().toISOString(), add = [], skipped = 0;
    parsed.entries.forEach(function (e) {
      var dup = existing.some(function (x) { return isSameTx_(x, e); }) || add.some(function (x) { return isSameTx_(x, e); });
      if (dup) { skipped++; return; }
      e.id = Utilities.getUuid(); e.created = now;
      add.push(e);
    });
    if (add.length) {
      var sh = sheet_('tx');
      sh.getRange(sh.getLastRow() + 1, 1, add.length, SHEETS.tx.cols.length).setValues(add.map(function (e) { return rowOf_('tx', e); }));
    }
    return { added: add.length, skipped: skipped, errors: parsed.errors.slice(0, 5), errorCount: parsed.errors.length };
  } finally {
    lock.releaseLock();
  }
}

/** Every transaction as CSV, in the format the iPhone app imports. */
function exportCsv_() {
  var rows = readAll_('tx').sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
  var label = { sms: 'SMS', wallet: 'Apple Wallet', manual: 'Manual', notification: 'Notification' };
  return [CSV_COLS.join(',')].concat(rows.map(function (t) {
    var type = t.type === 'income' ? 'Income' : t.type === 'transfer' ? 'Transfer' : 'Expense';
    return [new Date(t.date).toISOString(), t.merchant, t.category, Number(t.amount).toFixed(decimals_(t.currency)), t.currency,
      type, label[t.source] || t.source || '', t.bank, t.account, t.note, t.raw, t.series].map(csvField_).join(',');
  })).join('\r\n') + '\r\n';
}

function api_exportCsv(k) { checkKey_(k); return exportCsv_(); }

function api_delete(k, id) {
  checkKey_(k);
  var row = findRow_('tx', id);
  if (row) sheet_('tx').deleteRow(row._row);
  return true;
}

/** Preview what an SMS would record (used by "Paste SMS"). */
function api_parse(k, text) {
  checkKey_(k);
  var p = PP.parse(text, currency_());
  if (!p) return null;
  p.category = PP.categorize(p.merchant, text, p.isIncome, learnedRules_());
  p.bank = PP.detectBank(text, null);
  return p;
}

function api_logSms(k, text) {
  checkKey_(k);
  return logSms_({ text: text });
}

function api_saveBudget(k, b) {
  checkKey_(k);
  if (!(Number(b.limit) > 0)) throw new Error('Enter a limit.');
  var obj = {
    id: b.id || Utilities.getUuid(), category: b.category || '', period: b.period || 'monthly', limit: Number(b.limit),
    currency: b.currency || currency_(), start: b.start || '', end: b.end || '', warnAt: Number(b.warnAt || 0.8),
    created: b.created || new Date().toISOString()
  };
  var row = b.id ? findRow_('budgets', b.id) : null;
  if (row) sheet_('budgets').getRange(row._row, 1, 1, SHEETS.budgets.cols.length).setValues([rowOf_('budgets', obj)]);
  else sheet_('budgets').appendRow(rowOf_('budgets', obj));
  return obj;
}

function api_deleteBudget(k, id) {
  checkKey_(k);
  var row = findRow_('budgets', id);
  if (row) sheet_('budgets').deleteRow(row._row);
  return true;
}

function api_addCategory(k, c) {
  checkKey_(k);
  var name = String(c.name || '').trim();
  if (!name) throw new Error('Enter a name.');
  var exists = PP.CATEGORIES.concat(readAll_('categories')).some(function (x) {
    return String(x.name).toLowerCase() === name.toLowerCase();
  });
  if (exists) throw new Error('That category already exists.');
  sheet_('categories').appendRow([name, c.icon || '🏷️', c.color || '#10B981']);
  return true;
}

function api_deleteCategory(k, name) {
  checkKey_(k);
  readAll_('categories').reverse().forEach(function (r) {
    if (r.name === name) sheet_('categories').deleteRow(r._row);
  });
  return true;
}

function api_setCurrency(k, cur) {
  checkKey_(k);
  PropertiesService.getScriptProperties().setProperty('CURRENCY', String(cur || 'BHD').toUpperCase());
  return true;
}

/** Whether the web app asks for a PIN (the only call allowed without one). */
function api_pinStatus(k) { checkKey_(k); return { enabled: pinEnabled_() }; }

/** Reaching here means doPost already accepted the PIN. */
function api_unlock(k) { checkKey_(k); return true; }

/** Set, change ('' removes) the PIN. doPost has already checked the current PIN, if one is set. */
function api_setPin(k, newPin) {
  checkKey_(k);
  var props = PropertiesService.getScriptProperties();
  newPin = String(newPin || '');
  if (!newPin) { ['PIN_HASH', 'PIN_SALT', 'PIN_FAILS', 'PIN_LOCK_UNTIL'].forEach(function (p) { props.deleteProperty(p); }); return { enabled: false }; }
  if (!/^\d{4,8}$/.test(newPin)) throw new Error('The PIN must be 4 to 8 digits.');
  var salt = Utilities.getUuid().replace(/-/g, '');
  props.setProperty('PIN_SALT', salt);
  props.setProperty('PIN_HASH', pinHash_(newPin, salt));
  props.setProperty('PIN_FAILS', '0');
  return { enabled: true };
}

/** Store a photo attachment in Drive (folder "Pocket Pulse attachments"); returns its link. */
function api_uploadPhoto(k, base64, mime, name) {
  checkKey_(k);
  var folders = DriveApp.getFoldersByName('Pocket Pulse attachments');
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder('Pocket Pulse attachments');
  var blob = Utilities.newBlob(Utilities.base64Decode(base64), mime || 'image/jpeg', name || ('receipt-' + Date.now() + '.jpg'));
  var file = folder.createFile(blob);
  return 'https://drive.google.com/file/d/' + file.getId() + '/view';
}
