import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  Copy,
  X,
} from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { getArabicFontFamily } from '@/constants/arabicFonts';
import { SURAH_BY_ID, type QuranAyah } from '@/constants/quran';
import { getSurahName } from '@/utils/quranHelpers';
import { saveLastRead } from '@/utils/quranStorage';

interface QuranAyahSheetProps {
  ayah: QuranAyah | null;
  bookmarked?: boolean;
  mode?: 'surah' | 'page';
  onToggleBookmark: () => void;
  onClose: () => void;
}

export function QuranAyahSheet({
  ayah,
  bookmarked = false,
  mode = 'surah',
  onToggleBookmark,
  onClose,
}: QuranAyahSheetProps) {
  const { theme, fontSize, arabicFont } = useTheme();
  const insets = useSafeAreaInsets();
  const themeColors = colors[theme];
  const arabicFontRegular = getArabicFontFamily(arabicFont, 'regular');
  const [showDetail, setShowDetail] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setShowDetail(false);
    setCopied(false);
  }, [ayah?.s, ayah?.a]);

  if (!ayah) return null;

  const surahMeta = SURAH_BY_ID[ayah.s];
  const surahName = surahMeta?.latin || getSurahName(ayah.s);
  const arabicSize = Math.max(20, fontSize - 2);

  const handleShare = () => {
    const text = `${ayah.ar}\n\n(QS. ${surahName}: ${ayah.a})`;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard
        .writeText(text)
        .then(() => setCopied(true))
        .catch(() => {});
      return;
    }
    Share.share({ message: text }).catch(() => {});
  };

  const handleMarkLastRead = () => {
    saveLastRead({
      surah: ayah.s,
      ayah: ayah.a,
      page: ayah.pg,
      juz: ayah.jz,
      mode,
    }).catch(() => {});
    onClose();
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.sheet,
            {
              backgroundColor: themeColors.card,
              borderColor: themeColors.border,
              paddingBottom: Math.max(insets.bottom, spacing.md),
            },
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: themeColors.border }]} />

          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: themeColors.text }]} numberOfLines={1}>
                QS. {surahName}: Ayat {ayah.a}
              </Text>
              <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
                Juz {ayah.jz} · Halaman {ayah.pg}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Tutup aksi ayat"
            >
              <X color={themeColors.textSecondary} size={20} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.body}>
            <Text
              style={[
                styles.arabic,
                {
                  color: themeColors.text,
                  fontFamily: arabicFontRegular,
                  fontSize: arabicSize,
                  lineHeight: Math.round(arabicSize * 1.9),
                },
              ]}
            >
              {ayah.ar}
            </Text>

            {showDetail && (
              <View
                style={[
                  styles.detailBox,
                  { backgroundColor: themeColors.surface, borderColor: themeColors.border },
                ]}
              >
                {ayah.lt ? (
                  <Text style={[styles.latin, { color: themeColors.textSecondary }]}>
                    {ayah.lt}
                  </Text>
                ) : null}
                {ayah.tr ? (
                  <Text style={[styles.translation, { color: themeColors.text }]}>
                    {ayah.tr}
                  </Text>
                ) : null}
                {ayah.fn ? (
                  <Text style={[styles.footnote, { color: themeColors.calloutText }]}>
                    {ayah.fn}
                  </Text>
                ) : null}
              </View>
            )}

            <TouchableOpacity
              onPress={() => setShowDetail((prev) => !prev)}
              style={[styles.row, { borderTopColor: themeColors.border }]}
              accessibilityRole="button"
              accessibilityState={{ expanded: showDetail }}
            >
              {showDetail ? (
                <ChevronUp color={themeColors.textSecondary} size={19} />
              ) : (
                <ChevronDown color={themeColors.textSecondary} size={19} />
              )}
              <Text style={[styles.rowLabel, { color: themeColors.text }]}>
                {showDetail ? 'Sembunyikan Terjemah' : 'Lihat Terjemah & Catatan'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleMarkLastRead}
              style={[styles.row, { borderTopColor: themeColors.border }]}
              accessibilityRole="button"
            >
              <Bookmark color={themeColors.primary} size={19} />
              <Text style={[styles.rowLabel, { color: themeColors.text }]}>
                Tandai Terakhir Dibaca
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onToggleBookmark}
              style={[styles.row, { borderTopColor: themeColors.border }]}
              accessibilityRole="button"
            >
              <BookmarkCheck
                color={bookmarked ? themeColors.primary : themeColors.textSecondary}
                size={19}
              />
              <Text style={[styles.rowLabel, { color: themeColors.text }]}>
                {bookmarked ? 'Hapus dari Bookmark' : 'Simpan ke Bookmark'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleShare}
              style={[styles.row, { borderTopColor: themeColors.border }]}
              accessibilityRole="button"
            >
              <Copy color={themeColors.textSecondary} size={19} />
              <Text style={[styles.rowLabel, { color: themeColors.text }]}>
                {copied ? 'Tersalin' : Platform.OS === 'web' ? 'Salin Ayat' : 'Bagikan Ayat'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.55)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '86%',
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: spacing.md + 4,
    paddingTop: spacing.sm,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11.5,
  },
  closeBtn: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flexGrow: 0,
  },
  arabic: {
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  detailBox: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.sm + 2,
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  latin: {
    fontStyle: 'italic',
    fontSize: 12.5,
    lineHeight: 19,
    writingDirection: 'ltr',
  },
  translation: {
    fontSize: 13.5,
    lineHeight: 21,
    writingDirection: 'ltr',
  },
  footnote: {
    fontSize: 12,
    lineHeight: 18,
    writingDirection: 'ltr',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    minHeight: 52,
    borderTopWidth: 1,
  },
  rowLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    writingDirection: 'ltr',
  },
});
