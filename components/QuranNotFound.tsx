import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AppShell } from '@/components/AppShell';
import { BottomNav } from '@/components/BottomNav';
import { Navbar } from '@/components/Navbar';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing } from '@/constants/theme';

interface QuranNotFoundProps {
  navbarTitle: string;
  message: string;
}

/** Layar "tidak ditemukan" untuk rute Quran dengan parameter tidak valid. */
export function QuranNotFound({ navbarTitle, message }: QuranNotFoundProps) {
  const { theme } = useTheme();
  const themeColors = colors[theme];

  return (
    <AppShell maxWidth={680}>
      <Navbar title={navbarTitle} showBack />
      <View style={styles.container}>
        <Text style={[styles.message, { color: themeColors.textSecondary }]}>{message}</Text>
      </View>
      <BottomNav active="quran" />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  message: {
    fontSize: 15,
    textAlign: 'center',
  },
});
