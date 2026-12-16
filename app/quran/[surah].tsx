import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { track } from '@/utils/analytics';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Layers,
} from 'lucide-react-native';
import { AppShell } from '@/components/AppShell';
import { BottomNav } from '@/components/BottomNav';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { QuranAyahCard } from '@/components/QuranAyahCard';
import { QuranNotFound } from '@/components/QuranNotFound';
import { PrevNextNav } from '@/components/PrevNextNav';
import { QuranAyahSheet } from '@/components/QuranAyahSheet';
import { ReadingSettingsModal } from '@/components/ReadingSettingsModal';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { getArabicFontFamily } from '@/constants/arabicFonts';
import { SURAH_BY_ID, getSurahAyahs, type QuranAyah } from '@/constants/quran';
import { getSurahName } from '@/utils/quranHelpers';
import {
  clearBookmark,
  getBookmark,
  saveBookmark,
  saveLastRead,
} from '@/utils/quranStorage';

const BISMILLAH = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';

export default function QuranSurahScreen() {
  const { surah: surahParam, ayah: ayahParam } = useLocalSearchParams<{
    surah?: string;
    ayah?: string;
  }>();
  const router = useRouter();
  const { theme, fontSize, arabicFont } = useTheme();
  const { width } = useWindowDimensions();
  const themeColors = colors[theme];
  const arabicFontRegular = getArabicFontFamily(arabicFont, 'regular');
  const arabicFontBold = getArabicFontFamily(arabicFont, 'bold');

  const surahId = Number(surahParam);
  const meta = SURAH_BY_ID[surahId];

  useEffect(() => {
    if (meta) track('quran_surah', { menu: 'quran', surah: surahId });
  }, [surahId, meta]);
  const [ayahs, setAyahs] = useState<QuranAyah[]>([]);

  useEffect(() => {
    let active = true;
    if (!SURAH_BY_ID[surahId]) {
      setAyahs([]);
      return;
    }
    getSurahAyahs(surahId)
      .then((data) => {
        if (active) setAyahs(data);
      })
      .catch(() => {
        if (active) setAyahs([]);
      });
    return () => {
      active = false;
    };
  }, [surahId]);

  const rawTargetAyah = Math.floor(Number(ayahParam));
  const targetAyah = Math.min(
    Math.max(1, Number.isFinite(rawTargetAyah) && rawTargetAyah >= 1 ? rawTargetAyah : 1),
    meta?.numAyah ?? 286
  );
  const targetAyahData = useMemo(
    () => ayahs.find((ayah) => ayah.a === targetAyah),
    [ayahs, targetAyah]
  );

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bookmarkedAyah, setBookmarkedAyah] = useState<number | null>(null);
  const [activeAyah, setActiveAyah] = useState<QuranAyah | null>(null);
  const scrollRef = useRef<FlatList<QuranAyah>>(null);

  const horizontalPad = width < 480 ? spacing.md : spacing.lg;
  const headerArabicSize = Math.min(fontSize + 10, 42);
  const headerArabicLineHeight = Math.round(headerArabicSize * 1.6);

  useEffect(() => {
    let active = true;
    getBookmark()
      .then((saved) => {
        if (!active) return;
        setBookmarkedAyah(saved && saved.surah === surahId ? saved.ayah : null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [surahId]);

  useEffect(() => {
    if (!meta) return;
    saveLastRead({
      surah: surahId,
      ayah: targetAyah,
      page: targetAyahData?.pg ?? meta.page,
      juz: targetAyahData?.jz ?? meta.juz,
      mode: 'surah',
    }).catch(() => {});
  }, [meta, surahId, targetAyah, targetAyahData]);

  useEffect(() => {
    if (!meta || !ayahParam || ayahs.length === 0) return;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToIndex({ index: targetAyah - 1, animated: false });
    }, 100);
    return () => clearTimeout(timer);
  }, [meta, ayahParam, targetAyah, ayahs.length]);

  const handleBookmark = useCallback(
    async (ayahNumber: number) => {
      if (!meta) return;
      if (bookmarkedAyah === ayahNumber) {
        await clearBookmark();
        setBookmarkedAyah(null);
        return;
      }
      const ayah = ayahs.find((item) => item.a === ayahNumber);
      await saveBookmark({
        surah: surahId,
        ayah: ayahNumber,
        page: ayah?.pg ?? meta.page,
        juz: ayah?.jz ?? meta.juz,
        mode: 'surah',
      });
      setBookmarkedAyah(ayahNumber);
    },
    [ayahs, bookmarkedAyah, meta, surahId]
  );

  const handleOpenAyah = useCallback((ayah: QuranAyah) => {
    setActiveAyah(ayah);
  }, []);

  const renderAyah = useCallback(
    ({ item }: { item: QuranAyah }) => (
      <QuranAyahCard
        ayah={item}
        bookmarked={bookmarkedAyah === item.a}
        onOpenActions={handleOpenAyah}
      />
    ),
    [bookmarkedAyah, handleOpenAyah]
  );

  const goToSurah = (nextSurah: number) => {
    router.replace({
      pathname: '/quran/[surah]',
      params: { surah: String(nextSurah) },
    });
  };

  if (!meta) {
    return <QuranNotFound navbarTitle="Al-Qur'an" message="Surah tidak ditemukan." />;
  }

  const isBookmarkedStart = bookmarkedAyah === 1;
  const showBismillah = surahId !== 1 && surahId !== 9;

  return (
    <AppShell maxWidth={680}>
      <Navbar
        title={meta.latin}
        showBack
        showReadingSettings
        onOpenReadingSettings={() => setSettingsOpen(true)}
      />

      <FlatList
        ref={scrollRef}
        key={surahId}
        data={ayahs}
        keyExtractor={(ayah) => `${surahId}-${ayah.a}`}
        renderItem={renderAyah}
        onScrollToIndexFailed={({ index, averageItemLength }) => {
          scrollRef.current?.scrollToOffset({
            offset: averageItemLength * index,
            animated: false,
          });
          setTimeout(() => {
            scrollRef.current?.scrollToIndex({ index, animated: false });
          }, 300);
        }}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPad }]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
        <View
          style={[
            styles.headerCard,
            {
              backgroundColor: themeColors.surface,
              borderColor: themeColors.border,
            },
          ]}
        >
          <Text
            style={[
              styles.headerArabic,
              {
                color: themeColors.primary,
                fontFamily: arabicFontBold,
                fontSize: headerArabicSize,
                lineHeight: headerArabicLineHeight,
              },
            ]}
          >
            {meta.arabic}
          </Text>
          <Text style={[styles.headerLatin, { color: themeColors.text }]}>
            {meta.latin}
          </Text>
          <Text style={[styles.headerTranslation, { color: themeColors.textSecondary }]}>
            {meta.translation}
          </Text>

          <View style={styles.metaRow}>
            <Text
              style={[
                styles.metaChip,
                {
                  color: themeColors.primary,
                  backgroundColor: theme === 'dark' ? '#042F2E' : '#ECFDF5',
                  borderColor: theme === 'dark' ? 'rgba(52, 211, 153, 0.35)' : '#A7F3D0',
                },
              ]}
            >
              {meta.numAyah} ayat
            </Text>
            <Text
              style={[
                styles.metaChip,
                {
                  color: themeColors.textSecondary,
                  backgroundColor: themeColors.card,
                  borderColor: themeColors.border,
                },
              ]}
            >
              {meta.location}
            </Text>
            <Text
              style={[
                styles.metaChip,
                {
                  color: themeColors.textSecondary,
                  backgroundColor: themeColors.card,
                  borderColor: themeColors.border,
                },
              ]}
            >
              Juz {meta.juz}
            </Text>
            <Text
              style={[
                styles.metaChip,
                {
                  color: themeColors.textSecondary,
                  backgroundColor: themeColors.card,
                  borderColor: themeColors.border,
                },
              ]}
            >
              Hal. {meta.page}
            </Text>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => handleBookmark(1)}
              accessibilityRole="button"
              accessibilityLabel="Tandai awal surah sebagai bookmark"
              style={[
                styles.actionButton,
                {
                  backgroundColor: isBookmarkedStart
                    ? themeColors.calloutBg
                    : themeColors.card,
                  borderColor: isBookmarkedStart
                    ? themeColors.calloutBorder
                    : themeColors.border,
                },
              ]}
            >
              {isBookmarkedStart ? (
                <BookmarkCheck color={themeColors.primary} size={16} />
              ) : (
                <Bookmark color={themeColors.textSecondary} size={16} />
              )}
              <Text
                style={[
                  styles.actionButtonText,
                  {
                    color: isBookmarkedStart
                      ? themeColors.primary
                      : themeColors.textSecondary,
                  },
                ]}
              >
                {isBookmarkedStart ? 'Ditandai' : 'Tandai'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() =>
                router.push({
                  pathname: '/quran/page/[page]',
                  params: { page: String(meta.page) },
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`Baca surah ini per halaman mulai halaman ${meta.page}`}
              style={[
                styles.actionButton,
                { backgroundColor: themeColors.card, borderColor: themeColors.border },
              ]}
            >
              <BookOpen color={themeColors.textSecondary} size={16} />
              <Text style={[styles.actionButtonText, { color: themeColors.textSecondary }]}>
                Per Halaman
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() =>
                router.push({
                  pathname: '/quran/juz/[juz]',
                  params: { juz: String(meta.juz) },
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`Buka juz ${meta.juz}`}
              style={[
                styles.actionButton,
                { backgroundColor: themeColors.card, borderColor: themeColors.border },
              ]}
            >
              <Layers color={themeColors.textSecondary} size={16} />
              <Text style={[styles.actionButtonText, { color: themeColors.textSecondary }]}>
                Juz
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {showBismillah && (
          <Text
            style={[
              styles.bismillah,
              {
                color: themeColors.text,
                fontFamily: arabicFontRegular,
                fontSize: fontSize + 6,
                lineHeight: Math.round((fontSize + 6) * 1.8),
              },
            ]}
          >
            {BISMILLAH}
          </Text>
        )}

          </>
        }
        ListFooterComponent={
          <>

        <PrevNextNav
            prevValue={surahId > 1 ? getSurahName(surahId - 1) : '—'}
            nextValue={surahId < 114 ? getSurahName(surahId + 1) : '—'}
            onPrev={() => goToSurah(surahId - 1)}
            onNext={() => goToSurah(surahId + 1)}
            prevDisabled={surahId <= 1}
            nextDisabled={surahId >= 114}
            prevAccessibilityLabel="Surah sebelumnya"
            nextAccessibilityLabel="Surah berikutnya"
          />

        <Text style={[styles.attribution, { color: themeColors.textSecondary }]}>
          Sumber data: Kementerian Agama RI
        </Text>

        <Footer />
          </>
        }
      />

      <QuranAyahSheet
        ayah={activeAyah}
        bookmarked={Boolean(activeAyah && activeAyah.a === bookmarkedAyah)}
        onToggleBookmark={() => {
          if (activeAyah) handleBookmark(activeAyah.a);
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
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  headerCard: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerArabic: {
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  headerLatin: {
    fontSize: 17,
    fontWeight: '800',
    marginTop: spacing.xs,
    textAlign: 'center',
    writingDirection: 'ltr',
  },
  headerTranslation: {
    fontSize: 13,
    marginTop: 1,
    textAlign: 'center',
    writingDirection: 'ltr',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    marginTop: spacing.sm + 2,
  },
  metaChip: {
    fontSize: 10.5,
    fontWeight: '700',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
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
  bismillah: {
    textAlign: 'center',
    marginVertical: spacing.md,
  },
  attribution: {
    fontSize: 10.5,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});
