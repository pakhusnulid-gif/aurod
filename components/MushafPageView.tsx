import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import type { MushafLine, MushafWord } from '@/constants/quran';
import { getSurahArabicName } from '@/utils/quranHelpers';
import { toArabicDigits } from '@/utils/arabicNumerals';

const BISMILLAH = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';
const DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/** Estimasi lebar relatif satu baris mushaf dalam satuan huruf dasar. */
function estimateLineUnits(words: MushafWord[]): number {
  let units = Math.max(0, words.length - 1) * 0.55;
  for (const w of words) {
    const base = w.t.replace(DIACRITICS_RE, '');
    units += base.length;
    if (w.e === 1) units += 2.6;
  }
  return units;
}

interface MushafPageViewProps {
  /** Nomor halaman (untuk perlakuan khusus halaman 1 & 2 yang rata tengah). */
  pageNumber?: number;
  /** Baris-baris halaman (indeks 0 = baris pertama). */
  lines: MushafLine[];
  /** Nomor ayat yang ditandai pembaca. */
  isBookmarked: (surah: number, ayah: number) => boolean;
  /** Ketuk kata → buka aksi ayat. */
  onSelectAyah: (surah: number, ayah: number) => void;
  fontSize: number;
  lineHeight: number;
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
  lines,
  isBookmarked,
  onSelectAyah,
  fontSize,
  lineHeight,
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

  const availableWidth = measuredWidth > 0 ? measuredWidth : Math.max(260, windowWidth - 44);

  const maxUnits = useMemo(() => {
    let max = 0;
    for (const line of lines) {
      if (!line.length) continue;
      const u = estimateLineUnits(line);
      if (u > max) max = u;
    }
    return max;
  }, [lines]);

  // Pastikan baris terpadat pada halaman selalu muat dalam 1 baris di lebar layar aktif.
  const effectiveFontSize = useMemo(() => {
    if (maxUnits <= 0) return fontSize;
    const maxFit = Math.floor(availableWidth / (maxUnits * 0.45));
    return Math.max(12, Math.min(fontSize, maxFit));
  }, [availableWidth, fontSize, maxUnits]);

  // caller's line-height ratio (relative to requested fontSize) scaled to effective size
  const lineHeightRatio = fontSize > 0 ? lineHeight / fontSize : 1.78;
  const effectiveLineHeight = Math.round(effectiveFontSize * lineHeightRatio);
  const wordGap = Math.max(4, Math.round(effectiveFontSize * 0.32));
  const isCenteredPage = pageNumber === 1 || pageNumber === 2;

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
        const isShortTrailing = words.length <= 2 && estimateLineUnits(words) < 16;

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
                  onPress={() => onSelectAyah(word.s, word.a)}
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
                  {word.e === 1
                    ? `${word.t} ﴿${toArabicDigits(word.a)}﴾`
                    : word.t}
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
