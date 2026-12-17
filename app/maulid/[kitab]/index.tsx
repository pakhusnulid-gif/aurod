import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Bookmark, ChevronRight, Search } from 'lucide-react-native';
import { AppShell } from '@/components/AppShell';
import { BottomNav } from '@/components/BottomNav';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { getArabicFontFamily } from '@/constants/arabicFonts';
import { getMaulidKitab } from '@/constants/maulidData';
import { getMaulidBookmark, type MaulidBookmark } from '@/utils/maulidStorage';

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[‘’`]/g, "'");
}

export default function MaulidFasalListScreen() {
  const router = useRouter();
  const { kitab: kitabId } = useLocalSearchParams<{ kitab: string }>();
  const { theme, arabicFont } = useTheme();
  const { width } = useWindowDimensions();
  const themeColors = colors[theme];
  const arabicFontFamily = getArabicFontFamily(arabicFont, 'regular');
  const [query, setQuery] = useState('');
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

  const kitab = getMaulidKitab(kitabId);
  const horizontalPad = width < 480 ? spacing.md : spacing.lg;

  const visibleFasal = useMemo(() => {
    if (!kitab) return [];
    const q = normalize(query.trim());
    if (!q) return kitab.fasal;
    return kitab.fasal.filter((fasal) =>
      normalize(`${fasal.number} ${fasal.title} ${fasal.arabicTitle ?? ''}`).includes(q)
    );
  }, [kitab, query]);

  if (!kitab) {
    return (
      <AppShell maxWidth={680}>
        <Navbar title="Maulid" showBack />
        <View style={styles.emptyWrap}>
          <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>
            Kitab tidak ditemukan.
          </Text>
        </View>
        <BottomNav />
      </AppShell>
    );
  }

  return (
    <AppShell maxWidth={680}>
      <Navbar
        title={kitab.name}
        subtitle={`${kitab.author} · ${kitab.fasal.length} fasal`}
        showBack
      />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPad }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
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
            placeholder="Cari fasal…"
            placeholderTextColor={themeColors.textSecondary}
            style={[styles.searchInput, { color: themeColors.text }]}
            accessibilityLabel="Cari fasal"
            returnKeyType="search"
          />
        </View>

        {visibleFasal.map((fasal) => {
          const isQiyam = Boolean(fasal.mahallulQiyam);
          const isBookmarked = bookmark?.kitab === kitab.id && bookmark.fasal === fasal.number;
          return (
            <TouchableOpacity
              key={fasal.number}
              onPress={() =>
                router.push({
                  pathname: '/maulid/[kitab]/[fasal]',
                  params: { kitab: kitab.id, fasal: String(fasal.number) },
                })
              }
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={`Fasal ${fasal.number}: ${fasal.title}`}
              style={[
                styles.fasalRow,
                isQiyam
                  ? [
                      styles.qiyamRow,
                      {
                        backgroundColor:
                          theme === 'dark' ? '#1D1A10' : themeColors.badgeWarningBg,
                        borderColor: themeColors.accentGold,
                      },
                    ]
                  : { borderBottomColor: themeColors.border },
              ]}
            >
              <Text
                style={[
                  styles.fasalNumber,
                  { color: isQiyam ? themeColors.accentGold : themeColors.primary },
                ]}
              >
                {fasal.number}
              </Text>
              <View style={styles.fasalBody}>
                <Text
                  style={[styles.fasalTitle, { color: themeColors.text }]}
                  numberOfLines={2}
                >
                  {fasal.title}
                </Text>
                {fasal.arabicTitle ? (
                  <Text
                    style={[
                      styles.fasalArabicTitle,
                      { color: themeColors.textSecondary, fontFamily: arabicFontFamily },
                    ]}
                    numberOfLines={1}
                  >
                    {fasal.arabicTitle}
                  </Text>
                ) : null}
              </View>
              {isBookmarked ? <Bookmark color={themeColors.accentGold} size={17} /> : null}
              <ChevronRight color={themeColors.textSecondary} size={18} />
            </TouchableOpacity>
          );
        })}

        {visibleFasal.length === 0 ? (
          <Text style={[styles.noResult, { color: themeColors.textSecondary }]}>
            Tidak ada fasal yang cocok dengan “{query}”.
          </Text>
        ) : null}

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
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    minHeight: 50,
    marginBottom: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: spacing.sm + 2,
    outlineStyle: 'none' as never,
  },
  fasalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingVertical: spacing.md - 2,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    minHeight: 58,
  },
  qiyamRow: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.sm + 4,
    marginVertical: spacing.xs + 2,
  },
  fasalNumber: {
    width: 32,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '900',
  },
  fasalBody: {
    flex: 1,
    gap: 1,
  },
  fasalTitle: {
    fontSize: 15.5,
    fontWeight: '600',
    lineHeight: 21,
  },
  fasalArabicTitle: {
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'left',
  },
  noResult: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  emptyText: {
    fontSize: 15,
  },
});
