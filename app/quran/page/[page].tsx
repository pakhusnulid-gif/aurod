import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Layers,
} from 'lucide-react-native';
import { AppShell } from '@/components/AppShell';
import { AyahMarker } from '@/components/AyahMarker';
import { BottomNav } from '@/components/BottomNav';
import { Footer } from '@/components/Footer';
import { MushafPageView } from '@/components/MushafPageView';
import { Navbar } from '@/components/Navbar';
import { QuranAyahSheet } from '@/components/QuranAyahSheet';
import { ReadingSettingsModal } from '@/components/ReadingSettingsModal';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { getArabicFontFamily } from '@/constants/arabicFonts';
import {
  PAGE_BY_NUMBER,
  MUSHAF_LINES,
  getAyahsForPage,
  type QuranAyah,
} from '@/constants/quran';
import {
  getPageJuzLabel,
  getPageSurahLabel,
  getSurahArabicName,
} from '@/utils/quranHelpers';
import { toArabicDigits } from '@/utils/arabicNumerals';
import {
  clearBookmark,
  getBookmark,
  saveBookmark,
  saveLastRead,
  type QuranPosition,
} from '@/utils/quranStorage';

const BISMILLAH = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';
const TOTAL_PAGES = 604;

interface PageSegment {
  surahId: number;
  ayahs: QuranAyah[];
}

/** Ayat satu halaman dipecah per surah agar tiap surah tetap punya blok sendiri. */
function buildSegments(ayahs: QuranAyah[]): PageSegment[] {
  const segments: PageSegment[] = [];
  for (const ayah of ayahs) {
    const last = segments[segments.length - 1];
    if (last && last.surahId === ayah.s) {
      last.ayahs.push(ayah);
    } else {
      segments.push({ surahId: ayah.s, ayahs: [ayah] });
    }
  }
  return segments;
}

