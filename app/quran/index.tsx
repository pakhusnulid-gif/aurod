import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  BookmarkCheck,
  BookOpen,
  ChevronRight,
  Layers,
  Search,
  Trash2,
} from 'lucide-react-native';
import { AppShell } from '@/components/AppShell';
import { BottomNav } from '@/components/BottomNav';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { getArabicFontFamily } from '@/constants/arabicFonts';
import { JUZ_INDEX, SURAH_LIST, type QuranJuzMeta } from '@/constants/quran';
import { toArabicDigits } from '@/utils/arabicNumerals';
import { getJuzSurahLabel, getSurahName } from '@/utils/quranHelpers';
import {
  clearBookmark,
  getBookmark,
  getLastRead,
  type QuranPosition,
} from '@/utils/quranStorage';

type TabKey = 'surah' | 'juz';

type SurahMeta = (typeof SURAH_LIST)[number];

// Baris dimemo agar mengetik di pencarian tidak me-render ulang 114 surah
// yang datanya tidak berubah.
const SurahRow = React.memo(function SurahRow({ surah }: { surah: SurahMeta }) {
  const router = useRouter();
  const { theme, arabicFont, quranViewMode } = useTheme();
  const themeColors = colors[theme];
  const arabicFontBold = getArabicFontFamily(arabicFont, 'bold');

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={() =>
        quranViewMode === 'page'
          ? router.push({
              pathname: '/quran/page/[page]',
              params: { page: String(surah.page) },
            })
          : router.push({
              pathname: '/quran/[surah]',
              params: { surah: String(surah.id) },
            })
      }
      accessibilityRole="button"
      accessibilityLabel={`Buka surah ${surah.latin}`}
      style={[
        styles.rowCard,
        {
          backgroundColor: themeColors.card,
          borderColor: themeColors.border,
          shadowColor: themeColors.shadow,
        },
      ]}
    >
      <View
        style={[
          styles.numberBadge,
          {
            borderColor: theme === 'dark' ? 'rgba(52, 211, 153, 0.45)' : '#A7F3D0',
            backgroundColor: theme === 'dark' ? '#042F2E' : '#ECFDF5',
          },
        ]}
      >
        <Text
          style={[
            styles.numberText,
            { color: themeColors.primary, fontFamily: arabicFontBold },
          ]}
        >
          {toArabicDigits(surah.id)}
        </Text>
      </View>

      <View style={styles.rowBody}>
        <View style={styles.rowTitleRow}>
          <Text style={[styles.rowTitle, { color: themeColors.text }]} numberOfLines={1}>
            {surah.latin}
          </Text>
          <Text
            style={[
              styles.rowArabic,
              { color: themeColors.primary, fontFamily: arabicFontBold },
            ]}
            numberOfLines={1}
          >
            {surah.arabic}
          </Text>
        </View>
        <Text style={[styles.rowSub, { color: themeColors.textSecondary }]} numberOfLines={1}>
          {surah.translation}
        </Text>
        <Text style={[styles.rowMeta, { color: themeColors.textSecondary }]}>
          {surah.numAyah} ayat · {surah.location} · Hal. {surah.page}
        </Text>
      </View>

      <ChevronRight color={themeColors.textSecondary} size={16} />
    </TouchableOpacity>
  );
});

const JuzRow = React.memo(function JuzRow({ juz }: { juz: QuranJuzMeta }) {
  const router = useRouter();
  const { theme } = useTheme();
  const themeColors = colors[theme];

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={() =>
        router.push({
          pathname: '/quran/juz/[juz]',
          params: { juz: String(juz.juz) },
        })
      }
      accessibilityRole="button"
      accessibilityLabel={`Buka juz ${juz.juz}`}
      style={[
        styles.rowCard,
        {
          backgroundColor: themeColors.card,
          borderColor: themeColors.border,
          shadowColor: themeColors.shadow,
        },
      ]}
    >
      <View
        style={[
          styles.juzBadge,
          {
            backgroundColor: theme === 'dark' ? '#064E3B' : '#ECFDF5',
            borderColor: theme === 'dark' ? 'rgba(52, 211, 153, 0.45)' : '#A7F3D0',
          },
        ]}
      >
        <Text style={[styles.juzBadgeLabel, { color: themeColors.primary }]}>JUZ</Text>
        <Text style={[styles.juzBadgeNumber, { color: themeColors.primary }]}>
          {juz.juz}
        </Text>
      </View>

      <View style={styles.rowBody}>
        <Text style={[styles.rowTitle, { color: themeColors.text }]} numberOfLines={1}>
          {getJuzSurahLabel(juz.startSurah, juz.startAyah, juz.endSurah, juz.endAyah)}
        </Text>
        <Text style={[styles.rowMeta, { color: themeColors.textSecondary }]}>
          Halaman {juz.startPage}\u2013{juz.endPage} · {juz.endPage - juz.startPage + 1} halaman
        </Text>
      </View>

      <ChevronRight color={themeColors.textSecondary} size={16} />
    </TouchableOpacity>
  );
});

