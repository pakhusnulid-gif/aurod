/**
 * Denominator lebar baris per-Juz per font Arab, satuan em (persentil-90).
 * Dihitung dari shaped width HarfBuzz seluruh 604 halaman: batas atas
 * lebar yang dipakai 90% baris dalam juz itu (termasuk lebar medali nomor
 * ayat). Baris yang lebih padat dari itu ditangani cap fit-per-halaman di
 * MushafPageView. Rumus ukuran huruf seragam se-Juz:
 *   fontSize = min(lebarTersedia * 0.94 / denominator, fitTinggi, fitHalaman)
 */
export const MUSHAF_JUZ_DENOMINATORS: Record<number, Record<string, number>> = {
  1: { uthmanic: 16.62, lpmq: 18.5, scheherazade: 17.78, amiri: 16.05 },
  2: { uthmanic: 16.95, lpmq: 18.85, scheherazade: 18.38, amiri: 16.68 },
  3: { uthmanic: 16.17, lpmq: 18.0, scheherazade: 17.57, amiri: 15.84 },
  4: { uthmanic: 16.91, lpmq: 18.8, scheherazade: 17.95, amiri: 16.3 },
  5: { uthmanic: 16.73, lpmq: 19.01, scheherazade: 17.86, amiri: 16.44 },
  6: { uthmanic: 16.45, lpmq: 18.75, scheherazade: 17.94, amiri: 16.16 },
  7: { uthmanic: 17.1, lpmq: 19.12, scheherazade: 18.43, amiri: 16.67 },
  8: { uthmanic: 17.11, lpmq: 18.89, scheherazade: 18.0, amiri: 16.56 },
  9: { uthmanic: 16.37, lpmq: 18.34, scheherazade: 17.56, amiri: 16.13 },
  10: { uthmanic: 15.87, lpmq: 17.85, scheherazade: 17.25, amiri: 15.51 },
  11: { uthmanic: 16.82, lpmq: 18.87, scheherazade: 18.07, amiri: 16.47 },
  12: { uthmanic: 16.48, lpmq: 18.57, scheherazade: 18.01, amiri: 16.39 },
  13: { uthmanic: 16.69, lpmq: 18.71, scheherazade: 18.22, amiri: 16.54 },
  14: { uthmanic: 16.77, lpmq: 18.83, scheherazade: 18.05, amiri: 16.25 },
  15: { uthmanic: 17.19, lpmq: 19.26, scheherazade: 18.63, amiri: 17.04 },
  16: { uthmanic: 17.79, lpmq: 20.03, scheherazade: 19.41, amiri: 17.5 },
  17: { uthmanic: 16.18, lpmq: 18.11, scheherazade: 17.58, amiri: 15.87 },
  18: { uthmanic: 17.59, lpmq: 19.71, scheherazade: 18.84, amiri: 17.15 },
  19: { uthmanic: 17.98, lpmq: 20.07, scheherazade: 19.24, amiri: 17.65 },
  20: { uthmanic: 16.5, lpmq: 18.41, scheherazade: 17.54, amiri: 16.22 },
  21: { uthmanic: 16.59, lpmq: 18.82, scheherazade: 17.85, amiri: 16.43 },
  22: { uthmanic: 17.03, lpmq: 18.76, scheherazade: 18.21, amiri: 16.58 },
  23: { uthmanic: 18.58, lpmq: 20.87, scheherazade: 20.17, amiri: 18.27 },
  24: { uthmanic: 16.14, lpmq: 18.31, scheherazade: 17.62, amiri: 15.93 },
  25: { uthmanic: 17.56, lpmq: 19.73, scheherazade: 18.94, amiri: 17.27 },
  26: { uthmanic: 18.13, lpmq: 20.43, scheherazade: 19.61, amiri: 17.89 },
  27: { uthmanic: 18.84, lpmq: 20.79, scheherazade: 20.02, amiri: 18.48 },
  28: { uthmanic: 18.11, lpmq: 20.33, scheherazade: 19.25, amiri: 17.52 },
  29: { uthmanic: 20.16, lpmq: 22.52, scheherazade: 21.83, amiri: 19.84 },
  30: { uthmanic: 19.74, lpmq: 22.02, scheherazade: 21.3, amiri: 19.52 },
};