export default function QuranPageScreen() {
  const { page: pageParam } = useLocalSearchParams<{ page?: string }>();
  const router = useRouter();
  const { theme, fontSize, arabicFont, showTranslation, showLatin } = useTheme();
  const { width } = useWindowDimensions();
  const themeColors = colors[theme];
  const arabicFontRegular = getArabicFontFamily(arabicFont, 'regular');
  const arabicFontBold = getArabicFontFamily(arabicFont, 'bold');

  const pageNumber = Number(pageParam);
  const pageMeta = PAGE_BY_NUMBER[pageNumber];
  const [ayahs, setAyahs] = useState<QuranAyah[]>([]);

  useEffect(() => {
    let active = true;
    if (!PAGE_BY_NUMBER[pageNumber]) {
      setAyahs([]);
      return;
    }
    getAyahsForPage(pageNumber)
      .then((data) => {
        if (active) setAyahs(data);
      })
      .catch(() => {
        if (active) setAyahs([]);
      });
    return () => {
      active = false;
    };
  }, [pageNumber]);
  const segments = useMemo(() => buildSegments(ayahs), [ayahs]);
  const ayahByKey = useMemo(() => {
    const map = new Map<string, QuranAyah>();
    for (const ayah of ayahs) map.set(`${ayah.s}-${ayah.a}`, ayah);
    return map;
  }, [ayahs]);
  const firstAyah = ayahs[0];
  const mushafLines = MUSHAF_LINES[pageNumber];

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bookmark, setBookmark] = useState<QuranPosition | null>(null);
  const [activeAyah, setActiveAyah] = useState<QuranAyah | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  const horizontalPad = width < 480 ? spacing.sm + 2 : spacing.md;
  const pageFontSize = fontSize + 1;
  const pageLineHeight = Math.round(pageFontSize * 1.95);
  // Mushaf cetak lebih rapat: baris tetap dengan jarak ~1.7× ukuran huruf.
  const mushafLineHeight = Math.round(pageFontSize * 1.7);
  const markerSize = Math.round(pageFontSize * 0.95);
  const metaFontSize = Math.max(10, Math.round(fontSize * 0.42));

  useEffect(() => {
    let active = true;
    getBookmark()
      .then((saved) => {
        if (active) setBookmark(saved);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pageNumber]);

  useEffect(() => {
    if (!pageMeta || !firstAyah) return;
    saveLastRead({
      surah: firstAyah.s,
      ayah: firstAyah.a,
      page: pageNumber,
      juz: firstAyah.jz,
      mode: 'page',
    }).catch(() => {});
    setActiveAyah(null);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [pageMeta, pageNumber, firstAyah]);

  const isBookmarked = useCallback(
    (ayah: QuranAyah) =>
      Boolean(bookmark && bookmark.surah === ayah.s && bookmark.ayah === ayah.a),
    [bookmark]
  );

  const handleSelectAyah = useCallback((ayah: QuranAyah) => {
    setActiveAyah(ayah);
  }, []);

  const handleSelectAyahByKey = useCallback(
    (surah: number, ayah: number) => {
      const found = ayahByKey.get(`${surah}-${ayah}`);
      if (found) setActiveAyah(found);
    },
    [ayahByKey]
  );

  const isBookmarkedByKey = useCallback(
    (surah: number, ayah: number) => {
      const found = ayahByKey.get(`${surah}-${ayah}`);
      return found ? isBookmarked(found) : false;
    },
    [ayahByKey, isBookmarked]
  );

  const toggleBookmark = useCallback(async (ayah: QuranAyah) => {
    if (isBookmarked(ayah)) {
      await clearBookmark();
      setBookmark(null);
      return;
    }
    const saved = await saveBookmark({
      surah: ayah.s,
      ayah: ayah.a,
      page: pageNumber,
      juz: ayah.jz,
      mode: 'page',
    });
    setBookmark(saved);
  }, [isBookmarked, pageNumber]);

  const goToPage = (nextPage: number) => {
    if (nextPage < 1 || nextPage > TOTAL_PAGES) return;
    router.replace({
      pathname: '/quran/page/[page]',
      params: { page: String(nextPage) },
    });
  };

  if (!pageMeta) {
    return (
      <AppShell maxWidth={680}>
        <Navbar title="Halaman" showBack />
        <View style={styles.notFound}>
          <Text style={[styles.notFoundText, { color: themeColors.textSecondary }]}>
            Halaman tidak ditemukan.
          </Text>
        </View>
        <BottomNav active="quran" />
      </AppShell>
    );
  }

  const startBookmarked = firstAyah ? isBookmarked(firstAyah) : false;
  const showExtraText = showTranslation || showLatin;

  return (
    <AppShell maxWidth={680}>
      <Navbar
        title={`Halaman ${pageNumber}`}
        showBack
        showReadingSettings
        onOpenReadingSettings={() => setSettingsOpen(true)}
      />

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPad }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Lembar mushaf: satu blok teks mengalir, dibingkai seperti halaman cetak */}
        {mushafLines ? (
          <View
            style={[
              styles.previewNotice,
              { backgroundColor: themeColors.calloutBg, borderColor: themeColors.calloutBorder },
            ]}
          >
            <Text style={[styles.previewNoticeText, { color: themeColors.calloutText }]}>
              Pratinjau mushaf 15 baris · pemenggalan baris mengikuti mushaf cetak
            </Text>
          </View>
        ) : null}
        <View
          style={[
            styles.pageFrame,
            {
              backgroundColor: themeColors.card,
              borderColor: themeColors.accentGold,
              shadowColor: themeColors.shadow,
            },
          ]}
        >
          <View style={styles.pageHeader}>
            <Text
              style={[styles.pageHeaderMeta, { color: themeColors.textSecondary, fontSize: metaFontSize }]}
              numberOfLines={1}
            >
              {getPageJuzLabel(pageMeta)}
            </Text>
            <Text
              style={[
                styles.pageHeaderSurah,
                {
                  color: themeColors.primary,
                  fontFamily: arabicFontBold,
                  fontSize: Math.round(fontSize * 0.72),
                },
              ]}
              numberOfLines={1}
            >
              {getSurahArabicName(pageMeta.surahStart)}
            </Text>
            <Text
              style={[styles.pageHeaderMeta, { color: themeColors.textSecondary, fontSize: metaFontSize }]}
              numberOfLines={1}
            >
              {toArabicDigits(pageNumber)}
            </Text>
          </View>

          <View
            style={[
              styles.pageBody,
              { borderColor: theme === 'dark' ? 'rgba(197, 168, 128, 0.35)' : 'rgba(162, 123, 54, 0.35)' },
            ]}
          >
            {mushafLines ? (
              <MushafPageView
                pageNumber={pageNumber}
                lines={mushafLines}
                isBookmarked={isBookmarkedByKey}
                onSelectAyah={handleSelectAyahByKey}
                fontSize={pageFontSize}
                lineHeight={mushafLineHeight}
                fontFamily={arabicFontRegular}
                fontFamilyBold={arabicFontBold}
                textColor={themeColors.text}
                primaryColor={themeColors.primary}
                accentColor={theme === 'dark' ? '#C5A880' : '#A27B36'}
                highlightColor={theme === 'dark' ? 'rgba(52, 211, 153, 0.18)' : '#FEF3C7'}
                bandBg={themeColors.surface}
              />
            ) : (
            segments.map((segment) => {
              const first = segment.ayahs[0];
              const startsSurah = first.a === 1;
              const showBismillah =
                startsSurah && segment.surahId !== 1 && segment.surahId !== 9;

              return (
                <View key={`${segment.surahId}-${first.a}`} style={styles.segment}>
                  {startsSurah && (
                    <View
                      style={[
                        styles.surahBand,
                        { borderColor: themeColors.accentGold },
                      ]}
                    >
                      <Text
                        style={[
                          styles.surahBandText,
                          {
                            color: themeColors.primary,
                            fontFamily: arabicFontBold,
                            fontSize: Math.round(fontSize * 0.68),
                          },
                        ]}
                      >
                        {`سُورَةُ ${getSurahArabicName(segment.surahId)}`}
                      </Text>
                    </View>
                  )}

                  <Text
                    style={[
                      styles.pageText,
                      {
                        color: themeColors.text,
                        fontFamily: arabicFontRegular,
                        fontSize: pageFontSize,
                        lineHeight: pageLineHeight,
                      },
                    ]}
                  >
                    {showBismillah ? (
                      <>
                        <Text
                          style={[
                            styles.bismillahInline,
                            { fontFamily: arabicFontRegular },
                          ]}
                        >
                          {BISMILLAH}
                        </Text>
                        {'\u00A0\u00A0'}
                      </>
                    ) : null}

                    {segment.ayahs.map((ayah) => {
                      const marked = isBookmarked(ayah);

                      return (
                        <Text
                          key={`${ayah.s}-${ayah.a}`}
                          onPress={() => handleSelectAyah(ayah)}
                          style={[
                            marked && {
                              backgroundColor:
                                theme === 'dark'
                                  ? 'rgba(52, 211, 153, 0.18)'
                                  : '#FEF3C7',
                            },
                          ]}
                        >
                          {ayah.ar}
                          {'  '}
                          <AyahMarker
                            number={ayah.a}
                            size={markerSize}
                            color={theme === 'dark' ? '#C5A880' : '#A27B36'}
                            textColor={themeColors.text}
                          />
                          {'  '}
                        </Text>
                      );
                    })}
                  </Text>
                </View>
              );
            })
            )}
          </View>
        </View>

        {pageMeta.catchWord ? (
          <View
            style={[
              styles.catchWordCard,
              { backgroundColor: themeColors.card, borderColor: themeColors.border },
            ]}
          >
            <Text style={[styles.catchWordLabel, { color: themeColors.textSecondary }]}>
              Kata alihan ke halaman {pageNumber + 1}
            </Text>
            <Text
              style={[
                styles.catchWordArabic,
                {
                  color: themeColors.primary,
                  fontFamily: arabicFontBold,
                  fontSize: fontSize + 2,
                  lineHeight: Math.round((fontSize + 2) * 1.6),
                },
              ]}
            >
              {pageMeta.catchWord}
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.endCard,
              { backgroundColor: themeColors.calloutBg, borderColor: themeColors.calloutBorder },
            ]}
          >
            <Text style={[styles.endCardText, { color: themeColors.calloutText }]}>
              Akhir mushaf · Halaman {TOTAL_PAGES}
            </Text>
          </View>
        )}

        <View style={styles.actionRow}>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => firstAyah && toggleBookmark(firstAyah)}
            disabled={!firstAyah}
            accessibilityRole="button"
            accessibilityLabel="Tandai halaman ini"
            style={[
              styles.actionButton,
              {
                backgroundColor: startBookmarked ? themeColors.calloutBg : themeColors.card,
                borderColor: startBookmarked ? themeColors.calloutBorder : themeColors.border,
              },
            ]}
          >
            {startBookmarked ? (
              <BookmarkCheck color={themeColors.primary} size={15} />
            ) : (
              <Bookmark color={themeColors.textSecondary} size={15} />
            )}
            <Text
              style={[
                styles.actionButtonText,
                { color: startBookmarked ? themeColors.primary : themeColors.textSecondary },
              ]}
            >
              {startBookmarked ? 'Halaman ditandai' : 'Tandai halaman'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() =>
              router.push({
                pathname: '/quran/[surah]',
                params: {
                  surah: String(pageMeta.surahStart),
                  ayah: String(pageMeta.ayahStart),
                },
              })
            }
            accessibilityRole="button"
            accessibilityLabel="Buka surah pada halaman ini"
            style={[
              styles.actionButton,
              { backgroundColor: themeColors.card, borderColor: themeColors.border },
            ]}
          >
            <BookOpen color={themeColors.textSecondary} size={15} />
            <Text style={[styles.actionButtonText, { color: themeColors.textSecondary }]}>
              Baris per Ayat
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() =>
              router.push({
                pathname: '/quran/juz/[juz]',
                params: { juz: String(pageMeta.juz[0] ?? 1) },
              })
            }
            accessibilityRole="button"
            accessibilityLabel={`Buka juz ${pageMeta.juz[0] ?? 1}`}
            style={[
              styles.actionButton,
              { backgroundColor: themeColors.card, borderColor: themeColors.border },
            ]}
          >
            <Layers color={themeColors.textSecondary} size={15} />
            <Text style={[styles.actionButtonText, { color: themeColors.textSecondary }]}>
              Juz
            </Text>
          </TouchableOpacity>
        </View>

        {showExtraText && (
          <View
            style={[
              styles.extraBlock,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
            ]}
          >
            <Text style={[styles.extraLabel, { color: themeColors.textSecondary }]}>
              {getPageSurahLabel(pageMeta)}
            </Text>
            {ayahs.map((ayah) => (
              <Text
                key={`extra-${ayah.s}-${ayah.a}`}
                style={[
                  styles.extraRow,
                  {
                    color: themeColors.text,
                    fontSize: Math.max(13, fontSize - 8),
                    lineHeight: Math.round(Math.max(13, fontSize - 8) * 1.55),
                  },
                ]}
              >
                <Text style={{ color: themeColors.primary, fontWeight: '800' }}>
                  {ayah.a}.{' '}
                </Text>
                {showLatin && ayah.lt ? `${ayah.lt}\n` : ''}
                {showTranslation ? ayah.tr : ''}
              </Text>
            ))}
          </View>
        )}

        <View style={styles.pageNavRow}>
          <TouchableOpacity
            activeOpacity={0.75}
            disabled={pageNumber <= 1}
            onPress={() => goToPage(pageNumber - 1)}
            style={[
              styles.pageNavButton,
              { backgroundColor: themeColors.card, borderColor: themeColors.border },
              pageNumber <= 1 && styles.disabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Halaman sebelumnya"
          >
            <ChevronLeft color={themeColors.textSecondary} size={17} />
            <View style={styles.pageNavTextWrap}>
              <Text style={[styles.pageNavLabel, { color: themeColors.textSecondary }]}>
                Sebelumnya
              </Text>
              <Text style={[styles.pageNavText, { color: themeColors.textSecondary }]}>
                {pageNumber > 1 ? `Halaman ${pageNumber - 1}` : '\u2014'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            disabled={pageNumber >= TOTAL_PAGES}
            onPress={() => goToPage(pageNumber + 1)}
            style={[
              styles.pageNavButton,
              { backgroundColor: themeColors.card, borderColor: themeColors.border },
              pageNumber >= TOTAL_PAGES && styles.disabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Halaman berikutnya"
          >
            <View style={[styles.pageNavTextWrap, styles.pageNavTextWrapRight]}>
              <Text style={[styles.pageNavLabel, { color: themeColors.textSecondary }]}>
                Berikutnya
              </Text>
              <Text style={[styles.pageNavText, { color: themeColors.textSecondary }]}>
                {pageNumber < TOTAL_PAGES ? `Halaman ${pageNumber + 1}` : '\u2014'}
              </Text>
            </View>
            <ChevronRight color={themeColors.textSecondary} size={17} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.attribution, { color: themeColors.textSecondary }]}>
          Sumber data: Kementerian Agama RI
        </Text>

        <Footer />
      </ScrollView>

      <QuranAyahSheet
        ayah={activeAyah}
        bookmarked={Boolean(activeAyah && isBookmarked(activeAyah))}
        mode="page"
        onToggleBookmark={() => {
          if (activeAyah) toggleBookmark(activeAyah);
        }}
        onClose={() => setActiveAyah(null)}
      />

      <BottomNav active="quran" />

      <ReadingSettingsModal
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        showTranslationOption
        showLatinOption
        showViewModeOption
      />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    paddingTop: spacing.sm + 2,
    paddingBottom: spacing.lg,
  },
  previewNotice: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    marginBottom: spacing.sm,
  },
  previewNoticeText: {
    fontSize: 11.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  pageFrame: {
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    padding: spacing.sm + 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingBottom: spacing.xs + 2,
  },
  pageHeaderMeta: {
    fontWeight: '700',
    minWidth: 48,
  },
  pageHeaderSurah: {
    flex: 1,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  pageBody: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: spacing.sm + 2,
    gap: spacing.sm,
  },
  segment: {
    gap: spacing.xs,
  },
  surahBand: {
    borderWidth: 1,
    borderRadius: borderRadius.sm,
    paddingVertical: 3,
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  surahBandText: {
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  pageText: {
    textAlign: 'justify',
    writingDirection: 'rtl',
  },
  bismillahInline: {
    writingDirection: 'rtl',
  },
  catchWordCard: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
    gap: 2,
  },
  catchWordLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  catchWordArabic: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  endCard: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  endCardText: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    marginTop: spacing.sm + 2,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm + 2,
    minHeight: 34,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  actionButtonText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  extraBlock: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    marginTop: spacing.sm + 2,
    gap: spacing.xs + 2,
  },
  extraLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  extraRow: {
    writingDirection: 'ltr',
  },
  pageNavRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  pageNavButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 4,
    minHeight: 52,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  pageNavTextWrap: {
    flex: 1,
    gap: 1,
  },
  pageNavTextWrapRight: {
    alignItems: 'flex-end',
  },
  pageNavLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  pageNavText: {
    fontSize: 12,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.4,
  },
  attribution: {
    fontSize: 10.5,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  notFoundText: {
    fontSize: 14,
  },
});
