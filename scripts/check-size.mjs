// Pilnuje, żeby początkowy JavaScript nie przekroczył 200 kB po gzip.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const dist = 'dist/venicevote-frontend/browser/';
const html = readFileSync(dist + 'index.html', 'utf8');
const files = new Set([...html.matchAll(/(?:src|href)="([^"]+\.js)"/g)].map((m) => m[1]));
let total = 0;
for (const file of files) total += gzipSync(readFileSync(dist + file)).length;
console.log(`Początkowy JS: ${(total / 1000).toFixed(1)} kB po gzip (${files.size} plików)`);
if (files.size === 0 || total > 200_000) process.exit(1);
