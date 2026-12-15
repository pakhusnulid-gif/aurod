import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import type { MushafLine, MushafWord } from '@/constants/quran';
import { getSurahArabicName } from '@/utils/quranHelpers';
import { AyahMarker } from '@/components/AyahMarker';
import { MUSHAF_JUZ_DENOMINATORS } from '@/constants/quran/mushafDenominators';

const BISMILLAH = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';
const DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

const TATWEEL = '\u0640';
// Harakat & tanda Quran saja — SENGAJA tidak mencakup huruf Arab
// (\u0621-\u064A) dan tidak mencakup tatweel (\u0640 berdiri sendiri).
const DIACRITIC_RE = /^[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]$/;

function isArabicLetter(ch: string): boolean {
  const cp = ch.codePointAt(0) ?? 0;
  return (cp >= 0x0621 && cp <= 0x064a) || (cp >= 0x066e && cp <= 0x06d3);
}

/** Pecah kata menjadi klaster huruf dasar + harakat ikutannya. */
function toClusters(text: string): string[] {
  const clusters: string[] = [];
  for (const ch of Array.from(text)) {
    if (DIACRITIC_RE.test(ch) && clusters.length > 0) {
      clusters[clusters.length - 1] += ch;
    } else {
      clusters.push(ch);
    }
  }
  return clusters;
}

interface KashidaPoint {
  wordIndex: number;
  clusterIndex: number;
  isKaf: boolean;
}

/**
 * Titik kashida dari data: posisi tatweel yang SUDAH tertanam dalam teks
 * kata (dipindahkan dari teks uthmani Quran.com saat build data — posisi
 * persis seperti mushaf cetak). Renderer tidak menebak titik baru; ia hanya
 * memperpanjang (mengulang) tatweel yang sudah ada di titik-titik ini.
 */
function kashidaPointsInWord(text: string, wordIndex: number): KashidaPoint[] {
  const clusters = toClusters(text);
  const points: KashidaPoint[] = [];
  clusters.forEach((cluster, i) => {
    if (i === 0 || !cluster.startsWith(TATWEEL)) return;
    const prevBase = Array.from(clusters[i - 1])[0] ?? '';
    if (!isArabicLetter(prevBase)) return;
    points.push({ wordIndex, clusterIndex: i - 1, isKaf: prevBase === 'ك' });
  });
  return points;
}

/** Sisipkan tatweel sesuai jumlah per titik ke teks kata. */
function applyKashida(text: string, counts: Map<number, number>): string {
  if (counts.size === 0) return text;
  const clusters = toClusters(text);
  return clusters
    .map((cluster, i) => cluster + TATWEEL.repeat(counts.get(i) ?? 0))
    .join('');
}

/** Estimasi lebar relatif satu baris mushaf dalam satuan huruf dasar. */
function estimateLineUnits(words: MushafWord[]): number {
  let units = Math.max(0, words.length - 1) * 0.55;
  for (const w of words) {
    const base = w.t.replace(DIACRITICS_RE, '');
    units += base.length;
    // Medali nomor ayat (AyahMarker) satu ornamen utuh, lebih lebar dari glyph lama.
    if (w.e === 1) units += 3.2;
  }
  return units;
}

interface MushafPageViewProps {
  /** Nomor halaman (untuk perlakuan khusus halaman 1 & 2 yang rata tengah). */
  pageNumber?: number;
  /** Nomor juz halaman ini — ukuran huruf seragam per-juz dari denominator. */
  juz?: number;
  /** Baris-baris halaman (indeks 0 = baris pertama). */
  lines: MushafLine[];
  /** Nomor ayat yang ditandai pembaca. */
  isBookmarked: (surah: number, ayah: number) => boolean;
  /** Tekan lama kata → buka aksi ayat. Ketuk biasa khusus toggle layar bersih. */
  onSelectAyah: (surah: number, ayah: number) => void;
  fontSize: number;
  lineHeight: number;
  /** Tinggi area baca yang tersedia (layar − Navbar − toolbar − padding).
   *  Bila diberikan, ukuran huruf diperkecil agar satu halaman muat satu layar. */
  availableHeight?: number;
  fontFamily: string;
  fontFamilyBold: string;
  textColor: string;
  primaryColor: string;
  accentColor: string;
  highlightColor: string;
  bandBg: string;
}