export default function QuranIndexScreen() {
  const router = useRouter();
  const { theme, arabicFont, quranViewMode } = useTheme();
  const { width } = useWindowDimensions();
  const themeColors = colors[theme];
  const arabicFontBold = getArabicFontFamily(arabicFont, 'bold');

  const [tab, setTab] = useState<TabKey>('surah');
  const [query, setQuery] = useState('');
  const [lastRead, setLastRead] = useState<QuranPosition | null>(null);
  const [bookmark, setBookmark] = useState<QuranPosition | null>(null);

  const horizontalPad = width < 480 ? spacing.md : spacing.lg;

  const loadPositions = useCallback(() => {
    let active = true;
    Promise.all([getLastRead(), getBookmark()])
      .then(([last, marked]) => {
        if (!active) return;
        setLastRead(last);
        setBookmark(marked);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(loadPositions);

  const filteredSurahs = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return SURAH_LIST;
    return SURAH_LIST.filter(
      (surah) =>
        String(surah.id) === normalized ||
        surah.latin.toLowerCase().includes(normalized) ||
        surah.translation.toLowerCase().includes(normalized) ||
        surah.arabic.includes(query.trim())
    );
  }, [query]);

  const openPosition = (position: QuranPosition) => {
    if (position.mode === 'page') {
      router.push({
        pathname: '/quran/page/[page]',
        params: { page: String(position.page) },
      });
      return;
    }
    router.push({
      pathname: '/quran/[surah]',
      params: { surah: String(position.surah), ayah: String(position.ayah) },
    });
  };

  const handleClearBookmark = async () => {
    await clearBookmark();
    setBookmark(null);
  };

  return (
    <AppShell maxWidth={680}>
      <Navbar title="Al-Qur'an" showBack />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPad }]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.introCard,
            {
              backgroundColor: themeColors.surface,
              borderColor: themeColors.border,
            },
          ]}
        >
          <View
            style={[
              styles.introIconWrap,
              {
                backgroundColor: theme === 'dark' ? '#042F2E' : '#ECFDF5',
                borderColor: theme === 'dark' ? 'rgba(52, 211, 153, 0.35)' : '#A7F3D0',
              },
            ]}
          >
            <BookOpen color={themeColors.primary} size={24} />
          </View>
          <View style={styles.introBody}>
            <Text style={[styles.introTitle, { color: themeColors.text }]}>
              Al-Qur&apos;an
            </Text>
            <Text style={[styles.introSub, { color: themeColors.textSecondary }]}>
              Mushaf Standar Indonesia · 604 halaman · 30 juz · 6.236 ayat
            </Text>
          </View>
        </View>

        {lastRead && (
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => openPosition(lastRead)}
            accessibilityRole="button"
            accessibilityLabel="Lanjutkan bacaan terakhir"
            style={[
              styles.resumeCard,
              {
                backgroundColor: themeColors.calloutBg,
                borderColor: themeColors.calloutBorder,
              },
            ]}
          >
            <View style={[styles.resumeIcon, { backgroundColor: themeColors.primary }]}>
              <BookOpen color={themeColors.onPrimary} size={18} />
            </View>
            <View style={styles.resumeBody}>
              <Text style={[styles.resumeLabel, { color: themeColors.calloutText }]}>
                Lanjutkan Bacaan
              </Text>
              <Text style={[styles.resumeTitle, { color: themeColors.calloutText }]} numberOfLines={1}>
                {getSurahName(lastRead.surah)} · Ayat {lastRead.ayah}
              </Text>
              <Text style={[styles.resumeSub, { color: themeColors.calloutText }]}>
                Halaman {lastRead.page} · Juz {lastRead.juz}
              </Text>
            </View>
            <ChevronRight color={themeColors.calloutText} size={18} />
          </TouchableOpacity>
        )}

        {bookmark && (
          <View
            style={[
              styles.bookmarkCard,
              { backgroundColor: themeColors.card, borderColor: themeColors.border },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => openPosition(bookmark)}
              accessibilityRole="button"
              accessibilityLabel="Buka bookmark terakhir"
              style={styles.bookmarkMain}
            >
              <BookmarkCheck color={themeColors.accentGold} size={20} />
              <View style={styles.resumeBody}>
                <Text style={[styles.bookmarkLabel, { color: themeColors.accentGold }]}>
                  Terakhir ditandai
                </Text>
                <Text style={[styles.resumeTitle, { color: themeColors.text }]} numberOfLines={1}>
                  {getSurahName(bookmark.surah)} · Ayat {bookmark.ayah}
                </Text>
                <Text style={[styles.resumeSub, { color: themeColors.textSecondary }]}>
                  Halaman {bookmark.page} · Juz {bookmark.juz}
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleClearBookmark}
              style={styles.bookmarkDelete}
              accessibilityRole="button"
              accessibilityLabel="Hapus bookmark"
            >
              <Trash2 color={themeColors.textSecondary} size={17} />
            </TouchableOpacity>
          </View>
        )}

        <View
          style={[
            styles.tabs,
            {
              backgroundColor: theme === 'dark' ? '#0B1220' : '#F1F5F9',
              borderColor: themeColors.border,
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.tab,
              tab === 'surah' && {
                backgroundColor: themeColors.card,
                borderColor: themeColors.border,
              },
            ]}
            onPress={() => setTab('surah')}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === 'surah' }}
          >
            <BookOpen
              color={tab === 'surah' ? themeColors.primary : themeColors.textSecondary}
              size={15}
            />
            <Text
              style={[
                styles.tabText,
                {
                  color: tab === 'surah' ? themeColors.primary : themeColors.textSecondary,
                },
              ]}
            >
              Surah
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tab,
              tab === 'juz' && {
                backgroundColor: themeColors.card,
                borderColor: themeColors.border,
              },
            ]}
            onPress={() => setTab('juz')}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === 'juz' }}
          >
            <Layers
              color={tab === 'juz' ? themeColors.primary : themeColors.textSecondary}
              size={15}
            />
            <Text
              style={[
                styles.tabText,
                {
                  color: tab === 'juz' ? themeColors.primary : themeColors.textSecondary,
                },
              ]}
            >
              Juz
            </Text>
          </TouchableOpacity>
        </View>

        {tab === 'surah' ? (
          <>
            <View
              style={[
                styles.searchBox,
                { backgroundColor: themeColors.card, borderColor: themeColors.border },
              ]}
            >
              <Search color={themeColors.textSecondary} size={18} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Cari surah, nomor, atau arti"
                placeholderTextColor={themeColors.textSecondary}
                style={[styles.searchInput, { color: themeColors.text }]}
                autoCorrect={false}
                returnKeyType="search"
              />
            </View>

            {filteredSurahs.length === 0 ? (
              <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>
                Surah tidak ditemukan.
              </Text>
            ) : (
              filteredSurahs.map((surah) => <SurahRow key={surah.id} surah={surah} />)
            )}
          </>
        ) : (
          <>{JUZ_INDEX.map((juz) => <JuzRow key={juz.juz} juz={juz} />)}</>
        )}

        <Text style={[styles.attribution, { color: themeColors.textSecondary }]}>
          Sumber data: Kementerian Agama RI · quran.kemenag.go.id
        </Text>

        <Footer />
      </ScrollView>

      <BottomNav active="quran" />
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
    gap: spacing.sm,
  },
  introCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  introIconWrap: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introBody: {
    flex: 1,
    gap: 2,
  },
  introTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  introSub: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  resumeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    padding: spacing.sm + 4,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  resumeIcon: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeBody: {
    flex: 1,
    gap: 1,
  },
  resumeLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  resumeTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  resumeSub: {
    fontSize: 11.5,
  },
  bookmarkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    paddingRight: spacing.sm,
  },
  bookmarkMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    padding: spacing.sm + 4,
  },
  bookmarkLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  bookmarkDelete: {
    width: 40,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: 3,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm + 4,
    minHeight: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 8,
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: spacing.lg,
    fontSize: 13,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    padding: spacing.sm + 4,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  numberBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: {
    fontSize: 15,
  },
  rowBody: {
    flex: 1,
    gap: 1,
  },
  rowTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  rowArabic: {
    fontSize: 18,
    writingDirection: 'rtl',
  },
  rowSub: {
    fontSize: 12,
  },
  rowMeta: {
    fontSize: 11,
  },
  juzBadge: {
    width: 46,
    height: 46,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  juzBadgeLabel: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  juzBadgeNumber: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 18,
  },
  attribution: {
    fontSize: 10.5,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
