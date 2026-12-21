import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useTheme } from '@/contexts/ThemeContext';
import { colors } from '@/constants/theme';
import { track } from '@/utils/analytics';
import {
  checkForUpdate,
  dismissUpdateVersion,
  type LatestVersion,
} from '@/utils/appUpdate';

/**
 * Banner pemberitahuan versi baru, khusus APK/native.
 * Web/PWA tidak menampilkannya karena update-nya otomatis.
 */
export default function UpdateBanner() {
  const { theme } = useTheme();
  const palette = colors[theme];
  const [latest, setLatest] = useState<LatestVersion | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let cancelled = false;
    const currentVersion = Constants.expoConfig?.version ?? '0.0.0';
    checkForUpdate(currentVersion)
      .then((result) => {
        if (!cancelled) setLatest(result);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (Platform.OS === 'web' || !latest) return null;

  const handleDownload = () => {
    track('install_click');
    Linking.openURL(latest.url).catch(() => {});
  };

  const handleDismiss = () => {
    dismissUpdateVersion(latest.version).catch(() => {});
    setLatest(null);
  };

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: palette.card, borderColor: palette.calloutBorder },
      ]}
      accessibilityRole="alert"
    >
      <View style={styles.textWrap}>
        <Text style={[styles.title, { color: palette.text }]}>
          Ada versi baru Aurod v{latest.version}
        </Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Unduh APK terbaru, pasang menimpa versi ini. Data dan bookmark tetap aman.
        </Text>
      </View>
      <Pressable
        onPress={handleDownload}
        style={[styles.downloadButton, { backgroundColor: palette.primary }]}
        accessibilityRole="button"
        accessibilityLabel={`Unduh Aurod versi ${latest.version}`}
      >
        <Text style={[styles.downloadText, { color: palette.onPrimary }]}>Unduh</Text>
      </Pressable>
      <Pressable
        onPress={handleDismiss}
        style={styles.closeButton}
        accessibilityRole="button"
        accessibilityLabel="Tutup pemberitahuan update"
        hitSlop={8}
      >
        <Text style={[styles.closeText, { color: palette.textSecondary }]}>×</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 92,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    zIndex: 50,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  textWrap: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700' },
  subtitle: { fontSize: 12.5, lineHeight: 17, marginTop: 2 },
  downloadButton: {
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 16,
  },
  downloadText: { fontSize: 14, fontWeight: '700' },
  closeButton: { paddingHorizontal: 2 },
  closeText: { fontSize: 22, lineHeight: 22 },
});
