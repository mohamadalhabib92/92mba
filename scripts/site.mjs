// Copie les polices du dépôt vers dist/site/fonts après l'export web.
// Usage : appelé par `npm run export:web` après pwa.mjs, ou seul si dist/ existe déjà.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.join(root, 'dist');
const fontsDir = path.join(dist, 'site', 'fonts');

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html introuvable — lancez d’abord `npx expo export -p web`.');
  process.exit(1);
}

const required = [
  'site/index.html',
  'site/en/index.html',
  'site/site.css',
  'privacy/index.html',
  'support/index.html',
  'terms/index.html',
  'en/privacy/index.html',
  'en/support/index.html',
  'en/terms/index.html',
];

for (const rel of required) {
  const p = path.join(dist, rel);
  if (!fs.existsSync(p)) {
    console.error(`Page ou fichier manquant dans dist : ${rel}`);
    process.exit(1);
  }
}

fs.mkdirSync(fontsDir, { recursive: true });
for (const file of ['SourceSans3-Regular.ttf', 'SourceSans3-Bold.ttf', 'OFL-SourceSans3.txt']) {
  fs.copyFileSync(path.join(root, 'assets', 'fonts', file), path.join(fontsDir, file));
}

console.log('Site OK — pages vitrine et légales présentes, polices copiées.');
