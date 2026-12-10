import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mobileDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(mobileDir, '..');
const wwwDir = path.join(mobileDir, 'www');

fs.mkdirSync(wwwDir, { recursive: true });

const logoSrc = path.join(repoRoot, 'frontend', 'public', 'assets', 'tov-monogram-white.png');
const logoDest = path.join(wwwDir, 'tov-monogram-white.png');
if (fs.existsSync(logoSrc)) {
  fs.copyFileSync(logoSrc, logoDest);
}

console.log('[mobile:prepare] Local offline shell & brand assets prepared in mobile/www.');
