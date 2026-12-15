import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  type LayoutChangeEvent,
} from 'react-native';
import { MoreVertical } from 'lucide-react-native';
import { AyahMarker } from '@/components/AyahMarker';
import { useTheme, useReadingFontSizes } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { getArabicFontFamily } from '@/constants/arabicFonts';
import type { QuranAyah } from '@/constants/quran';

interface QuranAyahCardProps {
  ayah: QuranAyah;
  bookmarked?: boolean;
  onOpenActions?: (ayah: QuranAyah) => void;
  onLayout?: (event: LayoutChangeEvent) => void;
}

export const QuranAyahCard: React.FC<QuranAyahCardProps> = React.memo(function QuranAyahCard({
  ayah,
  bookmarked = false,
  onOpenActions,
  onLayout,
}) {
  const handleOpenActions = onOpenActions ? () => onOpenActions(ayah) : undefined;
  const { theme, fontSize, arabicFont, showTranslation, showLatin } = useTheme();
  const themeColors = colors[theme];
  const arabicFontRegular = getArabicFontFamily(arabicFont, 'regular');

  const {
    arabicFontSize,
    arabicLineHeight,
    translationFontSize: translationSize,
    translationLineHeight,
  } = useReadingFontSizes();
  const markerSize = Math.max(38, Math.min(52, Math.round(arabicFontSize * 1.25)));
  const latinSize = Math.max(13, fontSize - 5);
  const footnoteSize = Math.max(12, translationSize - 2);
  const markerColor = theme === 'dark' ? '#C5A880' : '#A27B36';

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.container,
        {
          borderBottomColor:
            theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
        },
        bookmarked && {
          backgroundColor: theme === 'dark' ? 'rgba(52, 211, 153, 0.08)' : '#F0FDFA',
        },
      ]}
    >
      <View style={styles.arabicRow}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleOpenActions}
          activeOpacity={0.6}
          accessibilityRole="button"
          accessibilityLabel={`Aksi ayat ${ayah.a}`}
        >
          <MoreVertical color={themeColors.textSecondary} size={18} />
        </TouchableOpacity>

        <Pressable
          onPress={handleOpenActions}
          style={styles.arabicContent}
          accessibilityRole="button"
          accessibilityHint="Ketuk untuk membuka terjemahan, bookmark, dan tandai bacaan"
        >
          <Text
            style={[
              styles.arabicText,
              {
                color: themeColors.text,
                fontFamily: arabicFontRegular,
                fontSize: arabicFontSize,
                lineHeight: arabicLineHeight,
              },
            ]}
          >
            {ayah.ar}
            {'  '}
            <AyahMarker
              number={ayah.a}
              size={markerSize}
              color={markerColor}
              textColor={themeColors.text}
            />
          </Text>
        </Pressable>
      </View>

      {showLatin && ayah.lt ? (
        <Text
          style={[
            styles.latin,
            {
              color: themeColors.textSecondary,
              fontSize: latinSize,
              lineHeight: Math.round(latinSize * 1.5),
            },
          ]}
        >
          {ayah.lt}
        </Text>
      ) : null}

      {showTranslation && ayah.tr ? (
        <Text
          style={[
            styles.translation,
            {
              color: themeColors.text,
              fontSize: translationSize,
              lineHeight: translationLineHeight,
            },
          ]}
        >
          {ayah.tr}
        </Text>
      ) : null}

      {showTranslation && ayah.fn ? (
        <View
          style={[
            styles.footnote,
            {
              backgroundColor: themeColors.calloutBg,
              borderColor: themeColors.calloutBorder,
            },
          ]}
        >
          <Text
            style={[
              styles.footnoteText,
              {
                color: themeColors.calloutText,
                fontSize: footnoteSize,
                lineHeight: Math.round(footnoteSize * 1.5),
              },
            ]}
          >
            {ayah.fn}
          </Text>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  arabicRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  actionButton: {
    width: 34,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 4,
  },
  arabicContent: {
    flex: 1,
  },
  arabicText: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  latin: {
    marginTop: spacing.xs + 2,
    fontStyle: 'italic',
    writingDirection: 'ltr',
  },
  translation: {
    marginTop: spacing.xs,
    writingDirection: 'ltr',
  },
  footnote: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  footnoteText: {
    fontWeight: '500',
  },
});
