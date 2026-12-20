// Vérifie les pages HTML générées : fichiers requis, liens relatifs, pas d'URL de store inventée.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.join(root, 'dist');

const requiredHtml = [
  'index.html',
  'site/index.html',
  'site/en/index.html',
  'privacy/index.html',
  'support/index.html',
  'terms/index.html',
  'en/privacy/index.html',
  'en/support/index.html',
  'en/terms/index.html',
];

const requiredAssets = [
  'site/site.css',
  'site/fonts/SourceSans3-Regular.ttf',
  'site/fonts/SourceSans3-Bold.ttf',
  'icons/icon-192.png',
  'manifest.webmanifest',
  'sw.js',
];

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

if (!fs.existsSync(dist)) {
  fail('dist/ introuvable — lancez `npm run export:web`.');
  process.exit(1);
}

for (const rel of [...requiredHtml, ...requiredAssets]) {
  if (!fs.existsSync(path.join(dist, rel))) fail(`manquant : ${rel}`);
}

const htmlFiles = [];
const walk = (dir) => {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.html')) htmlFiles.push(p);
  }
};
walk(dist);

const attrRe = /\s(?:href|src)=["']([^"']+)["']/gi;
const storeRe = /(?:apps\.apple\.com|play\.google\.com|itunes\.apple\.com)/i;
const trackingRe = /(?:googletagmanager|google-analytics|gtag\(|facebook\.net|hotjar|segment\.com|mixpanel)/i;

function resolveLocal(fromFile, raw) {
  const cleaned = raw.split('#')[0].split('?')[0];
  if (!cleaned) return null;
  if (/^(https?:|mailto:|tel:|data:)/i.test(cleaned)) return { external: cleaned };
  if (cleaned.startsWith('/')) {
    const base = '/92mba';
    const withoutBase = cleaned === base || cleaned.startsWith(`${base}/`) ? cleaned.slice(base.length) || '/' : cleaned;
    return { file: path.join(dist, withoutBase) };
  }
  return { file: path.resolve(path.dirname(fromFile), cleaned) };
}

function existsTarget(target) {
  if (fs.existsSync(target) && fs.statSync(target).isFile()) return true;
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    return fs.existsSync(path.join(target, 'index.html'));
  }
  if (fs.existsSync(`${target}.html`)) return true;
  if (fs.existsSync(path.join(target, 'index.html'))) return true;
  return false;
}

let checked = 0;
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const rel = path.relative(dist, file);
  if (!/<html[\s>]/i.test(html) || !/<title>[^<]+<\/title>/i.test(html)) {
    fail(`${rel} : HTML incomplet`);
  }
  if (storeRe.test(html)) fail(`${rel} : URL de store non vérifiée`);
  if (trackingRe.test(html)) fail(`${rel} : outil de suivi détecté`);
  if (rel !== 'index.html' && rel !== '404.html' && !/name=["']viewport["']/.test(html)) {
    fail(`${rel} : viewport manquant`);
  }

  attrRe.lastIndex = 0;
  let match;
  while ((match = attrRe.exec(html))) {
    const href = match[1];
    const resolved = resolveLocal(file, href);
    if (!resolved) continue;
    checked += 1;
    if (resolved.external) {
      if (storeRe.test(resolved.external)) fail(`${rel} : lien store ${resolved.external}`);
      continue;
    }
    if (!existsTarget(resolved.file)) {
      fail(`${rel} : lien cassé ${href} → ${path.relative(dist, resolved.file)}`);
    }
  }
}

const css = fs.readFileSync(path.join(dist, 'site', 'site.css'), 'utf8');
for (const font of ['fonts/SourceSans3-Regular.ttf', 'fonts/SourceSans3-Bold.ttf']) {
  if (!css.includes(font)) fail(`site.css ne référence pas ${font}`);
  if (!fs.existsSync(path.join(dist, 'site', font))) fail(`police manquante ${font}`);
}

if (process.exitCode) {
  console.error('site check failed');
  process.exit(1);
}

console.log(`site check ok — ${htmlFiles.length} HTML, ${checked} liens, PWA et pages légales présentes.`);
