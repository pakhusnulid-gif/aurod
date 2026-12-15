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
import { BottomNav } from '@/components/BottomNav';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { QuranAyahCard } from '@/components/QuranAyahCard';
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

  const targetAyah = Number(ayahParam) || 1;
  const targetAyahData = useMemo(
    () => ayahs.find((ayah) => ayah.a === targetAyah),
    [ayahs, targetAyah]
  );

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bookmarkedAyah, setBookmarkedAyah] = useState<number | null>(null);
  const [activeAyah, setActiveAyah] = useState<QuranAyah | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const ayahOffsets = useRef<Record<number, number>>({});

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
    if (!meta || !ayahParam) return;
    const timer = setTimeout(() => {
      const offset = ayahOffsets.current[targetAyah];
      if (typeof offset === 'number') {
        scrollRef.current?.scrollTo({ y: Math.max(0, offset - 12), animated: true });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [meta, ayahParam, targetAyah]);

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

  const goToSurah = (nextSurah: number) => {
    router.replace({
      pathname: '/quran/[surah]',
      params: { surah: String(nextSurah) },
    });
  };

  if (!meta) {
    return (
      <AppShell maxWidth={680}>
        <Navbar title="Al-Qur'an" showBack />
        <View style={styles.notFound}>
          <Text style={[styles.notFoundText, { color: themeColors.textSecondary }]}>
            Surah tidak ditemukan.
          </Text>
        </View>
        <BottomNav active="quran" />
      </AppShell>
    );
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

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPad }]}
        showsVerticalScrollIndicator={false}
      >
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

        {ayahs.map((ayah) => (
          <QuranAyahCard
            key={`${surahId}-${ayah.a}`}
            ayah={ayah}
            bookmarked={bookmarkedAyah === ayah.a}
            onOpenActions={() => setActiveAyah(ayah)}
            onLayout={(event) => {
              ayahOffsets.current[ayah.a] = event.nativeEvent.layout.y;
            }}
          />
        ))}

        <View style={styles.surahNavRow}>
          <TouchableOpacity
            activeOpacity={0.75}
            disabled={surahId <= 1}
            onPress={() => goToSurah(surahId - 1)}
            style={[
              styles.surahNavButton,
              {
                backgroundColor: themeColors.card,
                borderColor: themeColors.border,
              },
              surahId <= 1 && styles.disabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Surah sebelumnya"
          >
            <ChevronLeft color={themeColors.textSecondary} size={17} />
            <Text
              style={[styles.surahNavText, { color: themeColors.textSecondary }]}
              numberOfLines={1}
            >
              {surahId > 1 ? getSurahName(surahId - 1) : '\u2014'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            disabled={surahId >= 114}
            onPress={() => goToSurah(surahId + 1)}
            style={[
              styles.surahNavButton,
              {
                backgroundColor: themeColors.card,
                borderColor: themeColors.border,
              },
              surahId >= 114 && styles.disabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Surah berikutnya"
          >
            <Text
              style={[styles.surahNavText, { color: themeColors.textSecondary }]}
              numberOfLines={1}
            >
              {surahId < 114 ? getSurahName(surahId + 1) : '\u2014'}
            </Text>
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
  surahNavRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  surahNavButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 46,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  surahNavText: {
    flexShrink: 1,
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
