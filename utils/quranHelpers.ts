import { SURAH_BY_ID, type QuranPageMeta } from '@/constants/quran';

export function getSurahName(surahId: number): string {
  return SURAH_BY_ID[surahId]?.latin || `Surah ${surahId}`;
}

export function getSurahArabicName(surahId: number): string {
  return SURAH_BY_ID[surahId]?.arabic || '';
}

/** "Al-Baqarah 6–16" atau "Al-Baqarah 1 – An-Nas 6" untuk halaman lintas surah. */
export function getPageSurahLabel(page: QuranPageMeta): string {
  if (page.surahStart === page.surahEnd) {
    return `${getSurahName(page.surahStart)} ${page.ayahStart}\u2013${page.ayahEnd}`;
  }
  return `${getSurahName(page.surahStart)} ${page.ayahStart} \u2013 ${getSurahName(
    page.surahEnd
  )} ${page.ayahEnd}`;
}

/** "Juz 13" atau "Juz 13–14" pada halaman batas juz. */
export function getPageJuzLabel(page: QuranPageMeta): string {
  if (page.juz.length <= 1) return `Juz ${page.juz[0] ?? 1}`;
  return `Juz ${page.juz[0]}\u2013${page.juz[page.juz.length - 1]}`;
}

export function getJuzSurahLabel(
  startSurah: number,
  startAyah: number,
  endSurah: number,
  endAyah: number
): string {
  if (startSurah === endSurah) {
    return `${getSurahName(startSurah)} ${startAyah}\u2013${endAyah}`;
  }
  return `${getSurahName(startSurah)} ${startAyah} \u2013 ${getSurahName(endSurah)} ${endAyah}`;
}
