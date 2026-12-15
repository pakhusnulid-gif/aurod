import type { QuranAyah } from './types';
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

  const promise = fetch(`/quran-data/${surahId}.json`)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status} untuk surah ${surahId}`);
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
