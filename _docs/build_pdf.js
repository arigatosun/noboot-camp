const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { marked } = require('marked');

// 引数でファイル名指定可能、未指定なら設計書とテスト設計書の両方を生成
const targets = process.argv[2]
  ? [process.argv[2]]
  : ['pokemon_quiz_design', 'test_design'];

for (const name of targets) {
  buildOne(name);
}

function buildOne(baseName) {
const mdPath = path.join(__dirname, `${baseName}.md`);
const htmlPath = path.join(__dirname, `${baseName}.html`);
const pdfPath = path.join(__dirname, `${baseName}.pdf`);

if (!fs.existsSync(mdPath)) {
  console.warn(`⚠️  Skipping (not found): ${mdPath}`);
  return;
}

const md = fs.readFileSync(mdPath, 'utf-8');
const body = marked.parse(md);

const css = `
@page {
  size: A4;
  margin: 18mm 15mm 18mm 15mm;
}
* { box-sizing: border-box; }
html, body {
  font-family: "Yu Gothic UI", "Yu Gothic", "Meiryo", "Hiragino Sans",
               "Hiragino Kaku Gothic ProN", "Noto Sans JP",
               "Segoe UI Emoji", "Segoe UI Symbol", system-ui, sans-serif;
  font-size: 10.5pt;
  line-height: 1.65;
  color: #1a1a1a;
  background: #fff;
  margin: 0;
  padding: 0;
}
h1 {
  font-size: 22pt;
  border-bottom: 3px solid #ef4444;
  padding-bottom: 8px;
  margin-top: 0;
  color: #b91c1c;
  page-break-after: avoid;
}
h2 {
  font-size: 16pt;
  margin-top: 1.6em;
  padding: 6px 10px;
  background: linear-gradient(90deg, #fde68a 0%, #fef3c7 100%);
  border-left: 6px solid #f59e0b;
  color: #78350f;
  page-break-after: avoid;
}
h3 {
  font-size: 13pt;
  margin-top: 1.3em;
  color: #1e40af;
  border-left: 4px solid #3b82f6;
  padding-left: 8px;
  page-break-after: avoid;
}
h4 {
  font-size: 11.5pt;
  margin-top: 1em;
  color: #4c1d95;
  page-break-after: avoid;
}
p { margin: 0.5em 0; }
a { color: #2563eb; text-decoration: none; }
code {
  font-family: "Consolas", "Menlo", "Courier New", monospace;
  background: #f3f4f6;
  padding: 1px 5px;
  border-radius: 3px;
  font-size: 9.5pt;
}
pre {
  background: #1f2937;
  color: #f9fafb;
  padding: 12px 14px;
  border-radius: 6px;
  font-size: 9pt;
  line-height: 1.45;
  overflow-x: auto;
  page-break-inside: avoid;
}
pre code {
  background: transparent;
  color: inherit;
  padding: 0;
}
blockquote {
  border-left: 4px solid #10b981;
  background: #ecfdf5;
  margin: 0.8em 0;
  padding: 8px 14px;
  color: #064e3b;
  page-break-inside: avoid;
}
table {
  border-collapse: collapse;
  width: 100%;
  margin: 0.8em 0;
  font-size: 9.5pt;
  page-break-inside: avoid;
}
th, td {
  border: 1px solid #d1d5db;
  padding: 6px 10px;
  text-align: left;
  vertical-align: top;
}
th {
  background: #e0e7ff;
  color: #1e293b;
  font-weight: 600;
}
tr:nth-child(even) td { background: #f9fafb; }
ul, ol { margin: 0.5em 0; padding-left: 1.6em; }
li { margin: 0.25em 0; }
hr {
  border: none;
  border-top: 1px dashed #cbd5e1;
  margin: 1.4em 0;
}
strong { color: #b91c1c; }
.page-break { page-break-before: always; }
`;

const html = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<title>AIクイズスタジオ「ポケモンクイズバトル」設計書</title>
<style>${css}</style>
</head>
<body>
${body}
</body>
</html>`;

fs.writeFileSync(htmlPath, html, 'utf-8');
console.log('✅ HTML generated:', htmlPath);

// Find Edge or Chrome
const browsers = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
];
const browser = browsers.find((p) => fs.existsSync(p));
if (!browser) {
  console.error('❌ Edge/Chrome not found. Install one to generate PDF.');
  process.exit(1);
}

const fileUrl = 'file:///' + htmlPath.replace(/\\/g, '/');
console.log('🖨  Generating PDF via:', path.basename(browser));
execFileSync(browser, [
  '--headless=new',
  '--disable-gpu',
  '--no-pdf-header-footer',
  `--print-to-pdf=${pdfPath}`,
  fileUrl,
], { stdio: 'ignore' });

const size = (fs.statSync(pdfPath).size / 1024 / 1024).toFixed(2);
console.log(`✅ PDF generated: ${pdfPath} (${size} MB)`);
}
