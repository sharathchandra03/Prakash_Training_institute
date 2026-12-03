// Runs after `vite build`: makes sure no local secrets or test files end up in the upload folder.
import { copyFileSync, existsSync, rmSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const remove = ['api/config.php', 'api/storage', 'images/students', 'images/certificate', 'images/materials'];
for (const p of remove) {
  const full = join(dist, p);
  if (existsSync(full)) { rmSync(full, { recursive: true, force: true }); console.log('removed', p); }
}

// The server reads the same page titles/descriptions as the React app.
copyFileSync(fileURLToPath(new URL('../src/data/seo.json', import.meta.url)), join(dist, 'api/seo.json'));

// Fail the build if anything that looks like a secret slipped in.
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const bad = walk(dist).filter((f) => /(^|\/)(config\.php|\.env|installed\.lock|mail\.log|error\.log)$/.test(f));
if (bad.length) { console.error('Refusing to ship:', bad); process.exit(1); }
console.log('dist is clean:', walk(dist).length, 'files');
