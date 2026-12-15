import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ChevronRight, Layers } from 'lucide-react-native';
import { AppShell } from '@/components/AppShell';
import { BottomNav } from '@/components/BottomNav';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { getArabicFontFamily } from '@/constants/arabicFonts';
import { JUZ_BY_NUMBER, PAGE_INDEX } from '@/constants/quran';
import {
  getJuzSurahLabel,
  getPageSurahLabel,
  getSurahArabicName,
} from '@/utils/quranHelpers';

export default function QuranJuzScreen() {
  const { juz: juzParam } = useLocalSearchParams<{ juz?: string }>();
  const router = useRouter();
  const { theme, arabicFont } = useTheme();
  const { width } = useWindowDimensions();
  const themeColors = colors[theme];
  const arabicFontBold = getArabicFontFamily(arabicFont, 'bold');

  const juzNumber = Number(juzParam);
  const juz = JUZ_BY_NUMBER[juzNumber];
  const pages = PAGE_INDEX.filter((page) => page.juz.includes(juzNumber));
  const horizontalPad = width < 480 ? spacing.md : spacing.lg;

  if (!juz) {
    return (
      <AppShell maxWidth={680}>
        <Navbar title="Juz" showBack />
        <View style={styles.notFound}>
          <Text style={[styles.notFoundText, { color: themeColors.textSecondary }]}>
            Juz tidak ditemukan.
          </Text>
        </View>
        <BottomNav active="quran" />
      </AppShell>
    );
  }

  return (
    <AppShell maxWidth={680}>
      <Navbar title={`Juz ${juz.juz}`} showBack />

      <ScrollView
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
          <View
            style={[
              styles.headerBadge,
              {
                backgroundColor: themeColors.primary,
              },
            ]}
          >
            <Text style={[styles.headerBadgeLabel, { color: themeColors.onPrimary }]}>
              JUZ
            </Text>
            <Text style={[styles.headerBadgeNumber, { color: themeColors.onPrimary }]}>
              {juz.juz}
            </Text>
          </View>

          <View style={styles.headerBody}>
            <Text style={[styles.headerTitle, { color: themeColors.text }]}>
              {getJuzSurahLabel(
                juz.startSurah,
                juz.startAyah,
                juz.endSurah,
                juz.endAyah
              )}
            </Text>
            <Text style={[styles.headerMeta, { color: themeColors.textSecondary }]}>
              Halaman {juz.startPage}\u2013{juz.endPage} ·{' '}
              {juz.endPage - juz.startPage + 1} halaman
            </Text>
            <Text
              style={[
                styles.headerArabic,
                { color: themeColors.primary, fontFamily: arabicFontBold },
              ]}
            >
              {getSurahArabicName(juz.startSurah)}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() =>
            router.push({
              pathname: '/quran/page/[page]',
              params: { page: String(juz.startPage) },
            })
          }
          accessibilityRole="button"
          accessibilityLabel={`Mulai baca juz ${juz.juz} dari halaman ${juz.startPage}`}
          style={[
            styles.startButton,
            { backgroundColor: themeColors.primary },
          ]}
        >
          <Layers color={themeColors.onPrimary} size={18} />
          <Text style={[styles.startButtonText, { color: themeColors.onPrimary }]}>
            Mulai dari Halaman {juz.startPage}
          </Text>
          <ChevronRight color={themeColors.onPrimary} size={17} />
        </TouchableOpacity>

        <Text style={[styles.sectionLabel, { color: themeColors.textSecondary }]}>
          Halaman dalam Juz {juz.juz}
        </Text>

        {pages.map((page) => (
          <TouchableOpacity
            key={page.page}
            activeOpacity={0.75}
            onPress={() =>
              router.push({
                pathname: '/quran/page/[page]',
                params: { page: String(page.page) },
              })
            }
            accessibilityRole="button"
            accessibilityLabel={`Buka halaman ${page.page}`}
            style={[
              styles.pageCard,
              {
                backgroundColor: themeColors.card,
                borderColor: themeColors.border,
                shadowColor: themeColors.shadow,
              },
            ]}
          >
            <View
              style={[
                styles.pageBadge,
                {
                  backgroundColor: theme === 'dark' ? '#042F2E' : '#ECFDF5',
                  borderColor: theme === 'dark' ? 'rgba(52, 211, 153, 0.45)' : '#A7F3D0',
                },
              ]}
            >
              <Text style={[styles.pageBadgeLabel, { color: themeColors.textSecondary }]}>
                HAL
              </Text>
              <Text style={[styles.pageBadgeNumber, { color: themeColors.primary }]}>
                {page.page}
              </Text>
            </View>

            <View style={styles.pageBody}>
              <Text style={[styles.pageTitle, { color: themeColors.text }]}>
                {getPageSurahLabel(page)}
              </Text>
              <Text style={[styles.pageMeta, { color: themeColors.textSecondary }]}>
                Juz {page.juz.join('\u2013')}
              </Text>
            </View>

            <ChevronRight color={themeColors.textSecondary} size={16} />
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          onPress={() => router.push('/quran')}
          activeOpacity={0.7}
          style={styles.backLink}
          accessibilityRole="link"
          accessibilityLabel="Kembali ke daftar surah dan juz"
        >
          <ArrowLeft color={themeColors.primary} size={15} />
          <Text style={[styles.backLinkText, { color: themeColors.primary }]}>
            Kembali ke daftar juz
          </Text>
        </TouchableOpacity>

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
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  headerBadge: {
    width: 58,
    height: 58,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBadgeLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  headerBadgeNumber: {
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 24,
  },
  headerBody: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  headerMeta: {
    fontSize: 12,
  },
  headerArabic: {
    fontSize: 18,
    marginTop: 2,
    writingDirection: 'rtl',
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
  },
  startButtonText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: spacing.sm,
  },
  pageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    padding: spacing.sm + 2,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  pageBadge: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBadgeLabel: {
    fontSize: 7.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  pageBadgeNumber: {
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 17,
  },
  pageBody: {
    flex: 1,
    gap: 1,
  },
  pageTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  pageMeta: {
    fontSize: 11,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    marginTop: spacing.xs,
  },
  backLinkText: {
    fontSize: 12.5,
    fontWeight: '700',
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
