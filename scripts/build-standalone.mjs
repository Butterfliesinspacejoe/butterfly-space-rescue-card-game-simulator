import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import vm from 'node:vm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
fs.mkdirSync(distDir, { recursive: true });

// 1. Collect all WebP assets as data URIs for standalone build
const cardsDir = path.join(rootDir, 'assets', 'cards');
const assetsMap = {};
for (const file of fs.readdirSync(cardsDir).sort()) {
  if (!file.endsWith('.webp')) continue;
  const key = file.replace(/\.webp$/, '');
  const b64 = fs.readFileSync(path.join(cardsDir, file)).toString('base64');
  assetsMap[key] = `data:image/webp;base64,${b64}`;
}

// 2. Concatenate all 8 ES modules into a single atomic, zero-cache-mismatch classic IIFE bundle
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

const appBundleJs = [
  '// Butterfly Space Rescue — Atomic App Bundle (compiled from src/*.js)',
  '(function () {',
  '"use strict";',
  ...moduleFiles.map((f) => `// --- ${f} ---\n` + stripModuleSyntax(fs.readFileSync(path.join(rootDir, 'src', f), 'utf8'))),
  '})();',
].join('\n\n');

// Verify compiled bundle parses cleanly with zero syntax or duplicate-declaration errors
new vm.Script(appBundleJs, { filename: 'app.bundle.js' });

// Write app.bundle.js for index.html (eliminates ES-module partial-cache mismatches!)
const appBundlePath = path.join(rootDir, 'app.bundle.js');
fs.writeFileSync(appBundlePath, appBundleJs, 'utf8');

// Build fully offline standalone single-file HTML (with embedded WebP data URIs)
const standaloneJs = `window.__BSR_ASSETS__ = ${JSON.stringify(assetsMap)};\n\n${appBundleJs}`;
new vm.Script(standaloneJs, { filename: 'standalone.inline.js' });

const htmlTemplate = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const coverSrc = assetsMap.cover || '';
const standaloneHtml = htmlTemplate
  .replace(/^\s*<link rel="manifest" href="manifest\.webmanifest" \/>\r?\n/m, '')
  .replace(/<link rel="stylesheet" href="styles\.css[^"]*" \/>/, () => `<style>\n${css}\n</style>`)
  .replace(/<script[^>]*src="(?:app\.bundle\.js|src\/ui\.js)[^"]*"[^>]*><\/script>/, () => `<script>\n${standaloneJs}\n</script>`)
  .replace('src="assets/cards/cover.webp"', () => `src="${coverSrc}"`);

const outPath = path.join(distDir, 'butterfly-space-rescue-standalone.html');
fs.writeFileSync(outPath, standaloneHtml, 'utf8');

console.log(`Built app bundle: ${appBundlePath} (${(fs.statSync(appBundlePath).size / 1024).toFixed(1)} KB)`);
console.log(`Built standalone bundle: ${outPath} (${(fs.statSync(outPath).size / (1024 * 1024)).toFixed(2)} MB)`);
