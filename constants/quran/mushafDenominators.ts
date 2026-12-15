/**
 * Denominator lebar baris terpadat per-Juz per font Arab, satuan em.
 * Dihitung dari shaped width HarfBuzz seluruh 604 halaman: lebar baris
 * terpadat di juz itu pada font-size 1px, termasuk lebar medali nomor ayat.
 * Dipakai MushafPageView untuk ukuran huruf yang seragam dalam satu juz:
 *   fontSize = min(availableWidth * 0.94 / denominator, fitTinggi)
 */
export const MUSHAF_JUZ_DENOMINATORS: Record<number, Record<string, number>> = {
  1: { uthmanic: 19.58, lpmq: 21.86, scheherazade: 21.74, amiri: 19.41 },
  2: { uthmanic: 18.88, lpmq: 21.91, scheherazade: 21.92, amiri: 19.46 },
  3: { uthmanic: 22.12, lpmq: 24.7, scheherazade: 24.29, amiri: 21.95 },
  4: { uthmanic: 20.24, lpmq: 22.84, scheherazade: 21.86, amiri: 19.66 },
  5: { uthmanic: 19.66, lpmq: 22.41, scheherazade: 22.3, amiri: 19.74 },
  6: { uthmanic: 20.36, lpmq: 22.34, scheherazade: 21.66, amiri: 19.91 },
  7: { uthmanic: 20.21, lpmq: 23.03, scheherazade: 22.23, amiri: 19.89 },
  8: { uthmanic: 20.87, lpmq: 23.94, scheherazade: 22.12, amiri: 19.67 },
  9: { uthmanic: 18.58, lpmq: 21.18, scheherazade: 19.79, amiri: 18.12 },
  10: { uthmanic: 19.84, lpmq: 22.95, scheherazade: 23.24, amiri: 20.27 },
  11: { uthmanic: 19.12, lpmq: 21.95, scheherazade: 20.43, amiri: 18.53 },
  12: { uthmanic: 19.51, lpmq: 22.32, scheherazade: 21.33, amiri: 19.8 },
  13: { uthmanic: 19.83, lpmq: 21.74, scheherazade: 21.13, amiri: 18.73 },
  14: { uthmanic: 19.89, lpmq: 22.15, scheherazade: 21.91, amiri: 20.05 },
  15: { uthmanic: 19.41, lpmq: 22.1, scheherazade: 21.87, amiri: 20.18 },
  16: { uthmanic: 23.82, lpmq: 25.25, scheherazade: 24.61, amiri: 23.11 },
  17: { uthmanic: 18.7, lpmq: 20.74, scheherazade: 20.67, amiri: 18.39 },
  18: { uthmanic: 19.76, lpmq: 22.24, scheherazade: 21.85, amiri: 19.59 },
  19: { uthmanic: 20.38, lpmq: 22.57, scheherazade: 21.89, amiri: 19.84 },
  20: { uthmanic: 18.67, lpmq: 20.62, scheherazade: 19.58, amiri: 17.73 },
  21: { uthmanic: 20.47, lpmq: 21.38, scheherazade: 21.49, amiri: 19.27 },
  22: { uthmanic: 18.82, lpmq: 21.52, scheherazade: 20.78, amiri: 19.64 },
  23: { uthmanic: 21.67, lpmq: 24.86, scheherazade: 23.18, amiri: 22.04 },
  24: { uthmanic: 21.31, lpmq: 22.59, scheherazade: 21.82, amiri: 20.05 },
  25: { uthmanic: 20.12, lpmq: 22.67, scheherazade: 22.6, amiri: 19.74 },
  26: { uthmanic: 21.85, lpmq: 25.28, scheherazade: 24.0, amiri: 21.86 },
  27: { uthmanic: 21.2, lpmq: 23.88, scheherazade: 22.57, amiri: 20.53 },
  28: { uthmanic: 24.53, lpmq: 27.72, scheherazade: 24.62, amiri: 22.22 },
  29: { uthmanic: 23.04, lpmq: 26.1, scheherazade: 24.93, amiri: 22.83 },
  30: { uthmanic: 23.9, lpmq: 25.26, scheherazade: 24.97, amiri: 23.22 },
};
