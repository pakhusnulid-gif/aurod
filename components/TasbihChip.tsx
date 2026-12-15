import React from 'react';
import { Text, StyleSheet, TouchableOpacity, type StyleProp, type ViewStyle } from 'react-native';
import { Repeat } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';

interface TasbihChipProps {
  label: string;
  target: number;
  onPress: (label: string, target: number) => void;
  style?: StyleProp<ViewStyle>;
}

/** Chip "Tasbih Nx" yang membuka penghitung dzikir untuk bacaan terkait. */
export function TasbihChip({ label, target, onPress, style }: TasbihChipProps) {
  const { theme } = useTheme();
  const themeColors = colors[theme];

  return (
    <TouchableOpacity
      onPress={() => onPress(label, target)}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={`Buka penghitung tasbih ${target} kali untuk ${label}`}
      style={[
        styles.chip,
        {
          backgroundColor: themeColors.badgeSuccessBg,
          borderColor: themeColors.badgeSuccessBorder,
        },
        style,
      ]}
    >
      <Repeat color={themeColors.badgeSuccessText} size={14} />
      <Text style={[styles.text, { color: themeColors.badgeSuccessText }]}>
        Tasbih {target}x
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    marginTop: spacing.xs + 2,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});
