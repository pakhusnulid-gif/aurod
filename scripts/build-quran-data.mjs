/**
 * Build compact, app-ready Qur'an data from the downloaded Kemenag JSON.
 *
 * Source : quran-json-kemenag/surah/{1..114}.json
 * Output : assets/data/quran/{1..114}.json (sumber untuk script lain)
 *          public/quran-data/{1..114}.json (disajikan & di-cache PWA)
 *          constants/quran/surahList.ts
 *          constants/quran/pageIndex.ts
 *          constants/quran/juzIndex.ts
 *          constants/quran/index.ts
 *
 * Run: node scripts/build-quran-data.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const srcDir = path.join(root, 'quran-json-kemenag', 'surah');
const dataDir = path.join(root, 'assets', 'data', 'quran');
const publicDataDir = path.join(root, 'public', 'quran-data');
const constantsDir = path.join(root, 'constants', 'quran');

fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(publicDataDir, { recursive: true });
fs.mkdirSync(constantsDir, { recursive: true });

const SURAH_IDS = Array.from({ length: 114 }, (_, index) => index + 1);

const surahMeta = [];
const pageMap = new Map();
const juzMap = new Map();

function trimText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function firstWord(words, arabic) {
  if (Array.isArray(words) && words.length > 0) return words[0];
  const text = trimText(arabic);
  return text ? text.split(/\s+/)[0] : null;
}

for (const surahId of SURAH_IDS) {
  const sourcePath = path.join(srcDir, `${surahId}.json`);
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Missing source file: ${sourcePath}`);
  }

  const raw = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error(`Unexpected data in ${sourcePath}`);
  }

  const surahInfo = raw[0].surah;
  surahMeta.push({
    id: surahId,
    arabic: trimText(surahInfo.arabic),
    latin: trimText(surahInfo.transliteration || surahInfo.latin),
    translation: trimText(surahInfo.translation),
    numAyah: Number(surahInfo.num_ayah) || raw.length,
    page: raw[0].page,
    juz: raw[0].juz,
    location: trimText(surahInfo.location),
  });

  const compact = raw.map((ayah) => ({
    s: surahId,
    a: ayah.ayah,
    ar: ayah.arabic,
    lt: trimText(ayah.latin),
    tr: trimText(ayah.translation),
    fn: ayah.footnotes ? String(ayah.footnotes) : null,
    jz: ayah.juz,
    pg: ayah.page,
  }));

  const compactJson = JSON.stringify(compact);
  fs.writeFileSync(path.join(dataDir, `${surahId}.json`), compactJson, 'utf8');
  fs.writeFileSync(path.join(publicDataDir, `${surahId}.json`), compactJson, 'utf8');

  for (const ayah of raw) {
    if (!pageMap.has(ayah.page)) {
      pageMap.set(ayah.page, {
        page: ayah.page,
        ayahs: [],
        juz: new Set(),
        surahs: new Set(),
      });
    }
    const page = pageMap.get(ayah.page);
    page.ayahs.push({
      surah: surahId,
      ayah: ayah.ayah,
      juz: ayah.juz,
      words: ayah.arabic_words,
      arabic: ayah.arabic,
    });
    page.juz.add(ayah.juz);
    page.surahs.add(surahId);

    if (!juzMap.has(ayah.juz)) {
      juzMap.set(ayah.juz, {
        juz: ayah.juz,
        pages: new Set(),
        surahs: new Set(),
        first: null,
        last: null,
      });
    }
    const juz = juzMap.get(ayah.juz);
    juz.pages.add(ayah.page);
    juz.surahs.add(surahId);
    if (!juz.first) juz.first = { surah: surahId, ayah: ayah.ayah };
    juz.last = { surah: surahId, ayah: ayah.ayah };
  }
}

const pageIndex = [];
for (let pageNumber = 1; pageNumber <= 604; pageNumber += 1) {
  const page = pageMap.get(pageNumber);
  if (!page) continue;

  const first = page.ayahs[0];
  const last = page.ayahs[page.ayahs.length - 1];
  const nextPage = pageMap.get(pageNumber + 1);
  const nextFirst = nextPage?.ayahs[0];

  pageIndex.push({
    page: pageNumber,
    juz: Array.from(page.juz).sort((a, b) => a - b),
    surahs: Array.from(page.surahs).sort((a, b) => a - b),
    surahStart: first.surah,
    ayahStart: first.ayah,
    surahEnd: last.surah,
    ayahEnd: last.ayah,
    catchWord: nextFirst ? firstWord(nextFirst.words, nextFirst.arabic) : null,
  });
}

const juzIndex = [];
for (let juzNumber = 1; juzNumber <= 30; juzNumber += 1) {
  const juz = juzMap.get(juzNumber);
  if (!juz || !juz.first || !juz.last) continue;
  const pages = Array.from(juz.pages).sort((a, b) => a - b);
  juzIndex.push({
    juz: juzNumber,
    startPage: pages[0],
    endPage: pages[pages.length - 1],
    startSurah: juz.first.surah,
    startAyah: juz.first.ayah,
    endSurah: juz.last.surah,
    endAyah: juz.last.ayah,
  });
}

const surahListSource = `import type { QuranSurahMeta } from './types';

export const SURAH_LIST: QuranSurahMeta[] = ${JSON.stringify(surahMeta, null, 2)};

export const SURAH_BY_ID: Record<number, QuranSurahMeta> = SURAH_LIST.reduce(
  (accumulator, surah) => {
    accumulator[surah.id] = surah;
    return accumulator;
  },
  {} as Record<number, QuranSurahMeta>
);
`;

const pageIndexSource = `import type { QuranPageMeta } from './types';

export const PAGE_INDEX: QuranPageMeta[] = ${JSON.stringify(pageIndex, null, 2)};

export const PAGE_BY_NUMBER: Record<number, QuranPageMeta> = PAGE_INDEX.reduce(
  (accumulator, page) => {
    accumulator[page.page] = page;
    return accumulator;
  },
  {} as Record<number, QuranPageMeta>
);
`;

const juzIndexSource = `import type { QuranJuzMeta } from './types';

export const JUZ_INDEX: QuranJuzMeta[] = ${JSON.stringify(juzIndex, null, 2)};

export const JUZ_BY_NUMBER: Record<number, QuranJuzMeta> = JUZ_INDEX.reduce(
  (accumulator, juz) => {
    accumulator[juz.juz] = juz;
    return accumulator;
  },
  {} as Record<number, QuranJuzMeta>
);
`;

const indexSource = `import type { QuranAyah } from './types';
import { PAGE_BY_NUMBER } from './pageIndex';

export * from './types';
export { SURAH_LIST, SURAH_BY_ID } from './surahList';
export { PAGE_INDEX, PAGE_BY_NUMBER } from './pageIndex';
export { JUZ_INDEX, JUZ_BY_NUMBER } from './juzIndex';
export { getMushafLinesForPage, getMushafJuzData } from './mushafLines';

// Data per surah diambil lewat fetch dari public/quran-data/, bukan require
// statis — require membundel seluruh Al-Qur'an (3,7 MB JSON) ke chunk awal.
// Service worker PWA meng-cache GET ini, jadi tetap bisa dibuka offline
// setelah surah pertama kali dibuka.
// shortcut: hanya jalur web yang didukung; build native perlu URL server/asset.
const surahCache = new Map<number, QuranAyah[]>();
const surahInflight = new Map<number, Promise<QuranAyah[]>>();

export function getSurahAyahs(surahId: number): Promise<QuranAyah[]> {
  const cached = surahCache.get(surahId);
  if (cached) return Promise.resolve(cached);
  const inflight = surahInflight.get(surahId);
  if (inflight) return inflight;

  const promise = fetch('/quran-data/' + surahId + '.json')
    .then((response) => {
      if (!response.ok) throw new Error('HTTP ' + response.status + ' untuk surah ' + surahId);
      return response.json() as Promise<QuranAyah[]>;
    })
    .then((data) => {
      surahCache.set(surahId, data);
      return data;
    })
    .finally(() => {
      surahInflight.delete(surahId);
    });

  surahInflight.set(surahId, promise);
  return promise;
}

export async function getAyahsForPage(pageNumber: number): Promise<QuranAyah[]> {
  const page = PAGE_BY_NUMBER[pageNumber];
  if (!page) return [];

  const lists = await Promise.all(page.surahs.map((surahId) => getSurahAyahs(surahId)));
  return lists.flat().filter((ayah) => ayah.pg === pageNumber);
}
`;

fs.writeFileSync(path.join(constantsDir, 'surahList.ts'), surahListSource, 'utf8');
fs.writeFileSync(path.join(constantsDir, 'pageIndex.ts'), pageIndexSource, 'utf8');
fs.writeFileSync(path.join(constantsDir, 'juzIndex.ts'), juzIndexSource, 'utf8');
fs.writeFileSync(path.join(constantsDir, 'index.ts'), indexSource, 'utf8');

const dataSize = SURAH_IDS.reduce((total, surahId) => {
  return total + fs.statSync(path.join(dataDir, `${surahId}.json`)).size;
}, 0);

console.log(`Qur'an data built.`);
console.log(`  Surah : ${surahMeta.length}`);
console.log(`  Pages : ${pageIndex.length}`);
console.log(`  Juz   : ${juzIndex.length}`);
console.log(`  Size  : ${(dataSize / 1024 / 1024).toFixed(2)} MB`);
