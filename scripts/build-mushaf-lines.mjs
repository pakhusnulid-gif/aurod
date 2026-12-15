/**
 * Build peta baris mushaf (15 baris per halaman) untuk pratinjau mode mushaf.
 *
 * Sumber pemenggalan baris: API Quran.com (`line_number` per kata, 1-15).
 * Sumber teks tetap: data Kemenag lokal di `assets/data/quran/*.json`.
 *
 * Jalankan: node scripts/build-mushaf-lines.mjs
 * (Opsional) ubah daftar halaman lewat argumen: node scripts/build-mushaf-lines.mjs 1 2 3
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'assets/data/quran');
const OUT_DIR = path.join(ROOT, 'constants/quran/mushaf');

const DEFAULT_PAGES = Array.from({ length: 604 }, (_, i) => i + 1); // seluruh mushaf
const pages = process.argv.slice(2).map(Number).filter(Number.isFinite);
const targetPages = pages.length > 0 ? pages : DEFAULT_PAGES;

const surahCache = new Map();

function getKemenagAyah(surahId, ayahNumber) {
  if (!surahCache.has(surahId)) {
    const file = path.join(DATA_DIR, `${surahId}.json`);
    surahCache.set(surahId, JSON.parse(fs.readFileSync(file, 'utf8')));
  }
  return surahCache.get(surahId).find((item) => item.a === ayahNumber) || null;
}

/** Normalisasi kata Arab untuk pencocokan antar sumber. */
function normalizeWord(word) {
  return word
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200E\u200F]/g, '')
    .replace(/[\u061B-\u061F\u060C\u066B-\u066D\u06D4()[\]{}<>«»،؛؟.:!-]/g, '')
    .replace(/[ٱأإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, '')
    .trim();
}

/** Pecah jadi token; tanda waqf berdiri sendiri ditempel ke kata sebelumnya. */
function tokenize(text) {
  const raw = text.split(/\s+/).filter(Boolean);
  const tokens = [];
  for (const word of raw) {
    const norm = normalizeWord(word);
    if (!norm) {
      if (tokens.length > 0) tokens[tokens.length - 1].text += ` ${word}`;
      continue;
    }
    tokens.push({ text: word, norm });
  }
  return tokens;
}

const TATWEEL = '\u0640';
// Harakat & tanda Quran saja (bukan huruf, bukan tatweel).
const DIACRITIC_RE = /^[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]$/;

function toClusters(text) {
  const clusters = [];
  for (const ch of Array.from(text)) {
    if (DIACRITIC_RE.test(ch) && clusters.length > 0) {
      clusters[clusters.length - 1] += ch;
    } else {
      clusters.push(ch);
    }
  }
  return clusters;
}

function isArabicLetter(ch) {
  const cp = ch.codePointAt(0) ?? 0;
  return (cp >= 0x0621 && cp <= 0x064a) || (cp >= 0x066e && cp <= 0x06d3);
}

/**
 * Pindahkan posisi tatweel dari kata uthmani Quran.com (sudah termasuk
 * kashida posisi cetak mushaf Madinah) ke token teks Kemenag yang sejajar.
 * Pemetaan huruf-per-huruf; bila jumlah/pasangan huruf tidak cocok, token
 * asli dipakai apa adanya (aman, tidak menyesatkan).
 */
function transferTatweel(uthmaniRaw, tokenTexts) {
  if (!uthmaniRaw || !uthmaniRaw.includes(TATWEEL)) return tokenTexts;

  const uLetters = [];
  for (const cluster of toClusters(uthmaniRaw)) {
    const first = Array.from(cluster)[0] ?? '';
    if (first === TATWEEL) {
      if (uLetters.length > 0) {
        uLetters[uLetters.length - 1].run += Array.from(cluster).length;
      }
      continue;
    }
    if (isArabicLetter(first)) uLetters.push({ base: first, run: 0 });
  }

  const kClusters = tokenTexts.map(toClusters);
  const kLetters = [];
  kClusters.forEach((clusters, ti) => {
    clusters.forEach((cluster, ci) => {
      const base = Array.from(cluster)[0] ?? '';
      if (isArabicLetter(base)) kLetters.push({ token: ti, cluster: ci, base });
    });
  });

  if (uLetters.length !== kLetters.length || uLetters.length === 0) {
    return tokenTexts;
  }
  for (let i = 0; i < uLetters.length; i += 1) {
    if (normalizeWord(uLetters[i].base) !== normalizeWord(kLetters[i].base)) {
      return tokenTexts;
    }
  }

  const counts = new Map();
  uLetters.forEach((letter, i) => {
    if (letter.run > 0) {
      const k = kLetters[i];
      counts.set(`${k.token}:${k.cluster}`, letter.run);
    }
  });
  if (counts.size === 0) return tokenTexts;

  return kClusters.map((clusters, ti) =>
    clusters
      .map((cluster, ci) => cluster + TATWEEL.repeat(counts.get(`${ti}:${ci}`) ?? 0))
      .join('')
  );
}

