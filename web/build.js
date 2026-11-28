// Builds dist/Code.gs – a single file to paste into Google Apps Script – and dist/preview.html for local testing.
const fs = require('fs');
const path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const parser = src('parser.js'), server = src('server.js'), page = src('index.html');
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });

const header = `/**
 * Pocket Pulse – Google Apps Script (single file).
 * 1. Open your Google Sheet ▸ Extensions ▸ Apps Script.
 * 2. Replace everything in Code.gs with this file and press Save.
 * 3. Select the function "setup" and press ▶ Run (allow the permissions).
 * 4. Deploy ▸ New deployment ▸ type: Web app ▸ Execute as: Me ▸ Who has access: Anyone ▸ Deploy.
 * 5. Open the Web app URL with ?k=YOUR_KEY (the key is shown in the execution log after setup).
 * Generated file – edit web/src/* in the repository and run "node web/build.js".
 */\n\n`;
// Apps Script's HtmlService strips JavaScript comments from served pages, and its stripper mistakes text such as
// accept="image/*" for a comment opener – it silently cut the rest of the script off. So the page script is shipped
// base64url-encoded (only A-Z a-z 0-9 - _, nothing a comment stripper can touch) and decoded into a <script> at load.
function encodePage(html) {
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('index.html: inline <script> not found');
  const body = m[1]
    .replace("const KEY = '__PP_KEY__';", 'const KEY = window.__PP_K;')
    .replace("const API_URL = '__PP_URL__';", 'const API_URL = window.__PP_U;');
  if (body.includes('__PP_KEY__') || body.includes('__PP_URL__')) throw new Error('index.html: unexpected placeholder use');
  const b64 = Buffer.from(body, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const loader = "<script>window.__PP_K = '__PP_KEY__'; window.__PP_U = '__PP_URL__';\n" +
    "(function (b) { var s = document.createElement('script');\n" +
    "  b = atob(b.replace(/-/g, '+').replace(/_/g, '/'));\n" +
    "  s.text = new TextDecoder().decode(Uint8Array.from(b, function (c) { return c.charCodeAt(0); }));\n" +
    "  document.body.appendChild(s); })('" + b64 + "');\n</script>";
  return html.slice(0, m.index) + loader + html.slice(m.index + m[0].length);
}
fs.writeFileSync(path.join(__dirname, 'dist', 'Code.gs'),
  header + parser + '\n\n' + server + '\n\nvar PAGE_HTML = ' + JSON.stringify(encodePage(page)) + ';\n');

// Local preview: fake google.script.run backed by demo data and the real parser.
const mock = fs.readFileSync(path.join(__dirname, 'test', 'mock.js'), 'utf8');
fs.writeFileSync(path.join(__dirname, 'dist', 'preview.html'),
  page.replace('__PP_KEY__', () => 'demo-key').replace('<script>', () => '<script>' + parser + '\n' + mock + '\n</script>\n<script>'));
console.log('Built dist/Code.gs (' + fs.statSync(path.join(__dirname, 'dist', 'Code.gs')).size + ' bytes) and dist/preview.html');
