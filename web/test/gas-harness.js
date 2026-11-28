// Minimal Apps Script stand-in: run dist/Code.gs in Node, then drive the page in Chromium
// with google.script.run wired to the real server functions.
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const code = fs.readFileSync(require('path').join(__dirname, '..', 'dist', 'Code.gs'), 'utf8');
const sheets = {};
function Sheet(name) { this.name = name; this.rows = []; }
Sheet.prototype = {
  getLastRow() { return this.rows.length; },
  appendRow(r) { this.rows.push(r.slice()); },
  setFrozenRows() {}, deleteRows(s, n) { this.rows.splice(s - 1, n); }, deleteRow(r) { this.rows.splice(r - 1, 1); },
  getRange(r, c, nr, nc) { const sh = this; nr = nr || 1; nc = nc || 1; return {
    setFontWeight() { return this; }, setBackground() { return this; },
    getValues() { return sh.rows.slice(r - 1, r - 1 + nr).map(row => { const o = row.slice(c - 1, c - 1 + nc); while (o.length < nc) o.push(''); return o; }); },
    setValues(v) { v.forEach((row, i) => { sh.rows[r - 1 + i] = sh.rows[r - 1 + i] || []; row.forEach((x, j) => sh.rows[r - 1 + i][c - 1 + j] = x); }); },
    setValue(x) { sh.rows[r - 1][c - 1] = x; } }; }
};
const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = new Sheet(n)), getSheets: () => Object.values(sheets), deleteSheet() {} };
const props = {};
const ctx = {
  console, JSON, Math, Date, String, Number, Object, Array, RegExp, Error, parseFloat, isNaN,
  SpreadsheetApp: { getActive: () => ss },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => props[k] = String(v), deleteProperty: k => { delete props[k]; } }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  Utilities: { getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
    computeDigest: (alg, s) => [...crypto.createHash(alg).update(s, 'utf8').digest()].map(b => b > 127 ? b - 256 : b),
    base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64'), base64Decode: s => Buffer.from(s, 'base64'), newBlob: () => ({}) },
  Logger: { log: () => {} },
  ScriptApp: { getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/TEST/exec' }) },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ setMimeType() { return this; }, text: t }) },
  HtmlService: { XFrameOptionsMode: { ALLOWALL: 1 }, createHtmlOutput: h => ({ html: h, setTitle() { return this; }, addMetaTag() { return this; }, setXFrameOptionsMode() { return this; } }) }
};
vm.createContext(ctx);
vm.runInContext(code, ctx);
ctx.setup();
module.exports = { ctx, props };
