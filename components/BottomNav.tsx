import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  type ImageSourcePropType,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { House } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';

// Ikon webp baru (256px). Beranda belum ada webp-nya — tetap lucide House.
const QURAN_ICON = require('@/assets/icon/al-quran.webp');
const YASIN_ICON = require('@/assets/icon/yasin.webp');
const AUROD_ICON = require('@/assets/icon/aurod.webp');

export type BottomNavKey = 'home' | 'quran' | 'yasin' | 'aurod';

interface NavItem {
  key: BottomNavKey;
  label: string;
  a11yLabel: string;
  route: '/' | '/quran' | '/yasin' | '/aurod';
  /** Ikon lucide (hanya Beranda). */
  Icon?: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  /** Ikon webp berwarna — bila ada, didahulukan atas `Icon`. */
  image?: ImageSourcePropType;
}

// Label pendek agar muat di layar 320px. Tab webp tidak bisa di-tint seperti
// lucide, jadi keadaan tidak aktif dibedakan dengan opacity.
const NAV_ITEMS: NavItem[] = [
  { key: 'home', label: 'Beranda', a11yLabel: 'Beranda', route: '/', Icon: House },
  { key: 'quran', label: "Al-Qur'an", a11yLabel: "Al-Qur'an", route: '/quran', image: QURAN_ICON },
  { key: 'yasin', label: 'Yasin', a11yLabel: 'Yasin Fadhilah', route: '/yasin', image: YASIN_ICON },
  { key: 'aurod', label: 'Aurod', a11yLabel: 'Aurod An-Nidhomiyyah', route: '/aurod', image: AUROD_ICON },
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
            accessibilityLabel={item.a11yLabel}
          >
            <View
              style={[
                styles.iconWrap,
                isActive && { backgroundColor: themeColors.calloutBg },
              ]}
            >
              {item.image ? (
                <Image
                  source={item.image}
                  style={[styles.tabImage, !isActive && styles.tabImageInactive]}
                  resizeMode="cover"
                  accessibilityLabel=""
                />
              ) : item.Icon ? (
                <item.Icon color={tint} size={22} strokeWidth={isActive ? 2.2 : 1.8} />
              ) : null}
            </View>
            <Text
              style={[styles.label, { color: tint }, isActive && styles.labelActive]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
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
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 2,
  },
  iconWrap: {
    minWidth: 48,
    height: 30,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tabImage: {
    width: 30,
    height: 30,
  },
  tabImageInactive: {
    opacity: 0.55,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  labelActive: {
    fontWeight: '800',
  },
});
