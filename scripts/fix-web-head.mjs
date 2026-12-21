// Perbaiki <title> hasil export web Expo Router.
//
// Expo Router menyisipkan <title data-rh="true"></title> KOSONG di awal
// <head> setiap halaman statis. Pratinjau tautan WhatsApp membaca title
// kosong itu lalu menampilkan potongan HTML mentah sebagai judul.
// Skrip ini menggantinya dengan title bersih sesudah `expo export`.
// Dijalankan otomatis oleh `npm run build:web`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
const TITLE = '<title>Aurod An-Nidhomiyyah</title>';

function* htmlFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(full);
    else if (entry.name.endsWith('.html')) yield full;
  }
}

let patched = 0;
for (const file of htmlFiles(distDir)) {
  const html = fs.readFileSync(file, 'utf8');
  let next = html.replace(/<title data-rh="true">\s*<\/title>/, TITLE);
  // Jaga-jaga: buang title statis duplikat bila suatu saat muncul lagi.
  const titles = next.match(/<title[^>]*>[^<]*<\/title>/g) ?? [];
  if (titles.length > 1) {
    let seen = false;
    next = next.replace(/<title[^>]*>[^<]*<\/title>/g, (match) => {
      if (seen) return '';
      seen = true;
      return match;
    });
  }
  if (next !== html) {
    fs.writeFileSync(file, next);
    patched += 1;
  }
}
console.log(`fix-web-head: ${patched} file HTML diperbaiki title-nya.`);
