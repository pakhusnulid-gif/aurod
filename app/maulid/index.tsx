import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Bookmark, ChevronRight } from 'lucide-react-native';
import { AppShell } from '@/components/AppShell';
import { BottomNav } from '@/components/BottomNav';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { getArabicFontFamily } from '@/constants/arabicFonts';
import { MAULID_KITAB, getMaulidKitab } from '@/constants/maulidData';
import { getMaulidBookmark, type MaulidBookmark } from '@/utils/maulidStorage';

export default function MaulidKitabListScreen() {
  const router = useRouter();
  const { theme, arabicFont } = useTheme();
  const { width } = useWindowDimensions();
  const themeColors = colors[theme];
  const arabicFontFamily = getArabicFontFamily(arabicFont, 'bold');
  const [bookmark, setBookmark] = useState<MaulidBookmark | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMaulidBookmark().then((saved) => {
        if (active) setBookmark(saved);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const horizontalPad = width < 480 ? spacing.md : spacing.lg;
  const bookmarkKitab = bookmark ? getMaulidKitab(bookmark.kitab) : undefined;
  const bookmarkFasal =
    bookmark && bookmarkKitab ? bookmarkKitab.fasal[bookmark.fasal - 1] : undefined;

  return (
    <AppShell maxWidth={680}>
      <Navbar title="Maulid" subtitle="5 kitab · dibaca offline" showBack />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPad }]}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[themeColors.heroGradientStart, themeColors.heroGradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <Text style={[styles.heroTitle, { color: themeColors.heroText }]}>Kitab Maulid</Text>
          <Text style={[styles.heroSub, { color: themeColors.heroSubtext }]}>
            Diba&apos;, Simthud Durar, Burdah, Barzanji, dan Syaraful Anam dalam satu menu.
          </Text>
        </LinearGradient>

        {bookmark && bookmarkKitab && bookmarkFasal ? (
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: '/maulid/[kitab]/[fasal]',
                params: { kitab: bookmark.kitab, fasal: String(bookmark.fasal) },
              })
            }
            activeOpacity={0.78}
            accessibilityRole="button"
            accessibilityLabel={`Lanjutkan bookmark ${bookmarkKitab.name} fasal ${bookmark.fasal}`}
            style={[
              styles.bookmarkCard,
              {
                backgroundColor: themeColors.calloutBg,
                borderColor: themeColors.calloutBorder,
              },
            ]}
          >
            <Bookmark color={themeColors.primary} size={19} />
            <View style={styles.bookmarkBody}>
              <Text style={[styles.bookmarkLabel, { color: themeColors.calloutText }]}>
                Terakhir ditandai
              </Text>
              <Text style={[styles.bookmarkTitle, { color: themeColors.text }]} numberOfLines={1}>
                {bookmarkKitab.name} · Fasal {bookmark.fasal}: {bookmarkFasal.title}
              </Text>
            </View>
            <ChevronRight color={themeColors.primary} size={18} />
          </TouchableOpacity>
        ) : null}

        {MAULID_KITAB.map((kitab) => {
          const lengkap = kitab.badge === 'LENGKAP';
          return (
            <TouchableOpacity
              key={kitab.id}
              onPress={() =>
                router.push({ pathname: '/maulid/[kitab]', params: { kitab: kitab.id } })
              }
              activeOpacity={0.78}
              accessibilityRole="button"
              accessibilityLabel={`${kitab.name}, ${kitab.fasal.length} fasal`}
              style={[
                styles.kitabCard,
                { backgroundColor: themeColors.card, borderColor: themeColors.border },
              ]}
            >
              <View style={[styles.letterBadge, { backgroundColor: themeColors.surface }]}>
                <Text
                  style={[
                    styles.letter,
                    { color: themeColors.accentGold, fontFamily: arabicFontFamily },
                  ]}
                >
                  {kitab.letter}
                </Text>
              </View>
              <View style={styles.kitabBody}>
                <Text style={[styles.kitabName, { color: themeColors.text }]}>{kitab.name}</Text>
                <Text
                  style={[styles.kitabSub, { color: themeColors.textSecondary }]}
                  numberOfLines={2}
                >
                  {kitab.author} · {kitab.fasal.length} fasal
                </Text>
              </View>
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: lengkap
                      ? themeColors.badgeSuccessBg
                      : themeColors.badgeWarningBg,
                    borderColor: lengkap
                      ? themeColors.badgeSuccessBorder
                      : themeColors.badgeWarningBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    {
                      color: lengkap
                        ? themeColors.badgeSuccessText
                        : themeColors.badgeWarningText,
                    },
                  ]}
                >
                  {kitab.badge}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}

        <Text style={[styles.sourceNote, { color: themeColors.textSecondary }]}>
          Sumber teks: Diba&apos;, Simthud Durar & Burdah dari NU Online via sholawat-json;
          Barzanji teks Arab dari salawat.com; Syaraful Anam teks Arab dari PDF Ummu Zahwah
          (2014). Badge LENGKAP = Arab, latin & terjemah; ARAB = teks Arab saja. Teks belum
          ditashih ke kitab cetak.
        </Text>

        <Footer />
      </ScrollView>

      <BottomNav />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.sm + 2,
  },
  hero: {
    borderRadius: borderRadius.xl,
    padding: spacing.md + 2,
    marginBottom: spacing.xs,
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: '800',
  },
  heroSub: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  bookmarkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.sm + 4,
    minHeight: 58,
  },
  bookmarkBody: {
    flex: 1,
    gap: 1,
  },
  bookmarkLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  bookmarkTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  kitabCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.sm + 4,
    minHeight: 76,
  },
  letterBadge: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontSize: 25,
    lineHeight: 34,
  },
  kitabBody: {
    flex: 1,
    gap: 2,
  },
  kitabName: {
    fontSize: 16,
    fontWeight: '700',
  },
  kitabSub: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  badge: {
    borderRadius: borderRadius.full,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  sourceNote: {
    fontSize: 11.5,
    lineHeight: 17,
    marginTop: spacing.sm,
    paddingHorizontal: 2,
  },
});