/**
 * Lembar mushaf dengan pemenggalan baris tetap mengikuti mushaf cetak.
 * Tiap baris dirender sebagai satu baris horizontal RTL rata penuh kanan-kiri,
 * dengan ukuran huruf menyesuaikan lebar layar agar tidak pernah terlipat menjadi 2 baris.
 */
export function MushafPageView({
  pageNumber,
  juz,
  lines,
  isBookmarked,
  onSelectAyah,
  fontSize,
  lineHeight,
  availableHeight,
  fontFamily,
  fontFamilyBold,
  textColor,
  primaryColor,
  accentColor,
  highlightColor,
  bandBg,
}: MushafPageViewProps) {
  const { width: windowWidth } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState<number>(0);

  const availableWidth = measuredWidth > 0 ? measuredWidth : Math.max(260, windowWidth - 32);

  const maxUnits = useMemo(() => {
    let max = 0;
    for (const line of lines) {
      if (!line.length) continue;
      const u = estimateLineUnits(line);
      if (u > max) max = u;
    }
    return max;
  }, [lines]);

  // Hitung baris riil di layar: isi + band surah + bismillah (masing‑masing 1 baris).
  const rowStats = useMemo(() => {
    let rows = 0;
    let bands = 0;
    let bismillahs = 0;
    for (const line of lines) {
      if (!line.length) continue;
      rows += 1;
      const first = line[0];
      if (first.a === 1) {
        bands += 1;
        if (first.s !== 1 && first.s !== 9) bismillahs += 1;
      }
    }
    return { rows, bands, bismillahs };
  }, [lines]);

  // caller's line-height ratio (relative to requested fontSize) scaled to effective size
  const lineHeightRatio = fontSize > 0 ? lineHeight / fontSize : 1.78;

  // Ukuran huruf awal dari estimasi (faktor 0,45 sengaja pesimistis agar
  // render pertama tidak pernah overflow), lalu dikoreksi oleh pengukuran
  // lebar kata asli di bawah — seperti NU Online yang selalu pas layar.
  const { baseFontSize, heightFitFont } = useMemo(() => {
    if (maxUnits <= 0) return { baseFontSize: fontSize, heightFitFont: null as number | null };
    const widthFit = Math.floor(availableWidth / (maxUnits * 0.45));
    const autoFit = Boolean(availableHeight && availableHeight > 0);
    let fit = autoFit ? widthFit : Math.min(fontSize, widthFit);
    let heightFit: number | null = null;
    if (autoFit && rowStats.rows > 0) {
      // Band surah ≈ 1,1× ukuran huruf + margin tetap 18dp; bismillah margin 4dp.
      const fixed = rowStats.bands * 18 + rowStats.bismillahs * 4 + 6;
      const units = rowStats.rows * lineHeightRatio + rowStats.bands * 1.1;
      heightFit = Math.floor((availableHeight! - fixed) / units);
      fit = Math.min(fit, heightFit);
    }
    return { baseFontSize: Math.max(12, fit), heightFitFont: heightFit };
  }, [availableWidth, availableHeight, fontSize, maxUnits, rowStats, lineHeightRatio]);

  const isCenteredPage = pageNumber === 1 || pageNumber === 2;
  const lastNonEmptyLineIndex = useMemo(() => {
    let last = -1;
    lines.forEach((line, i) => {
      if (line.length) last = i;
    });
    return last;
  }, [lines]);
  const totalWordCount = useMemo(
    () => lines.reduce((sum, line) => sum + line.length, 0),
    [lines]
  );

  // --- Koreksi pas-lebar dari pengukuran nyata ---
  // Semua kata diukur sekali pada baseFontSize; baris terpadat menentukan
  // faktor skala agar tepat selebar layar. Hasilnya disimpan, pengukuran
  // berikutnya (setelah font berubah) diabaikan supaya tidak berputar.
  const [fitInfo, setFitInfo] = useState<{
    baseFont: number;
    lineSums: number[];
  } | null>(null);
  const wordWidthsRef = useRef<Map<string, number>>(new Map());
  const fitAppliedRef = useRef(false);

  useEffect(() => {
    wordWidthsRef.current.clear();
    fitAppliedRef.current = false;
    setFitInfo(null);
  }, [lines, availableWidth]);

  // Ukuran huruf SERAGAM per-Juz dari denominator shaped-width (tabel di
  // constants/quran/mushafDenominators.ts): semua halaman dalam satu juz
  // memakai font size yang sama pada lebar layar yang sama — tidak lagi
  // berubah-ubah tiap halaman seperti fit per-halaman sebelumnya.
  // Pengukuran kata di bawah kini hanya dipakai untuk sisa ruang kashida.
  const juzDenominator = useMemo(() => {
    if (!juz) return undefined;
    const byFont = MUSHAF_JUZ_DENOMINATORS[juz];
    if (!byFont) return undefined;
    if (fontFamily.includes('UthmanicHafs')) return byFont.uthmanic;
    if (fontFamily.includes('LPMQ')) return byFont.lpmq;
    if (fontFamily.includes('Scheherazade')) return byFont.scheherazade;
    if (fontFamily.includes('Amiri')) return byFont.amiri;
    return undefined;
  }, [juz, fontFamily]);

  const effectiveFontSize = useMemo(() => {
    if (juzDenominator) {
      let fit = Math.floor((availableWidth * 0.94) / juzDenominator);
      if (heightFitFont != null) fit = Math.min(fit, heightFitFont);
      else if (!availableHeight) fit = Math.min(fit, fontSize);
      // Denominator adalah persentil-90 per-Juz: halaman yang baris
      // terpadatnya melebihi itu dikecilkan khusus halaman itu (dari
      // pengukuran nyata) agar tidak overflow — halaman lain tetap seragam.
      if (fitInfo?.lineSums?.length) {
        const densest = Math.max(...fitInfo.lineSums);
        const pageFit = Math.floor(
          fitInfo.baseFont * (availableWidth / Math.max(1, densest))
        );
        fit = Math.min(fit, pageFit);
      }
      return Math.max(12, fit);
    }
    if (!fitInfo) return baseFontSize;
    const scale = fitInfo.lineSums.length
      ? availableWidth / Math.max(1, Math.max(...fitInfo.lineSums))
      : 1;
    const scaled = Math.round(fitInfo.baseFont * scale);
    const capped =
      heightFitFont != null ? Math.min(scaled, heightFitFont) : scaled;
    return Math.max(12, capped);
  }, [
    juzDenominator,
    fitInfo,
    baseFontSize,
    availableWidth,
    heightFitFont,
    availableHeight,
    fontSize,
  ]);

  const effectiveLineHeight = Math.round(effectiveFontSize * lineHeightRatio);
  // Satu medali rosette untuk nomor ayat — lebih besar dari glyph ﴿ ﴾ lama.
  const markerSize = Math.round(effectiveFontSize * 1.25);
  const wordGap = Math.max(4, Math.round(effectiveFontSize * 0.32));

  const handleWordLayout = (key: string, width: number) => {
    if (fitAppliedRef.current || totalWordCount === 0) return;
    wordWidthsRef.current.set(key, width);
    if (wordWidthsRef.current.size < totalWordCount) return;
    fitAppliedRef.current = true;
    const baseWordGap = Math.max(4, Math.round(baseFontSize * 0.32));
    const lineSums = lines.map((words, li) => {
      const sumWords = words.reduce(
        (s, _w, wi) => s + (wordWidthsRef.current.get(`${li}-${wi}`) ?? 0),
        0
      );
      // Baris rata-tengah memakai gap tetap antar-kata; baris penuh memakai
      // space-between sehingga lebar alaminya cukup jumlah lebar kata.
      return isCenteredPage && words.length > 1
        ? sumWords + baseWordGap * (words.length - 1)
        : sumWords;
    });
    setFitInfo({ baseFont: effectiveFontSize, lineSums });
  };

  // Long-press manual via timer onPressIn: onLongPress bawaan tidak andal di
  // WebView/browser (kadang tidak terpicu sama sekali). Tahan 450ms = menu ayat;
  // lepas lebih cepat dibatalkan (ketuk biasa akan ditangani toggle layar bersih).
  const wordLongPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearWordLongPress = useCallback(() => {
    if (wordLongPressTimerRef.current) {
      clearTimeout(wordLongPressTimerRef.current);
      wordLongPressTimerRef.current = null;
    }
  }, []);
  const startWordLongPress = useCallback(
    (surah: number, ayah: number) => {
      clearWordLongPress();
      wordLongPressTimerRef.current = setTimeout(() => {
        wordLongPressTimerRef.current = null;
        onSelectAyah(surah, ayah);
      }, 450);
    },
    [clearWordLongPress, onSelectAyah]
  );
  useEffect(() => {
    clearWordLongPress();
    return clearWordLongPress;
  }, [lines, clearWordLongPress]);

  return (
    <View
      style={styles.root}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && Math.abs(w - measuredWidth) > 1) {
          setMeasuredWidth(w);
        }
      }}
    >
      {lines.map((words, index) => {
        if (!words.length) return null;

        const first = words[0];
        const startsSurah = first.a === 1;
        const showBismillah = startsSurah && first.s !== 1 && first.s !== 9;
        // Hanya baris TERAKHIR halaman yang boleh pendek alami (rata kanan
        // tanpa peregangan) seperti mushaf cetak. Baris pendek di tengah
        // halaman (akhir ayat, awal halaman, dsb.) tetap dijustifikasi penuh
        // dengan kashida — bukan dibiarkan menggantung menjorok.
        const lineUnits = estimateLineUnits(words);
        const isShortTrailing =
          index === lastNonEmptyLineIndex && lineUnits < maxUnits * 0.7;

        // Justifikasi ala mushaf cetak: rentangkan huruf (kashida/tatweel ـ)
        // di dalam kata — terutama kaf — untuk mengisi sisa lebar baris,
        // bukan hanya merenggangkan antar-kata. Sisa kecil tetap ditangani
        // space-between. Faktor keamanan 0,7 + batas 35% lebar (maks +4 per titik) agar tidak
        // pernah overflow (lebar alami kini dari pengukuran nyata).
        let stretchedTexts = words.map((w) => w.t);
        if (!isCenteredPage && !isShortTrailing && maxUnits > 0) {
          // Lebar alami dari pengukuran nyata (diskalakan ke font efektif)
          // bila tersedia; sebelum pengukuran selesai pakai estimasi unit.
          const measuredSum = fitInfo?.lineSums[index];
          const naturalWidth =
            measuredSum != null && fitInfo
              ? measuredSum * (effectiveFontSize / fitInfo.baseFont)
              : lineUnits * 0.45 * effectiveFontSize;
          const slackPx = Math.max(0, availableWidth - naturalWidth);
          // Lebar efektif satu tatweel dalam font mushaf mendekati 1em —
          // asumsi lama 0,5em membuat perpanjangan 2x lipat terlalu banyak.
          const tatweelWidthPx = effectiveFontSize * 0.85;
          let budget = Math.floor((slackPx * 0.7) / tatweelWidthPx);
          budget = Math.min(
            budget,
            Math.floor((availableWidth * 0.35) / tatweelWidthPx)
          );
          if (budget > 0) {
            const points: KashidaPoint[] = [];
            words.forEach((w, wi) => {
              points.push(...kashidaPointsInWord(w.t, wi));
            });
            if (points.length > 0) {
              const countsByWord = new Map<number, Map<number, number>>();
              const addCount = (p: KashidaPoint) => {
                let byCluster = countsByWord.get(p.wordIndex);
                if (!byCluster) {
                  byCluster = new Map();
                  countsByWord.set(p.wordIndex, byCluster);
                }
                byCluster.set(
                  p.clusterIndex,
                  (byCluster.get(p.clusterIndex) ?? 0) + 1
                );
              };
              const distribute = (pts: KashidaPoint[]) => {
                for (let pass = 0; pass < 4 && budget > 0; pass += 1) {
                  for (const p of pts) {
                    if (budget <= 0) break;
                    addCount(p);
                    budget -= 1;
                  }
                }
              };
              // Kaf dulu (paling lazim dipanjangkan di mushaf), lalu huruf lain.
              distribute(points.filter((p) => p.isKaf));
              distribute(points.filter((p) => !p.isKaf));
              stretchedTexts = words.map(
                (w, wi) =>
                  applyKashida(w.t, countsByWord.get(wi) ?? new Map())
              );
            }
          }
        }

        return (
          <React.Fragment key={`line-${index}-${first.s}-${first.a}`}>
            {startsSurah && (
              <View
                style={[
                  styles.surahBand,
                  { borderColor: accentColor, backgroundColor: bandBg },
                ]}
              >
                <Text
                  style={[
                    styles.surahBandText,
                    {
                      color: primaryColor,
                      fontFamily: fontFamilyBold,
                      fontSize: Math.max(12, Math.round(effectiveFontSize * 0.68)),
                      lineHeight: Math.round(Math.max(12, effectiveFontSize * 0.68) * 1.55),
                    },
                  ]}
                >
                  {`سُورَةُ ${getSurahArabicName(first.s)}`}
                </Text>
              </View>
            )}

            {showBismillah && (
              <Text
                selectable={false}
                style={[
                  styles.bismillah,
                  {
                    color: textColor,
                    fontFamily,
                    fontSize: effectiveFontSize,
                    lineHeight: effectiveLineHeight,
                  },
                ]}
              >
                {BISMILLAH}
              </Text>
            )}

            <View
              style={[
                styles.lineRow,
                isCenteredPage
                  ? { justifyContent: 'center', gap: wordGap }
                  : isShortTrailing
                  ? { justifyContent: 'flex-start', gap: wordGap }
                  : styles.lineRowJustified,
              ]}
            >
              {words.map((word, wordIndex) => (
                <Text
                  key={`w-${index}-${wordIndex}`}
                  onPressIn={() => startWordLongPress(word.s, word.a)}
                  onPressOut={clearWordLongPress}
                  onLongPress={() => onSelectAyah(word.s, word.a)}
                  onLayout={(e) =>
                    handleWordLayout(
                      `${index}-${wordIndex}`,
                      e.nativeEvent.layout.width
                    )
                  }
                  selectable={false}
                  numberOfLines={1}
                  style={[
                    styles.word,
                    {
                      color: textColor,
                      fontFamily,
                      fontSize: effectiveFontSize,
                      lineHeight: effectiveLineHeight,
                    },
                    isBookmarked(word.s, word.a) && { backgroundColor: highlightColor },
                  ]}
                >
                  {stretchedTexts[wordIndex]}
                  {word.e === 1 ? (
                    <>
                      {'  '}
                      <AyahMarker
                        number={word.a}
                        size={markerSize}
                        color={accentColor}
                        textColor={textColor}
                      />
                    </>
                  ) : null}
                </Text>
              ))}
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
    paddingTop: 2,
    paddingBottom: 4,
  },
  lineRow: {
    flexDirection: 'row-reverse',
    alignItems: 'baseline',
    width: '100%',
  },
  lineRowJustified: {
    justifyContent: 'space-between',
  },
  word: {
    writingDirection: 'rtl',
    flexShrink: 0,
    // Tekan lama = menu ayat aplikasi, bukan seleksi/copy bawaan browser/WebView.
    userSelect: 'none',
  },
  surahBand: {
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 3,
    borderWidth: 1,
    borderRadius: 999,
    marginVertical: 6,
  },
  surahBandText: {
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  bismillah: {
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 4,
  },
});
