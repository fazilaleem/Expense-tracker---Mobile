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
fs.writeFileSync(path.join(__dirname, 'dist', 'Code.gs'),
  header + parser + '\n\n' + server + '\n\nvar PAGE_HTML = ' + JSON.stringify(page) + ';\n');

// Local preview: fake google.script.run backed by demo data and the real parser.
const mock = fs.readFileSync(path.join(__dirname, 'test', 'mock.js'), 'utf8');
fs.writeFileSync(path.join(__dirname, 'dist', 'preview.html'),
  page.replace('__PP_KEY__', () => 'demo-key').replace('<script>', () => '<script>' + parser + '\n' + mock + '\n</script>\n<script>'));
console.log('Built dist/Code.gs (' + fs.statSync(path.join(__dirname, 'dist', 'Code.gs')).size + ' bytes) and dist/preview.html');
