import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, useWindowDimensions, Platform } from 'react-native';
import type { MushafLine, MushafWord } from '@/constants/quran';
import { getSurahArabicName } from '@/utils/quranHelpers';
import { AyahMarker } from '@/components/AyahMarker';
import { MUSHAF_GLOBAL_DENOMINATORS } from '@/constants/quran/mushafDenominators';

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
 * memperpanjang (mengulang) tatweel yang sudah ada di titik-titik ini,
 * itu pun dibatasi ketat di bawah.
 */
const NON_CONNECTING = new Set(Array.from('اأإآدذرزوةىؤء'));
const KASHIDA_FRIENDLY = new Set(Array.from('بتثني سشصضطظعغفقلمه'.replace(' ', '')));

/**
 * Titik kashida buatan untuk baris yang jauh lebih pendek dari lebar layar
 * tetapi tidak punya tatweel tertanam (mis. baris "كيف تكفرون بالله وكنتم"
 * di halaman 5 — di mushaf cetak/NU Online baris itu dijustifikasi dengan
 * kashida panjang pada kaf, bukan dirata-tengah). Hanya huruf yang
 * menyambung ke huruf berikutnya yang boleh dipanjangkan.
 */
function generatedKashidaPoints(text: string, wordIndex: number): KashidaPoint[] {
  const clusters = toClusters(text);
  const points: KashidaPoint[] = [];
  clusters.forEach((cluster, i) => {
    if (i >= clusters.length - 1) return;
    const base = Array.from(cluster)[0] ?? '';
    const nextBase = Array.from(clusters[i + 1])[0] ?? '';
    if (!isArabicLetter(base) || !isArabicLetter(nextBase)) return;
    if (NON_CONNECTING.has(base)) return;
    if (base === 'ك') {
      points.push({ wordIndex, clusterIndex: i, isKaf: true });
    } else if (KASHIDA_FRIENDLY.has(base)) {
      points.push({ wordIndex, clusterIndex: i, isKaf: false });
    }
  });
  return points;
}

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

/**
 * Estimasi lebar alami baris sebelum pengukuran nyata selesai, hanya untuk
 * skala horizontal sementara agar render pertama tidak overflow.
 * Faktor 0,45 em per huruf dasar terkalibrasi dari lebar shaped mushaf.
 */
function estimateLineWidth(words: MushafWord[], fontSize: number, wordGap: number): number {
  let units = 0;
  for (const w of words) {
    units += w.t.replace(DIACRITICS_RE, '').length;
    if (w.e === 1) units += 2.4; // medali nomor ayat
  }
  return units * 0.45 * fontSize + Math.max(0, words.length - 1) * wordGap;
}

type MushafSlot =
  | { kind: 'text'; words: MushafWord[] }
  | { kind: 'band'; surah: number }
  | { kind: 'bismillah' }
  | { kind: 'blank' };

/**
 * Data mushaf selalu tepat 15 slot per halaman; slot kosong adalah tempat
 * band nama surah dan/atau bismillah dalam grid cetak. Polanya terverifikasi
 * di seluruh 604 halaman:
 * - 2 slot kosong sebelum ayat 1        → band, lalu bismillah
 * - 1 slot kosong di awal halaman       → bismillah (band-nya slot terakhir
 *   halaman sebelumnya), kecuali Al-Fatihah & At-Taubah → band
 * - 1 slot kosong di akhir halaman      → band surah berikutnya
 * - run kosong panjang (hal. 1–2)       → slot kosong, tinggi tetap dijaga
 * Slot tidak pernah dibuang: tinggi blok selalu 15 × line-height.
 */
function buildSlots(lines: MushafLine[]): MushafSlot[] {
  const slots: MushafSlot[] = lines.map((words) =>
    words.length ? { kind: 'text', words } : { kind: 'blank' }
  );
  let i = 0;
  while (i < lines.length) {
    if (lines[i].length) {
      i += 1;
      continue;
    }
    let end = i;
    while (end < lines.length && !lines[end].length) end += 1;
    const runLength = end - i;
    const next = end < lines.length ? lines[end] : undefined;
    if (next && next[0].a === 1) {
      const surah = next[0].s;
      if (runLength >= 2) {
        slots[i] = { kind: 'band', surah };
        slots[i + 1] = { kind: 'bismillah' };
      } else if (surah === 1 || surah === 9) {
        slots[i] = { kind: 'band', surah };
      } else {
        slots[i] = { kind: 'bismillah' };
      }
    } else if (end === lines.length && runLength === 1) {
      const lastLine = [...lines].reverse().find((line) => line.length);
      const lastWord = lastLine?.[lastLine.length - 1];
      if (lastWord && lastWord.s < 114) {
        slots[i] = { kind: 'band', surah: lastWord.s + 1 };
      }
    }
    i = end;
  }
  return slots;
}

