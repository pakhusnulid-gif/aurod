import type { MushafLine } from './types';
import { PAGE_BY_NUMBER } from './pageIndex';

/**
 * Loader malas data baris mushaf per-Juz.
 *
 * Data tersimpan di ./mushaf/juz1.ts … juz30.ts (dibuat oleh
 * scripts/build-mushaf-lines.mjs). Modul Juz hanya dieksekusi/dimuat saat
 * halamannya benar-benar dibuka, jadi start aplikasi tidak ikut mem-parse
 * seluruh 604 halaman. Hasil muatan di-cache per Juz.
 */
type JuzMushafData = Record<number, MushafLine[]>;

const JUZ_LOADERS: Record<number, () => JuzMushafData> = {
  1: () => require('./mushaf/juz1').JUZ_1,
  2: () => require('./mushaf/juz2').JUZ_2,
  3: () => require('./mushaf/juz3').JUZ_3,
  4: () => require('./mushaf/juz4').JUZ_4,
  5: () => require('./mushaf/juz5').JUZ_5,
  6: () => require('./mushaf/juz6').JUZ_6,
  7: () => require('./mushaf/juz7').JUZ_7,
  8: () => require('./mushaf/juz8').JUZ_8,
  9: () => require('./mushaf/juz9').JUZ_9,
  10: () => require('./mushaf/juz10').JUZ_10,
  11: () => require('./mushaf/juz11').JUZ_11,
  12: () => require('./mushaf/juz12').JUZ_12,
  13: () => require('./mushaf/juz13').JUZ_13,
  14: () => require('./mushaf/juz14').JUZ_14,
  15: () => require('./mushaf/juz15').JUZ_15,
  16: () => require('./mushaf/juz16').JUZ_16,
  17: () => require('./mushaf/juz17').JUZ_17,
  18: () => require('./mushaf/juz18').JUZ_18,
  19: () => require('./mushaf/juz19').JUZ_19,
  20: () => require('./mushaf/juz20').JUZ_20,
  21: () => require('./mushaf/juz21').JUZ_21,
  22: () => require('./mushaf/juz22').JUZ_22,
  23: () => require('./mushaf/juz23').JUZ_23,
  24: () => require('./mushaf/juz24').JUZ_24,
  25: () => require('./mushaf/juz25').JUZ_25,
  26: () => require('./mushaf/juz26').JUZ_26,
  27: () => require('./mushaf/juz27').JUZ_27,
  28: () => require('./mushaf/juz28').JUZ_28,
  29: () => require('./mushaf/juz29').JUZ_29,
  30: () => require('./mushaf/juz30').JUZ_30,
};

const juzCache = new Map<number, JuzMushafData>();

export function getMushafJuzData(juz: number): JuzMushafData {
  const cached = juzCache.get(juz);
  if (cached) return cached;
  const loader = JUZ_LOADERS[juz];
  const data: JuzMushafData = loader ? loader() : {};
  juzCache.set(juz, data);
  return data;
}

/** Baris mushaf satu halaman, atau undefined bila belum ada datanya. */
export function getMushafLinesForPage(
  pageNumber: number
): MushafLine[] | undefined {
  const juz = PAGE_BY_NUMBER[pageNumber]?.juz?.[0];
  if (!juz) return undefined;
  return getMushafJuzData(juz)[pageNumber];
}
