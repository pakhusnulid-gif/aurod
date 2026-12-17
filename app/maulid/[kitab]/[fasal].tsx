import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { AppShell } from '@/components/AppShell';
import { BottomNav } from '@/components/BottomNav';
import { Navbar } from '@/components/Navbar';
import { ReadingSettingsModal } from '@/components/ReadingSettingsModal';
import { Footer } from '@/components/Footer';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { getArabicFontFamily } from '@/constants/arabicFonts';
import {
  getMaulidKitab,
  kitabHasLatin,
  kitabHasTerjemah,
  type MaulidRow,
  type MaulidSection,
} from '@/constants/maulidData';
import {
  clearMaulidBookmark,
  getMaulidBookmark,
  getMaulidShowArabic,
  saveMaulidBookmark,
  saveMaulidShowArabic,
} from '@/utils/maulidStorage';

/** Render teks Arab; ornamen ۞ pemisah dua hemistich diwarnai emas. */
function ArabicText({
  text,
  fontFamily,
  fontSize,
  color,
  ornamentColor,
  align,
}: {
  text: string;
  fontFamily: string;
  fontSize: number;
  color: string;
  ornamentColor: string;
  align: 'center' | 'right';
}) {
  const parts = text.replace(/\u0640/g, '').split('۞');
  return (
    <Text
      style={{
        color,
        fontFamily,
        fontSize,
        lineHeight: Math.round(fontSize * 1.9),
        textAlign: align,
        writingDirection: 'rtl',
      }}
    >
      {parts.map((part, index) => (
        <React.Fragment key={index}>
          {index > 0 ? (
            <Text style={{ color: ornamentColor, fontSize: Math.round(fontSize * 0.72) }}>
              {' ۞ '}
            </Text>
          ) : null}
          {part.trim()}
        </React.Fragment>
      ))}
    </Text>
  );
}


/** Panjang tampak teks Arab (tanpa harakat/tatweel/spasi) untuk taksiran lebar. */
function visibleLength(text: string): number {
  return text.replace(/[\u0640\u064b-\u065f\u0670\s]/g, '').length;
}

/**
 * Pecah bait syair menjadi dua hemistich (shadr/'ajuz) bila ditandai
 * ornamen ۞ dan keduanya cukup pendek untuk kolom. Selain itu null
 * (tampil sebagai paragraf biasa).
 */
function splitHemistich(text: string): [string, string] | null {
  const parts = text.replace(/\u0640/g, '').split('۞');
  if (parts.length !== 2) return null;
  const [first, second] = [parts[0].trim(), parts[1].trim()];
  if (!first || !second) return null;
  if (Math.max(visibleLength(first), visibleLength(second)) > 34) return null;
  return [first, second];
}

/**
 * Bait syair dua kolom seperti kitab cetak: hemistich pertama di kolom
 * kanan, kedua di kolom kiri, garis pemisah vertikal tipis + ornamen ۞
 * emas di tengah. Ukuran huruf ditaksir agar tiap hemistich muat satu
 * baris di lebar kolom, diskalakan dari pengaturan aA (fontSize).
 */
function TwoColumnBait({
  first,
  second,
  fontFamily,
  baseFontSize,
  contentWidth,
  color,
  ornamentColor,
  dividerColor,
}: {
  first: string;
  second: string;
  fontFamily: string;
  baseFontSize: number;
  contentWidth: number;
  color: string;
  ornamentColor: string;
  dividerColor: string;
}) {
  const columnWidth = Math.max(80, (contentWidth - 21) / 2);
  const longest = Math.max(visibleLength(first), visibleLength(second), 1);
  const fitSize = Math.floor(columnWidth / (longest * 0.5));
  const fontSize = Math.max(14, Math.min(baseFontSize - 1, fitSize));
  const columnStyle = {
    flex: 1,
    color,
    fontFamily,
    fontSize,
    lineHeight: Math.round(fontSize * 1.85),
    textAlign: 'center' as const,
    writingDirection: 'rtl' as const,
  };
  return (
    <View style={styles.twoColumnRow}>
      <Text style={columnStyle}>{first}</Text>
      <View style={styles.columnDivider}>
        <View style={[styles.dividerLine, { backgroundColor: dividerColor }]} />
        <Text style={[styles.dividerOrnament, { color: ornamentColor }]}>۞</Text>
        <View style={[styles.dividerLine, { backgroundColor: dividerColor }]} />
      </View>
      <Text style={columnStyle}>{second}</Text>
    </View>
  );
}

