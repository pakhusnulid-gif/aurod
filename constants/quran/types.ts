export interface QuranAyah {
  /** Nomor surah. */
  s: number;
  /** Nomor ayat di dalam surah. */
  a: number;
  /** Teks Arab. */
  ar: string;
  /** Transliterasi latin. */
  lt: string;
  /** Terjemahan bahasa Indonesia. */
  tr: string;
  /** Catatan kaki terjemahan. */
  fn: string | null;
  /** Nomor juz. */
  jz: number;
  /** Nomor halaman mushaf (1-604). */
  pg: number;
}

/** Satu kata pada baris mushaf cetak. */
export interface MushafWord {
  /** Nomor surah. */
  s: number;
  /** Nomor ayat. */
  a: number;
  /** Teks kata. */
  t: string;
  /** 1 bila kata terakhir dari ayatnya (tempat ornamen nomor ayat). */
  e: 0 | 1;
}

/** Satu baris mushaf; indeks 0 = baris ke-1. */
export type MushafLine = MushafWord[];

export interface QuranSurahMeta {
  id: number;
  arabic: string;
  latin: string;
  translation: string;
  numAyah: number;
  /** Halaman awal surah. */
  page: number;
  /** Juz awal surah. */
  juz: number;
  /** Makkiyah / Madaniyah. */
  location: string;
}

export interface QuranPageMeta {
  page: number;
  /** Satu halaman bisa berada di dua juz pada halaman batas juz. */
  juz: number[];
  surahs: number[];
  surahStart: number;
  ayahStart: number;
  surahEnd: number;
  ayahEnd: number;
  /** Kata pertama pada halaman berikutnya (kata alihan / catch-word). */
  catchWord: string | null;
}

export interface QuranJuzMeta {
  juz: number;
  startPage: number;
  endPage: number;
  startSurah: number;
  startAyah: number;
  endSurah: number;
  endAyah: number;
}