async function fetchPage(pageNumber) {
  const url =
    `https://api.quran.com/api/v4/verses/by_page/${pageNumber}` +
    '?words=true&word_fields=line_number,text_uthmani&per_page=50';
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} untuk halaman ${pageNumber}`);
  const json = await res.json();
  return json.verses || [];
}

/** Susun baris: array 15 baris, tiap baris berisi kata {s,a,t,e}. */
function buildLines(verses) {
  const lines = Array.from({ length: 15 }, () => []);
  const stats = { exact: 0, aligned: 0, unmatched: 0, failed: [] };

  for (const verse of verses) {
    const [surahRaw, ayahRaw] = verse.verse_key.split(':');
    const surahId = Number(surahRaw);
    const ayahNumber = Number(ayahRaw);
    const ayah = getKemenagAyah(surahId, ayahNumber);
    if (!ayah) continue;

    const qWords = (verse.words || [])
      .filter((w) => w.char_type_name === 'word')
      .map((w) => ({
        norm: normalizeWord(w.text_uthmani || ''),
        raw: w.text_uthmani || '',
        line: Math.min(15, Math.max(1, w.line_number || 1)),
      }))
      .filter((w) => w.norm.length > 0);

    const kTokens = tokenize(ayah.ar);
    if (qWords.length === 0 || kTokens.length === 0) continue;

    let cursor = 0;
    let assigned = 0;
    let lastLine = qWords[0].line;

    for (const qWord of qWords) {
      let found = -1;
      for (let i = cursor; i < kTokens.length; i += 1) {
        if (kTokens[i].norm === qWord.norm) {
          found = i;
          break;
        }
      }
      if (found < 0) {
        stats.unmatched += 1;
        continue;
      }
      const segmentTexts = [];
      for (let i = cursor; i <= found; i += 1) segmentTexts.push(kTokens[i].text);
      const transferred = transferTatweel(qWord.raw, segmentTexts);
      for (let i = cursor; i <= found; i += 1) {
        lines[qWord.line - 1].push({
          s: surahId,
          a: ayahNumber,
          t: transferred[i - cursor],
          e: 0,
        });
        assigned += 1;
      }
      lastLine = qWord.line;
      cursor = found + 1;
    }

    // Sisa kata yang tidak ketemu padanannya: ikut baris terakhir yang dipakai.
    for (let i = cursor; i < kTokens.length; i += 1) {
      lines[lastLine - 1].push({ s: surahId, a: ayahNumber, t: kTokens[i].text, e: 0 });
      assigned += 1;
    }

    const lastLineWords = lines[lastLine - 1];
    for (let i = lastLineWords.length - 1; i >= 0; i -= 1) {
      if (lastLineWords[i].s === surahId && lastLineWords[i].a === ayahNumber) {
        lastLineWords[i].e = 1;
        break;
      }
    }

    if (assigned === kTokens.length && kTokens.length === qWords.length) stats.exact += 1;
    else if (assigned === kTokens.length) stats.aligned += 1;
    else stats.failed.push(`${surahId}:${ayahNumber}`);
  }

  return { lines, stats };
}

function main() {
  (async () => {
    const result = [];

    for (const pageNumber of targetPages) {
      const verses = await fetchPage(pageNumber);
      const { lines, stats } = buildLines(verses);
      result.push({ page: pageNumber, lines });
      const used = lines.filter((line) => line.length > 0).length;
      console.log(
        `Halaman ${String(pageNumber).padStart(3)}: ${used} baris, ` +
          `${stats.exact} ayat persis, ${stats.aligned} selaras, ` +
          `kata tak cocok ${stats.unmatched}` +
          (stats.failed.length ? `, gagal: ${stats.failed.join(', ')}` : '')
      );
    }

    // Tulis per file Juz di constants/quran/mushaf/juz{N}.ts, digabung dengan
    // isi file juz yang sudah ada: menjalankan script dengan daftar halaman
    // tertentu tidak boleh menghapus halaman lain. Pemetaan halaman->juz
    // diambil dari pageIndex.
    const pageToJuz = new Map();
    const pageIndexSrc = fs.readFileSync(
      path.join(ROOT, 'constants/quran/pageIndex.ts'),
      'utf8'
    );
    for (const m of pageIndexSrc.matchAll(
      /"page":\s*(\d+),\s*"juz":\s*\[\s*(\d+)/g
    )) {
      pageToJuz.set(Number(m[1]), Number(m[2]));
    }

    fs.mkdirSync(OUT_DIR, { recursive: true });
    const affectedJuz = new Set(result.map(({ page }) => pageToJuz.get(page)));
    for (const juz of affectedJuz) {
      if (!juz) throw new Error('juz tidak ditemukan untuk salah satu halaman');
      const filePath = path.join(OUT_DIR, `juz${juz}.ts`);
      const merged = new Map();
      if (fs.existsSync(filePath)) {
        for (const line of fs.readFileSync(filePath, 'utf8').split('\n')) {
          const match = line.match(/^\s*(\d+): (.*),?$/);
          if (match) merged.set(Number(match[1]), match[2].replace(/,$/, ''));
        }
      }
      for (const { page, lines } of result) {
        if (pageToJuz.get(page) === juz) {
          merged.set(page, JSON.stringify(lines));
        }
      }
      const serialized = [...merged.entries()]
        .sort(([a], [b]) => a - b)
        .map(([page, linesJson]) => `  ${page}: ${linesJson},`)
        .join('\n');
      const file = `import type { MushafLine } from '../types';

/**
 * Baris mushaf 15 baris untuk Juz ${juz}.
 * Dihasilkan oleh scripts/build-mushaf-lines.mjs — jangan diedit manual.
 * Pemenggalan baris & posisi kashida: Quran.com (uthmani). Teks: Kemenag RI.
 */
export const JUZ_${juz}: Record<number, MushafLine[]> = {
${serialized}
};
`;
      fs.writeFileSync(filePath, file);
      console.log(`Ditulis: ${path.relative(ROOT, filePath)}`);
    }
  })().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

main();
