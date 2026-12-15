import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';

interface PrevNextNavProps {
  prevValue: string;
  nextValue: string;
  onPrev: () => void;
  onNext: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  prevLabel?: string;
  nextLabel?: string;
  prevAccessibilityLabel?: string;
  nextAccessibilityLabel?: string;
}

/** Baris navigasi sebelum/sesudah (surah atau halaman) di kaki layar Quran. */
export function PrevNextNav({
  prevValue,
  nextValue,
  onPrev,
  onNext,
  prevDisabled = false,
  nextDisabled = false,
  prevLabel,
  nextLabel,
  prevAccessibilityLabel = 'Sebelumnya',
  nextAccessibilityLabel = 'Berikutnya',
}: PrevNextNavProps) {
  const { theme } = useTheme();
  const themeColors = colors[theme];

  return (
    <View style={styles.row}>
      <TouchableOpacity
        activeOpacity={0.75}
        disabled={prevDisabled}
        onPress={onPrev}
        style={[
          styles.button,
          { backgroundColor: themeColors.card, borderColor: themeColors.border },
          prevDisabled && styles.disabled,
        ]}
        accessibilityRole="button"
        accessibilityLabel={prevAccessibilityLabel}
      >
        <ChevronLeft color={themeColors.textSecondary} size={17} />
        {prevLabel ? (
          <View style={styles.textWrap}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>{prevLabel}</Text>
            <Text style={[styles.value, { color: themeColors.textSecondary }]}>{prevValue}</Text>
          </View>
        ) : (
          <Text style={[styles.value, { color: themeColors.textSecondary }]} numberOfLines={1}>
            {prevValue}
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.75}
        disabled={nextDisabled}
        onPress={onNext}
        style={[
          styles.button,
          { backgroundColor: themeColors.card, borderColor: themeColors.border },
          nextDisabled && styles.disabled,
        ]}
        accessibilityRole="button"
        accessibilityLabel={nextAccessibilityLabel}
      >
        {nextLabel ? (
          <View style={[styles.textWrap, styles.textWrapRight]}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>{nextLabel}</Text>
            <Text style={[styles.value, { color: themeColors.textSecondary }]}>{nextValue}</Text>
          </View>
        ) : (
          <Text style={[styles.value, { color: themeColors.textSecondary }]} numberOfLines={1}>
            {nextValue}
          </Text>
        )}
        <ChevronRight color={themeColors.textSecondary} size={17} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  disabled: {
    opacity: 0.45,
  },
  textWrap: {
    flex: 1,
  },
  textWrapRight: {
    alignItems: 'flex-end',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
  value: {
    fontSize: 13,
    fontWeight: '600',
  },
});
