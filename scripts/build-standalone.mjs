import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
fs.mkdirSync(distDir, { recursive: true });

// 1. Collect all WebP assets as data URIs
const cardsDir = path.join(rootDir, 'assets', 'cards');
const assetsMap = {};
for (const file of fs.readdirSync(cardsDir).sort()) {
  if (!file.endsWith('.webp')) continue;
  const key = file.replace(/\.webp$/, '');
  const b64 = fs.readFileSync(path.join(cardsDir, file)).toString('base64');
  assetsMap[key] = `data:image/webp;base64,${b64}`;
}

// 2. Inline CSS + all ES modules cleanly in dependency order
const css = fs.readFileSync(path.join(rootDir, 'styles.css'), 'utf8');
const moduleFiles = [
  'cards.js',
  'engine.js',
  'ai.js',
  'sound.js',
  'physics.js',
  'progression.js',
  'tutorial.js',
  'ui.js',
];

function stripModuleSyntax(src) {
  return src
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+(?=(?:const|let|var|function|class)\b)/gm, '');
}

const bundledJs = [
  `window.__BSR_ASSETS__ = ${JSON.stringify(assetsMap)};`,
  '(function () {',
  ...moduleFiles.map((f) => stripModuleSyntax(fs.readFileSync(path.join(rootDir, 'src', f), 'utf8'))),
  '})();',
].join('\n\n');

const htmlTemplate = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const standaloneHtml = htmlTemplate
  .replace('<link rel="stylesheet" href="styles.css" />', `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="src/ui.js"></script>', `<script>\n${bundledJs}\n</script>`)
  .replace('src="assets/cards/cover.webp"', 'src=""');

const outPath = path.join(distDir, 'butterfly-space-rescue-standalone.html');
fs.writeFileSync(outPath, standaloneHtml, 'utf8');
const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
console.log(`Built standalone bundle: ${outPath} (${sizeMb} MB)`);
