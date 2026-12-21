import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  Linking,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Download, ShieldCheck, Smartphone, ArrowLeft } from 'lucide-react-native';
import { AppShell } from '@/components/AppShell';
import { BottomNav } from '@/components/BottomNav';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { track } from '@/utils/analytics';

// GANTI konstanta ini setiap rilis APK baru. Setelah file aurod.apk
// diunggah ke GitHub Release repo pakhusnulid-gif/aurod, URL tetapnya:
// https://github.com/pakhusnulid-gif/aurod/releases/download/v1.0.0/aurod.apk
export const APK_DOWNLOAD_URL =
  'https://expo.dev/artifacts/eas/q6Bqv22tlVV2eX3d4D6ZUqTpOoDUaEoTIBtS8FLNQ6s.apk';
export const APK_VERSION = '1.0.0';
export const APK_SIZE_LABEL = '93 MB';
export const UNDUH_URL = 'https://aurod-annidhomiyyah.web.id/unduh';

// Matriks QR menuju UNDUH_URL (dibuat sekali, tanpa dependensi runtime).
const QR_ROWS = [
  '11111110100101001111101111111',
  '10000010111001001100001000001',
  '10111010000011000011101011101',
  '10111010110001111101001011101',
  '10111010010100111011001011101',
  '10000010010111100001101000001',
  '11111110101010101010101111111',
  '00000000100100111111000000000',
  '10110111000100111110001001011',
  '11111101000110100101111110001',
  '11110111011000000100110010110',
  '00110000111011100011001110001',
  '00010011100101110101010001100',
  '10111000000111111101001000111',
  '01100010110101000001010010111',
  '01010100101110010000100010010',
  '10011010111010110010110011010',
  '01010100101100010100100101110',
  '10000011111101110010110110100',
  '00101101000001111100110000100',
  '01011111111111111100111111100',
  '00000000100100000110100011111',
  '11111110100110100011101011010',
  '10000010101111111000100011001',
  '10111010011010010100111110111',
  '10111010101100011110010011001',
  '10111010100101000110100100101',
  '10000010011000011000101111010',
  '11111110111101000011101100010',
];

const FITUR = [
  'Jadwal Sholat',
  "Al-Qur'an Per Halaman",
  'Yasin Fadhilah',
  'Tahlil dan Doa',
  'Maulid 5 kitab',
];

const LANGKAH = [
  { judul: 'Unduh file APK', isi: 'Tekan tombol Download APK di atas, tunggu sampai selesai.' },
  {
    judul: 'Izinkan pemasangan',
    isi: 'HP akan meminta izin memasang aplikasi dari browser. Izinkan sekali ini saja.',
  },
  { judul: 'Tekan Pasang', isi: 'Buka file yang terunduh, tekan Pasang, lalu buka Aurod.' },
];

