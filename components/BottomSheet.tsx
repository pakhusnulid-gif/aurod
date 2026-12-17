import React, { useEffect, useRef } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  animationType?: 'fade' | 'slide';
  style?: StyleProp<ViewStyle>;
  extraBottomPadding?: number;
}

/** Modal lembar bawah bersama: backdrop, stop-propagation, dan padding safe-area. */
export function BottomSheet({
  visible,
  onClose,
  children,
  animationType = 'fade',
  style,
  extraBottomPadding = spacing.sm,
}: BottomSheetProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const themeColors = colors[theme];

  // Sheet bisa terbuka saat jari MASIH menekan (tekan lama kata ayat):
  // lepasnya jari lalu terbaca sebagai ketuk backdrop dan sheet langsung
  // tertutup lagi — menu terasa tidak pernah muncul. Abaikan ketuk
  // backdrop yang tekanannya tidak dimulai di backdrop ini.
  const backdropPressStartedRef = useRef(false);
  useEffect(() => {
    if (visible) backdropPressStartedRef.current = false;
  }, [visible]);

  // Web: Modal RN menyembunyikan sheet dengan aria-hidden; bila tombol di
  // dalamnya masih fokus, browser memberi peringatan aria-hidden. Lepas
  // fokus saat sheet ditutup.
  useEffect(() => {
    if (!visible && Platform.OS === 'web' && typeof document !== 'undefined') {
      const active = document.activeElement as HTMLElement | null;
      active?.blur?.();
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType={animationType} onRequestClose={onClose}>
      <Pressable
        style={styles.backdrop}
        onPressIn={() => {
          backdropPressStartedRef.current = true;
        }}
        onPress={() => {
          if (backdropPressStartedRef.current) onClose();
        }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.sheet,
            {
              backgroundColor: themeColors.card,
              borderColor: themeColors.border,
              paddingBottom: Math.max(insets.bottom, spacing.md) + extraBottomPadding,
            },
            style,
          ]}
        >
          {children}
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
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: spacing.md + 4,
    paddingTop: spacing.md,
  },
});
