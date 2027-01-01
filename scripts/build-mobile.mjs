/**
 * Builds the clean production web bundle into ./www for Capacitor
 * (Google Play Android .aab and Apple App Store iOS .ipa).
 * Includes all 6 bundled Northern Ireland county road datasets so the
 * full 32,697-road map works 100% offline inside the native app binary.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'www');

const FILES = [
  'index.html',
  'privacy.html',
  'terms.html',
  'manifest.json',
  'sw.js'
];

const DIRS = [
  'assets',
  'css',
  'js',
  'vendor'
];

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (entry.startsWith('.')) continue;
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const f of FILES) {
  const src = path.join(ROOT, f);
  if (fs.existsSync(src)) copyRecursive(src, path.join(OUT, f));
}

for (const d of DIRS) {
  const src = path.join(ROOT, d);
  if (fs.existsSync(src)) copyRecursive(src, path.join(OUT, d));
}

console.log('✓ Built production mobile bundle in ./www (ready for `npx cap sync`)');
