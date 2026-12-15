import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookMarked, Repeat } from 'lucide-react-native';
import { QuranNavIcon } from '@/components/MenuColoredIcons';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';

export type BottomNavKey = 'quran' | 'yasin' | 'aurod';

interface NavItem {
  key: BottomNavKey;
  label: string;
  route: '/quran' | '/yasin' | '/aurod';
  Icon: React.ComponentType<{ size?: number; color?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'quran', label: "Al-Qur'an", route: '/quran', Icon: QuranNavIcon },
  { key: 'yasin', label: 'Yasin Fadhilah', route: '/yasin', Icon: BookMarked },
  { key: 'aurod', label: 'Aurod', route: '/aurod', Icon: Repeat },
];

interface BottomNavProps {
  active?: BottomNavKey | null;
}

export function BottomNav({ active = null }: BottomNavProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const themeColors = colors[theme];

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: themeColors.surface,
          borderTopColor: themeColors.border,
          paddingBottom: Math.max(insets.bottom, spacing.xs),
        },
      ]}
    >
      {NAV_ITEMS.map((item) => {
        const isActive = item.key === active;
        const tint = isActive ? themeColors.primary : themeColors.textSecondary;

        return (
          <TouchableOpacity
            key={item.key}
            style={styles.item}
            onPress={() => router.navigate(item.route)}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={item.label}
          >
            <View
              style={[
                styles.iconWrap,
                isActive && {
                  backgroundColor:
                    theme === 'dark' ? 'rgba(52, 211, 153, 0.14)' : '#ECFDF5',
                },
              ]}
            >
              <item.Icon color={tint} size={21} />
            </View>
            <Text
              style={[
                styles.label,
                { color: tint },
                isActive && styles.labelActive,
              ]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: spacing.xs + 2,
    paddingHorizontal: spacing.sm,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 2,
  },
  iconWrap: {
    minWidth: 42,
    height: 28,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 10.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  labelActive: {
    fontWeight: '800',
  },
});