interface MushafPageViewProps {
  /** Nomor halaman (halaman 1 & 2 rata tengah seperti mushaf cetak). */
  pageNumber?: number;
  /** 15 slot baris halaman (indeks 0 = baris pertama). */
  lines: MushafLine[];
  /** Nomor ayat yang ditandai pembaca. */
  isBookmarked: (surah: number, ayah: number) => boolean;
  /** Tekan lama kata → buka aksi ayat. Ketuk biasa khusus toggle layar bersih. */
  onSelectAyah: (surah: number, ayah: number) => void;
  fontSize: number;
  lineHeight: number;
  /** Tinggi area baca yang tersedia (layar − Navbar − toolbar − padding).
   *  Hanya membatasi ukuran huruf global di layar pendek; sama untuk
   *  semua halaman, jadi tidak membuat huruf berubah antarhalaman. */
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
 * Lembar mushaf 15 baris dengan ukuran huruf TERKUNCI: satu ukuran untuk
 * semua halaman pada lebar/tinggi layar yang sama, seperti NU Online.
 * Yang menyesuaikan diri adalah barisnya, bukan hurufnya:
 * - baris lebih padat dari lebar layar dimampatkan horizontal (scaleX)
 *   secukupnya, tanpa mengubah tinggi baris;
 * - baris jauh lebih pendek (akhir surah, Juz 30) dirata-tengah dengan
 *   jarak alami, bukan diregangkan paksa;
 * - baris normal dijustifikasi dengan kashida terbatas + celah antar-kata.
 */
export function MushafPageView({
  pageNumber,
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

  // AppShell membatasi lebar 680; padding konten+frame ≈24dp. Nilai awal ini
  // hanya sampai onLayout root memberi lebar persis.
  const availableWidth =
    measuredWidth > 0 ? measuredWidth : Math.max(260, Math.min(windowWidth, 680) - 24);

  const slots = useMemo(() => buildSlots(lines), [lines]);
  const lineHeightRatio = fontSize > 0 ? lineHeight / fontSize : 2.0;

  // Ukuran huruf global: fungsi lebar & tinggi layar saja. Sengaja TIDAK
  // membaca isi halaman/juz — itulah yang dulu membuat huruf naik-turun
  // sampai ±25% antarhalaman.
  const effectiveFontSize = useMemo(() => {
    // fontFamily bisa berupa stack fallback web; yang menentukan metrik
    // adalah keluarga pertama, bukan nama fallback di belakangnya.
    const primaryFamily = fontFamily.split(',')[0];
    const denominator = primaryFamily.includes('UthmanicHafs')
      ? MUSHAF_GLOBAL_DENOMINATORS.uthmanic
      : primaryFamily.includes('Scheherazade')
        ? MUSHAF_GLOBAL_DENOMINATORS.scheherazade
        : primaryFamily.includes('Amiri')
          ? MUSHAF_GLOBAL_DENOMINATORS.amiri
          : MUSHAF_GLOBAL_DENOMINATORS.lpmq;
    let fit = availableWidth / denominator;
    if (availableHeight && availableHeight > 0) {
      fit = Math.min(fit, availableHeight / (15 * lineHeightRatio));
    }
    return Math.max(12, Math.floor(fit));
  }, [availableWidth, availableHeight, fontFamily, lineHeightRatio]);

  const effectiveLineHeight = Math.round(effectiveFontSize * lineHeightRatio);
  // Medali nomor ayat cukup besar agar angkanya terbaca di dalam ornamen,
  // seperti NU Online (diameter ±1,6× ukuran huruf).
  const markerSize = Math.round(effectiveFontSize * 1.6);
  const wordGap = Math.max(4, Math.round(effectiveFontSize * 0.3));
  const isCenteredPage = pageNumber === 1 || pageNumber === 2;
  const totalWordCount = useMemo(
    () => lines.reduce((sum, line) => sum + line.length, 0),
    [lines]
  );

  // --- Pengukuran lebar alami baris (sekali per halaman/lebar/font) ---
  // Dipakai hanya untuk skala horizontal baris padat dan anggaran kashida;
  // tidak pernah mengubah ukuran huruf. Diukur dari kata TANPA kashida
  // tambahan, lalu dikunci agar render berikutnya tidak berputar.
  const [measuredLineWidths, setMeasuredLineWidths] = useState<number[] | null>(null);
  const wordWidthsRef = useRef<Map<string, number>>(new Map());
  const measureDoneRef = useRef(false);

  useEffect(() => {
    wordWidthsRef.current.clear();
    measureDoneRef.current = false;
    setMeasuredLineWidths(null);
  }, [lines, availableWidth, effectiveFontSize, fontFamily]);

  const handleWordLayout = (key: string, width: number) => {
    if (measureDoneRef.current || totalWordCount === 0) return;
    wordWidthsRef.current.set(key, width);
    if (wordWidthsRef.current.size < totalWordCount) return;
    measureDoneRef.current = true;
    setMeasuredLineWidths(
      lines.map((words, li) =>
        words.length
          ? words.reduce((s, _w, wi) => s + (wordWidthsRef.current.get(`${li}-${wi}`) ?? 0), 0) +
            wordGap * (words.length - 1)
          : 0
      )
    );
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
      style={[styles.root, { height: effectiveLineHeight * lines.length }]}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && Math.abs(w - measuredWidth) > 1) {
          setMeasuredWidth(w);
        }
      }}
    >
      {slots.map((slot, index) => {
        if (slot.kind === 'blank') {
          return <View key={`slot-${index}`} style={{ height: effectiveLineHeight }} />;
        }

        if (slot.kind === 'band') {
          return (
            <View key={`slot-${index}`} style={[styles.slot, { height: effectiveLineHeight }]}>
              <View
                style={[
                  styles.surahBand,
                  {
                    borderColor: accentColor,
                    backgroundColor: bandBg,
                    height: Math.round(effectiveLineHeight * 0.8),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.surahBandText,
                    {
                      color: primaryColor,
                      fontFamily: fontFamilyBold,
                      fontSize: Math.max(12, Math.round(effectiveFontSize * 0.72)),
                    },
                  ]}
                >
                  {`سُورَةُ ${getSurahArabicName(slot.surah)}`}
                </Text>
              </View>
            </View>
          );
        }

        if (slot.kind === 'bismillah') {
          return (
            <View key={`slot-${index}`} style={[styles.slot, { height: effectiveLineHeight }]}>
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
            </View>
          );
        }

        const words = slot.words;
        const measured = measuredLineWidths?.[index];
        const naturalWidth = measured ?? estimateLineWidth(words, effectiveFontSize, wordGap);
        // Rata tengah hanya untuk baris akhir surah yang pendek (seperti
        // mushaf cetak) atau baris yang sangat pendek. Baris pendek di
        // tengah ayat — mis. halaman 5 — tetap dijustifikasi penuh
        // dengan kashida, seperti NU Online.
        const nextSlot = slots[index + 1];
        const isSurahEndLine =
          words[words.length - 1]?.e === 1 &&
          (!nextSlot || nextSlot.kind === 'band' || nextSlot.kind === 'blank');
        const isShortLine = naturalWidth < availableWidth * 0.66;
        const centered =
          isCenteredPage ||
          naturalWidth < availableWidth * 0.42 ||
          (isShortLine && isSurahEndLine);
        // Baris lebih padat dari lebar layar: mampatkan horizontal saja.
        // Tinggi baris dan ukuran huruf nominal tidak berubah.
        const scaleX =
          naturalWidth > availableWidth ? availableWidth / naturalWidth : 1;

        // Kashida terbatas: hanya setelah pengukuran nyata, hanya baris
        // justifikasi normal, maks ~10% lebar layar dan maks 2 per titik.
        // Sisa ruang ditangani celah antar-kata (space-between).
        let stretchedTexts = words.map((w) => w.t);
        if (measured != null && !centered && scaleX === 1) {
          const slackPx = Math.max(0, availableWidth - measured);
          const slackRatio = slackPx / availableWidth;
          let budget = Math.floor(
            Math.min(slackPx * 0.55, availableWidth * (slackRatio > 0.18 ? 0.22 : 0.1)) /
              (effectiveFontSize * 0.9)
          );
          if (budget > 0) {
            const points: KashidaPoint[] = [];
            words.forEach((w, wi) => {
              points.push(...kashidaPointsInWord(w.t, wi));
              // Baris pendek: tambahkan titik buatan (kaf didahulukan)
              // agar justifikasi tidak jadi celah antar-kata yang lebar.
              if (slackRatio > 0.18) points.push(...generatedKashidaPoints(w.t, wi));
            });
            if (points.length > 0) {
              const countsByWord = new Map<number, Map<number, number>>();
              const addCount = (p: KashidaPoint) => {
                let byCluster = countsByWord.get(p.wordIndex);
                if (!byCluster) {
                  byCluster = new Map();
                  countsByWord.set(p.wordIndex, byCluster);
                }
                byCluster.set(p.clusterIndex, (byCluster.get(p.clusterIndex) ?? 0) + 1);
              };
              const distribute = (pts: KashidaPoint[], maxPass = 2) => {
                for (let pass = 0; pass < maxPass && budget > 0; pass += 1) {
                  for (const p of pts) {
                    if (budget <= 0) break;
                    addCount(p);
                    budget -= 1;
                  }
                }
              };
              distribute(points.filter((p) => p.isKaf), slackRatio > 0.18 ? 6 : 2);
              distribute(points.filter((p) => !p.isKaf), slackRatio > 0.18 ? 3 : 2);
              stretchedTexts = words.map((w, wi) =>
                applyKashida(w.t, countsByWord.get(wi) ?? new Map())
              );
            }
          }
        }

        return (
          <View key={`slot-${index}`} style={[styles.slot, { height: effectiveLineHeight }]}>
            <View
              style={[
                styles.lineRow,
                {
                  height: effectiveLineHeight,
                  gap: wordGap,
                  justifyContent: centered
                    ? 'center'
                    : scaleX < 1
                      ? 'flex-start'
                      : 'space-between',
                  transform: scaleX < 1 ? [{ scaleX }] : undefined,
                  // Jangkar di tepi kanan (awal baris Arab) agar hasil
                  // pemampatan tetap rata kanan-kiri.
                  transformOrigin: 'right center',
                },
              ]}
            >
              {words.map((word, wordIndex) => (
                <Pressable
                  key={`w-${index}-${wordIndex}`}
                  onPressIn={() => startWordLongPress(word.s, word.a)}
                  onPressOut={clearWordLongPress}
                  onLongPress={() => onSelectAyah(word.s, word.a)}
                  delayLongPress={450}
                  onLayout={(e) =>
                    handleWordLayout(`${index}-${wordIndex}`, e.nativeEvent.layout.width)
                  }
                  style={[
                    styles.wordPressable,
                    // Native: marker jadi sibling sejajar kata. View
                    // bersarang di dalam Text (cara web) baseline/ukurannya
                    // rusak di Android — ornamen glyph LPMQ terpotong dan
                    // angka melayang dari barisnya.
                    Platform.OS !== 'web' && word.e === 1
                      ? styles.wordWithMarkerNative
                      : null,
                  ]}
                >
                  <Text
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
                    {word.e === 1 && Platform.OS === 'web' ? (
                      <AyahMarker
                        number={word.a}
                        size={markerSize}
                        color={accentColor}
                        textColor={accentColor}
                        fontFamily={fontFamilyBold}
                        ornament={false}
                      />
                    ) : null}
                  </Text>
                  {word.e === 1 && Platform.OS !== 'web' ? (
                    <AyahMarker
                      number={word.a}
                      size={markerSize}
                      color={accentColor}
                      textColor="#0F172A"
                      fontFamily={fontFamilyBold}
                      ornament
                      diamond
                    />
                  ) : null}
                </Pressable>
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
  },
  slot: {
    width: '100%',
    justifyContent: 'center',
  },
  lineRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    width: '100%',
  },
  wordPressable: {
    flexShrink: 0,
  },
  wordWithMarkerNative: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  word: {
    writingDirection: 'rtl',
    flexShrink: 0,
    // Tekan lama = menu ayat aplikasi, bukan seleksi/copy bawaan browser/WebView.
    userSelect: 'none',
  },
  surahBand: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  surahBandText: {
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  bismillah: {
    textAlign: 'center',
    writingDirection: 'rtl',
  },
});
