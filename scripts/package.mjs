// npm run package: clean build + website-upload.zip (upload this one file to Hostinger and extract it in public_html).
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const zip = `${root}website-upload.zip`;
if (existsSync(zip)) rmSync(zip);
execFileSync('zip', ['-r', '-q', '-X', zip, '.', '-x', '.DS_Store', '-x', '*/.DS_Store'], { cwd: `${root}dist`, stdio: 'inherit' });
console.log(`website-upload.zip ready (${(statSync(zip).size / 1048576).toFixed(1)} MB)`);