export default function MaulidReadingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ kitab: string; fasal: string }>();
  const {
    theme,
    fontSize,
    arabicFont,
    showLatin,
    setShowLatin,
    showTranslation,
    setShowTranslation,
  } = useTheme();
  const { width } = useWindowDimensions();
  const themeColors = colors[theme];
  const arabicFontFamily = getArabicFontFamily(arabicFont, 'regular');
  const arabicFontBold = getArabicFontFamily(arabicFont, 'bold');
  const scrollViewRef = useRef<ScrollView>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showArabic, setShowArabic] = useState(true);
  const [bookmarked, setBookmarked] = useState(false);

  const kitab = getMaulidKitab(params.kitab);
  const fasalNumber = Number(params.fasal);
  const fasal =
    kitab && Number.isInteger(fasalNumber) ? kitab.fasal[fasalNumber - 1] : undefined;
  const hasLatin = kitab ? kitabHasLatin(kitab) : false;
  const hasTerjemah = kitab ? kitabHasTerjemah(kitab) : false;
  // Kitab Arab-saja: lapisan Arab tidak bisa dimatikan (tidak ada penggantinya).
  const arabicVisible = hasLatin || hasTerjemah ? showArabic : true;
  const latinVisible = hasLatin && showLatin;
  const terjemahVisible = hasTerjemah && showTranslation;

  useEffect(() => {
    getMaulidShowArabic().then(setShowArabic);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (kitab && fasal) {
        getMaulidBookmark().then((saved) => {
          if (active) {
            setBookmarked(Boolean(saved && saved.kitab === kitab.id && saved.fasal === fasal.number));
          }
        });
      }
      return () => {
        active = false;
      };
    }, [kitab, fasal])
  );

  useEffect(() => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
  }, [params.kitab, params.fasal]);

  if (!kitab || !fasal) {
    return (
      <AppShell maxWidth={680}>
        <Navbar title="Maulid" showBack />
        <View style={styles.emptyWrap}>
          <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>
            Fasal tidak ditemukan.
          </Text>
        </View>
        <BottomNav />
      </AppShell>
    );
  }

  const horizontalPad = width < 480 ? spacing.md : spacing.lg;
  const totalFasal = kitab.fasal.length;
  const prevFasal = fasal.number > 1 ? kitab.fasal[fasal.number - 2] : undefined;
  const nextFasal = fasal.number < totalFasal ? kitab.fasal[fasal.number] : undefined;

  const goToFasal = (target: number) => {
    router.replace({
      pathname: '/maulid/[kitab]/[fasal]',
      params: { kitab: kitab.id, fasal: String(target) },
    });
  };

  const toggleBookmark = async () => {
    if (bookmarked) {
      await clearMaulidBookmark();
      setBookmarked(false);
    } else {
      await saveMaulidBookmark(kitab.id, fasal.number);
      setBookmarked(true);
    }
  };

  const toggleArabic = () => {
    if (!hasLatin && !hasTerjemah) return;
    const next = !showArabic;
    setShowArabic(next);
    saveMaulidShowArabic(next);
  };

  const layers: {
    key: string;
    label: string;
    active: boolean;
    disabled: boolean;
    onPress: () => void;
  }[] = [
    {
      key: 'arab',
      label: 'Arab',
      active: arabicVisible,
      disabled: !hasLatin && !hasTerjemah,
      onPress: toggleArabic,
    },
    {
      key: 'latin',
      label: 'Latin',
      active: latinVisible,
      disabled: !hasLatin,
      onPress: () => setShowLatin(!showLatin),
    },
    {
      key: 'terjemah',
      label: 'Terjemah',
      active: terjemahVisible,
      disabled: !hasTerjemah,
      onPress: () => setShowTranslation(!showTranslation),
    },
  ];

  const renderRow = (row: MaulidRow, section: MaulidSection, key: string, paired?: MaulidRow) => {
    const isClosing = section.type === 'closing';
    // Bait pendek (termasuk Mahallul Qiyam Barzanji/Syaraful Anam yang
    // bertipe rawi di data) rata tengah; prosa panjang rata kanan.
    const align = row.a.length > 140 && !isClosing ? 'right' : 'center';
    const hemistich = paired
      ? ([row.a.trim(), paired.a.trim()] as [string, string])
      : splitHemistich(row.a);
    const contentWidth = Math.min(width, 680) - horizontalPad * 2 - 4;
    return (
      <View
        key={key}
        style={[
          styles.bait,
          hemistich ? styles.baitTwoColumn : null,
          { borderBottomColor: themeColors.border },
        ]}
      >
        {arabicVisible ? (
          hemistich ? (
            <TwoColumnBait
              first={hemistich[0]}
              second={hemistich[1]}
              fontFamily={arabicFontFamily}
              baseFontSize={fontSize}
              contentWidth={contentWidth}
              color={themeColors.text}
              ornamentColor={themeColors.accentGold}
              dividerColor={themeColors.border}
            />
          ) : (
            <ArabicText
              text={row.a}
              fontFamily={arabicFontFamily}
              fontSize={isClosing ? Math.max(18, fontSize - 2) : fontSize}
              color={isClosing ? themeColors.accentGold : themeColors.text}
              ornamentColor={themeColors.accentGold}
              align={align}
            />
          )
        ) : null}
        {latinVisible && (row.l || paired?.l) ? (
          <Text
            style={[
              styles.latin,
              { color: theme === 'dark' ? '#A7F3D0' : themeColors.primary },
            ]}
          >
            {[row.l, paired?.l].filter(Boolean).join(' · ').replace(/۞/g, '·')}
          </Text>
        ) : null}
        {terjemahVisible && (row.t || paired?.t) ? (
          <Text style={[styles.terjemah, { color: themeColors.textSecondary }]}>{[row.t, paired?.t].filter(Boolean).join(' ')}</Text>
        ) : null}
      </View>
    );
  };

  return (
    <AppShell maxWidth={680}>
      <Navbar
        title={kitab.name}
        showBack
        showBookmark
        bookmarked={bookmarked}
        onToggleBookmark={toggleBookmark}
        showReadingSettings
        onOpenReadingSettings={() => setSettingsOpen(true)}
      />

      <View
        style={[
          styles.headerBlock,
          {
            backgroundColor: themeColors.background,
            borderBottomColor: themeColors.border,
            paddingHorizontal: horizontalPad,
          },
        ]}
      >
        <Text style={[styles.counter, { color: themeColors.textSecondary }]}>
          Fasal {fasal.number} dari {totalFasal}
        </Text>
        <View style={styles.titleRow}>
          <TouchableOpacity
            onPress={() => prevFasal && goToFasal(prevFasal.number)}
            disabled={!prevFasal}
            style={[styles.chevronButton, !prevFasal && styles.chevronDisabled]}
            accessibilityRole="button"
            accessibilityLabel={
              prevFasal ? `Fasal sebelumnya: ${prevFasal.title}` : 'Tidak ada fasal sebelumnya'
            }
            accessibilityState={{ disabled: !prevFasal }}
          >
            <ChevronLeft color={themeColors.primary} size={26} />
          </TouchableOpacity>
          <Text
            style={[styles.fasalTitle, { color: themeColors.text }]}
            numberOfLines={2}
          >
            {fasal.title}
          </Text>
          <TouchableOpacity
            onPress={() => nextFasal && goToFasal(nextFasal.number)}
            disabled={!nextFasal}
            style={[styles.chevronButton, !nextFasal && styles.chevronDisabled]}
            accessibilityRole="button"
            accessibilityLabel={
              nextFasal ? `Fasal berikutnya: ${nextFasal.title}` : 'Tidak ada fasal berikutnya'
            }
            accessibilityState={{ disabled: !nextFasal }}
          >
            <ChevronRight color={themeColors.primary} size={26} />
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.toggleGroup,
            { backgroundColor: themeColors.surface, borderColor: themeColors.border },
          ]}
        >
          {layers.map((layer) => (
            <TouchableOpacity
              key={layer.key}
              onPress={layer.onPress}
              disabled={layer.disabled}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`Tampilkan ${layer.label}`}
              accessibilityState={{ selected: layer.active, disabled: layer.disabled }}
              style={[
                styles.toggleButton,
                layer.active && { backgroundColor: themeColors.primary },
                layer.disabled && styles.toggleDisabled,
              ]}
            >
              <Text
                style={[
                  styles.toggleLabel,
                  {
                    color: layer.active ? themeColors.onPrimary : themeColors.textSecondary,
                  },
                ]}
              >
                {layer.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {!hasLatin && !hasTerjemah ? (
          <Text style={[styles.arabOnlyNote, { color: themeColors.textSecondary }]}>
            Kitab ini baru tersedia teks Arabnya.
          </Text>
        ) : null}
      </View>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPad }]}
        showsVerticalScrollIndicator={false}
      >
        <Text
          style={[
            styles.kitabArabicName,
            {
              color: themeColors.accentGold,
              fontFamily: arabicFontBold,
              fontSize: fontSize + 4,
              lineHeight: Math.round((fontSize + 4) * 1.7),
            },
          ]}
        >
          {kitab.arabicName}
        </Text>
        {fasal.arabicTitle ? (
          <Text
            style={[
              styles.fasalArabicTitle,
              {
                color: themeColors.textSecondary,
                fontFamily: arabicFontFamily,
                fontSize: Math.max(17, fontSize - 4),
                lineHeight: Math.round(Math.max(17, fontSize - 4) * 1.8),
              },
            ]}
          >
            {fasal.arabicTitle}
          </Text>
        ) : null}

        {!arabicVisible && !latinVisible && !terjemahVisible ? (
          <Text style={[styles.noLayer, { color: themeColors.textSecondary }]}>
            Semua lapisan teks disembunyikan. Aktifkan Arab, Latin, atau Terjemah di atas.
          </Text>
        ) : (
          fasal.sections.map((section, sectionIndex) => (
            <View key={sectionIndex}>
              {section.name ? (
                <Text
                  style={[
                    styles.sectionName,
                    {
                      color: themeColors.primary,
                      fontFamily: arabicFontBold,
                      fontSize: Math.max(18, fontSize - 2),
                      lineHeight: Math.round(Math.max(18, fontSize - 2) * 1.8),
                    },
                  ]}
                >
                  {section.name}
                </Text>
              ) : null}
              {(() => {
                const rendered: React.ReactNode[] = [];
                for (let i = 0; i < section.rows.length; i += 1) {
                  const row = section.rows[i];
                  const next = section.rows[i + 1];
                  const pairable = (r?: MaulidRow) =>
                    Boolean(
                      r &&
                        !r.a.includes('۞') &&
                        visibleLength(r.a) <= 20
                    );
                  if (fasal.mahallulQiyam && pairable(row) && pairable(next)) {
                    rendered.push(
                      renderRow(row, section, `${sectionIndex}-${i}`, next)
                    );
                    i += 1;
                  } else {
                    rendered.push(renderRow(row, section, `${sectionIndex}-${i}`));
                  }
                }
                return rendered;
              })()}
            </View>
          ))
        )}

        <View style={styles.prevNextRow}>
          <TouchableOpacity
            onPress={() => prevFasal && goToFasal(prevFasal.number)}
            disabled={!prevFasal}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={
              prevFasal ? `Fasal sebelumnya: ${prevFasal.title}` : 'Tidak ada fasal sebelumnya'
            }
            accessibilityState={{ disabled: !prevFasal }}
            style={[
              styles.prevNextButton,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
              !prevFasal && styles.chevronDisabled,
            ]}
          >
            <ChevronLeft color={themeColors.text} size={18} />
            <Text style={[styles.prevNextText, { color: themeColors.text }]}>Sebelumnya</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => nextFasal && goToFasal(nextFasal.number)}
            disabled={!nextFasal}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={
              nextFasal ? `Fasal berikutnya: ${nextFasal.title}` : 'Tidak ada fasal berikutnya'
            }
            accessibilityState={{ disabled: !nextFasal }}
            style={[
              styles.prevNextButton,
              styles.nextButton,
              { backgroundColor: themeColors.primary, borderColor: themeColors.primary },
              !nextFasal && styles.chevronDisabled,
            ]}
          >
            <Text style={[styles.prevNextText, { color: themeColors.onPrimary }]}>
              Fasal Berikutnya
            </Text>
            <ChevronRight color={themeColors.onPrimary} size={18} />
          </TouchableOpacity>
        </View>

        <Footer />
      </ScrollView>

      <BottomNav />

      <ReadingSettingsModal
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        showTranslationOption={hasTerjemah}
        showLatinOption={hasLatin}
      />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    borderBottomWidth: 1,
    paddingTop: spacing.sm + 2,
    paddingBottom: spacing.sm + 2,
  },
  counter: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  chevronButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronDisabled: {
    opacity: 0.25,
  },
  fasalTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17.5,
    fontWeight: '800',
    lineHeight: 23,
  },
  toggleGroup: {
    flexDirection: 'row',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: 3,
    gap: 4,
    marginTop: spacing.sm,
  },
  toggleButton: {
    flex: 1,
    minHeight: 38,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleDisabled: {
    opacity: 0.4,
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  arabOnlyNote: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: spacing.xs + 2,
  },
  content: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  kitabArabicName: {
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: spacing.xs,
  },
  fasalArabicTitle: {
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: spacing.sm,
  },
  sectionName: {
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  bait: {
    paddingVertical: spacing.md - 2,
    paddingHorizontal: 2,
    borderBottomWidth: 1,
  },
  baitTwoColumn: {
    paddingVertical: spacing.sm + 2,
  },
  twoColumnRow: {
    flexDirection: 'row-reverse',
    alignItems: 'stretch',
  },
  columnDivider: {
    width: 21,
    alignItems: 'center',
  },
  dividerLine: {
    flex: 1,
    width: 1,
    opacity: 0.7,
  },
  dividerOrnament: {
    fontSize: 13,
    lineHeight: 18,
    paddingVertical: 1,
  },
  latin: {
    textAlign: 'center',
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 21,
    marginTop: 6,
  },
  terjemah: {
    textAlign: 'center',
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 5,
  },
  noLayer: {
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.xl,
  },
  prevNextRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
    marginTop: spacing.lg,
  },
  prevNextButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 50,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
  },
  nextButton: {
    flex: 1.2,
  },
  prevNextText: {
    fontSize: 14,
    fontWeight: '700',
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
