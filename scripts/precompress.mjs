// Kompresuje pliki strony raz, przy budowaniu. Gdy Caddy robi to dla każdej osoby od nowa, przy dużym ruchu brakuje mu
// pamięci. Obejmuje też małe pliki, żeby w katalogu na serwerze nie została stara wersja .br albo .gz.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const dist = 'dist/venicevote-frontend/browser/';
const files = readdirSync(dist, { recursive: true }).filter((f) => /\.(js|css|html|svg)$/.test(f));
for (const file of files) {
  const raw = readFileSync(dist + file);
  writeFileSync(`${dist}${file}.br`, brotliCompressSync(raw));
  writeFileSync(`${dist}${file}.gz`, gzipSync(raw, { level: 9 }));
}
console.log(`Skompresowano ${files.length} plików`);
if (files.length === 0) process.exit(1);