function QrCode({ size }: { size: number }) {
  const n = QR_ROWS.length;
  const cell = size / n;
  return (
    <View
      style={[styles.qrBox, { width: size + 24, height: size + 24 }]}
      accessibilityLabel={`Kode QR menuju ${UNDUH_URL}`}
    >
      {QR_ROWS.map((row, r) => (
        <View key={r} style={styles.qrRow}>
          {row.split('').map((bit, c) => (
            <View
              key={c}
              style={{
                width: cell,
                height: cell,
                backgroundColor: bit === '1' ? '#0F172A' : '#FFFFFF',
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

export default function UnduhScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { width } = useWindowDimensions();
  const themeColors = colors[theme];
  const isWide = width >= 720;

  const handleDownload = () => {
    // Penghitung unduhan: event install_click yang sudah sah di skema
    // analytics. Angkanya hanya terlihat di dashboard admin (RLS baca
    // khusus admin), tidak ditampilkan publik.
    track('install_click');
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const a = document.createElement('a');
      a.href = APK_DOWNLOAD_URL;
      a.download = 'aurod.apk';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      Linking.openURL(APK_DOWNLOAD_URL);
    }
  };

  return (
    <AppShell>
      <ScrollView
        style={[styles.scroll, { backgroundColor: themeColors.background }]}
        contentContainerStyle={styles.content}
      >
        <View style={[styles.wrap, isWide && styles.wrapWide]}>
          <LinearGradient
            colors={[themeColors.heroGradientStart, themeColors.heroGradientEnd]}
            style={styles.hero}
          >
            <Image
              source={require('@/assets/images/icon.png')}
              style={styles.icon}
              accessibilityLabel="Ikon Aurod An-Nidhomiyyah"
            />
            <Text style={[styles.title, { color: themeColors.heroText }]}>
              Aurod An-Nidhomiyyah
            </Text>
            <Text style={[styles.subtitle, { color: themeColors.heroSubtext }]}>
              Aplikasi wirid dan bacaan untuk HP Android, bisa dibaca offline.
            </Text>
            <TouchableOpacity
              style={[styles.downloadButton, { backgroundColor: themeColors.primary }]}
              onPress={handleDownload}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Download APK Aurod"
            >
              <Download color={themeColors.onPrimary} size={22} />
              <Text style={[styles.downloadText, { color: themeColors.onPrimary }]}>
                Download APK
              </Text>
            </TouchableOpacity>
            <Text style={[styles.meta, { color: themeColors.heroSubtext }]}>
              Versi {APK_VERSION} · {APK_SIZE_LABEL} · Android · aurod.apk
            </Text>
          </LinearGradient>

          <View style={[styles.card, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
            <Text style={[styles.cardTitle, { color: themeColors.text }]}>Isi aplikasinya</Text>
            <View style={styles.fiturWrap}>
              {FITUR.map((fitur) => (
                <View
                  key={fitur}
                  style={[styles.fiturChip, { backgroundColor: themeColors.calloutBg, borderColor: themeColors.calloutBorder }]}
                >
                  <Text style={[styles.fiturText, { color: themeColors.calloutText }]}>{fitur}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
            <Text style={[styles.cardTitle, { color: themeColors.text }]}>Cara memasang</Text>
            {LANGKAH.map((langkah, i) => (
              <View key={langkah.judul} style={styles.langkahRow}>
                <View style={[styles.langkahNo, { backgroundColor: themeColors.primary }]}>
                  <Text style={[styles.langkahNoText, { color: themeColors.onPrimary }]}>{i + 1}</Text>
                </View>
                <View style={styles.langkahBody}>
                  <Text style={[styles.langkahJudul, { color: themeColors.text }]}>{langkah.judul}</Text>
                  <Text style={[styles.langkahIsi, { color: themeColors.textSecondary }]}>{langkah.isi}</Text>
                </View>
              </View>
            ))}
            <View style={[styles.note, { backgroundColor: themeColors.badgeWarningBg, borderColor: themeColors.badgeWarningBorder }]}>
              <ShieldCheck color={themeColors.badgeWarningText} size={18} />
              <Text style={[styles.noteText, { color: themeColors.badgeWarningText }]}>
                Peringatan Play Protect saat memasang itu wajar untuk APK dari luar Play Store.
                Pastikan file-nya diunduh dari halaman ini.
              </Text>
            </View>
          </View>

          <View style={[styles.card, styles.qrCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
            <Smartphone color={themeColors.primary} size={20} />
            <Text style={[styles.cardTitle, { color: themeColors.text }]}>Sedang di laptop?</Text>
            <Text style={[styles.qrText, { color: themeColors.textSecondary }]}>
              Arahkan kamera HP ke kode ini untuk membuka halaman unduh.
            </Text>
            <QrCode size={168} />
            <Text style={[styles.qrUrl, { color: themeColors.textSecondary }]}>{UNDUH_URL}</Text>
          </View>

          <TouchableOpacity
            style={styles.backLink}
            onPress={() => router.replace('/')}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke aplikasi web"
          >
            <ArrowLeft color={themeColors.primary} size={18} />
            <Text style={[styles.backText, { color: themeColors.primary }]}>
              Kembali ke aplikasi web
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      <BottomNav />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xl, alignItems: 'center' },
  wrap: { width: '100%', maxWidth: 560, gap: spacing.md },
  wrapWide: { maxWidth: 640 },
  hero: {
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  icon: { width: 84, height: 84, borderRadius: 20 },
  title: { fontSize: 26, fontWeight: '800', textAlign: 'center' },
  subtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderRadius: 999,
    marginTop: spacing.sm,
  },
  downloadText: { fontSize: 17, fontWeight: '800' },
  meta: { fontSize: 13 },
  card: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  fiturWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  fiturChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  fiturText: { fontSize: 14, fontWeight: '600' },
  langkahRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  langkahNo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langkahNoText: { fontWeight: '800', fontSize: 14 },
  langkahBody: { flex: 1 },
  langkahJudul: { fontSize: 15, fontWeight: '700' },
  langkahIsi: { fontSize: 14, lineHeight: 20 },
  note: {
    flexDirection: 'row',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.sm,
    alignItems: 'flex-start',
  },
  noteText: { flex: 1, fontSize: 13, lineHeight: 19 },
  qrCard: { alignItems: 'center' },
  qrText: { fontSize: 14, textAlign: 'center' },
  qrBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrRow: { flexDirection: 'row' },
  qrUrl: { fontSize: 13 },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  backText: { fontSize: 15, fontWeight: '700' },
});
