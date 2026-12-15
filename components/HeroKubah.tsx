import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ImageBackground,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MapPin } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';
import {
  calculatePrayerTimes,
  getNextPrayerCountdown,
} from '@/utils/prayerTimes';
import { gregorianToHijri, formatHijriDate } from '@/utils/hijriDate';
import { getFullDayName } from '@/utils/pasaranJawa';

const HERO_IMAGE = require('@/assets/images/pesantren-hero.jpg');

const INDONESIAN_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

interface HeroKubahProps {
  latitude: number;
  longitude: number;
  city: string;
  region: string;
  onPressSchedule: () => void;
}

export function HeroKubah({
  latitude,
  longitude,
  city,
  region,
  onPressSchedule,
}: HeroKubahProps) {
  const { theme } = useTheme();
  const themeColors = colors[theme];
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const prayerTimes = calculatePrayerTimes(latitude, longitude, now);
  const countdown = getNextPrayerCountdown(prayerTimes, now, latitude, longitude);

  const dayFull = getFullDayName(now);
  const dateText = `${dayFull}, ${now.getDate()} ${INDONESIAN_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  const hijriText = formatHijriDate(gregorianToHijri(now));

  return (
    <TouchableOpacity
      onPress={onPressSchedule}
      activeOpacity={0.92}
      accessibilityRole="button"
      accessibilityLabel={`Waktu salat berikutnya ${countdown.name} pukul ${countdown.time}, ketuk untuk melihat jadwal lengkap`}
      style={styles.wrapper}
    >
      <ImageBackground source={HERO_IMAGE} resizeMode="cover" style={styles.imageBg}>
        <LinearGradient
          colors={[themeColors.heroOverlay, themeColors.heroGradientStart]}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={styles.overlay}
        >
          {/* Lokasi: satu baris kecil, rata kiri. "8 Waktu" dihapus (sudah ada link Jadwal lengkap). */}
          <View style={styles.locationRow}>
            <MapPin color={themeColors.heroSubtext} size={12} />
            <Text
              style={[styles.locationText, { color: themeColors.heroSubtext }]}
              numberOfLines={1}
            >
              {city}, {region}
            </Text>
          </View>

          {/* Fokus utama: waktu berikutnya + hitung mundur */}
          <View style={styles.centerBlock}>
            <Text style={[styles.nextTitle, { color: themeColors.heroSubtext }]}>
              Menuju {countdown.name}
            </Text>
            <View style={styles.timeRow}>
              <Text style={[styles.nextClock, { color: themeColors.heroText }]}>
                {countdown.time}
              </Text>
              <Text style={[styles.tzLabel, { color: themeColors.heroSubtext }]}>WIB</Text>
            </View>
            <Text style={[styles.countdownText, { color: themeColors.heroSubtext }]}>
              {countdown.countdownText}
            </Text>
          </View>

          {/* Tanggal: Masehi + Hijriyah dalam satu blok tenang */}
          <View style={styles.dateFooter}>
            <Text style={[styles.gregorianText, { color: themeColors.heroText }]} numberOfLines={1}>
              {dateText}
            </Text>
            <Text style={[styles.hijriText, { color: themeColors.heroSubtext }]} numberOfLines={1}>
              {hijriText}
            </Text>
          </View>
        </LinearGradient>
      </ImageBackground>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    overflow: 'hidden',
  },
  imageBg: {
    width: '100%',
  },
  overlay: {
    paddingTop: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
  },
  locationText: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  centerBlock: {
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  nextTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: spacing.xs + 1,
  },
  nextClock: {
    fontSize: 40,
    lineHeight: 46,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
  tzLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  countdownText: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  dateFooter: {
    alignItems: 'center',
    gap: 2,
  },
  gregorianText: {
    fontSize: 13,
    fontWeight: '600',
  },
  hijriText: {
    fontSize: 12,
  },
});
