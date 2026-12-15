import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { PrayerTimeIcon } from '@/components/PrayerTimeIcon';
import {
  calculatePrayerTimes,
  PrayerTimesResult,
  getNextPrayer,
} from '@/utils/prayerTimes';
import { getCurrentLocation } from '@/utils/locationService';

interface PrayerTime {
  name: string;
  time: string;
  isNext: boolean;
}

interface PrayerTimesProps {
  onOpenDetail?: () => void;
}

function buildPrayerList(
  times: PrayerTimesResult,
  latitude: number = -6.8976,
  longitude: number = 112.0478
): PrayerTime[] {
  const nextPrayer = getNextPrayer(times, new Date(), latitude, longitude);
  const isNext = (name: string, time: string) =>
    nextPrayer.name === name && nextPrayer.time === time;

  return [
    { name: 'Subuh', time: times.fajr, isNext: isNext('Subuh', times.fajr) },
    { name: 'Dzuhur', time: times.dhuhr, isNext: isNext('Dzuhur', times.dhuhr) },
    { name: 'Ashar', time: times.asr, isNext: isNext('Ashar', times.asr) },
    { name: 'Maghrib', time: times.maghrib, isNext: isNext('Maghrib', times.maghrib) },
    { name: 'Isya', time: times.isha, isNext: isNext('Isya', times.isha) },
  ];
}

export function PrayerTimes({ onOpenDetail }: PrayerTimesProps) {
  const { theme } = useTheme();
  const themeColors = colors[theme];
  const [prayerTimes, setPrayerTimes] = useState<PrayerTime[]>(() =>
    buildPrayerList(calculatePrayerTimes())
  );

  useEffect(() => {
    let isMounted = true;
    let activeCoords = { latitude: -6.8976, longitude: 112.0478 };

    const refreshPrayerTimes = () => {
      const times = calculatePrayerTimes(activeCoords.latitude, activeCoords.longitude, new Date());
      if (isMounted) {
        setPrayerTimes(buildPrayerList(times, activeCoords.latitude, activeCoords.longitude));
      }
    };

    getCurrentLocation()
      .then((locationData) => {
        activeCoords = {
          latitude: locationData.latitude,
          longitude: locationData.longitude,
        };
        refreshPrayerTimes();
      })
      .catch((error) => {
        console.error('Error loading prayer times:', error);
      });

    const intervalId = setInterval(refreshPrayerTimes, 60000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  return (
    <View
      style={[
        styles.cardWrapper,
        {
          backgroundColor: themeColors.card,
          borderColor: themeColors.border,
          shadowColor: themeColors.shadow,
        },
      ]}
    >
      <View style={styles.gridContainer}>
        {prayerTimes.map((prayer) => (
          <View
            key={prayer.name}
            style={[
              styles.prayerCell,
              prayer.isNext && { backgroundColor: themeColors.primary },
            ]}
          >
            <PrayerTimeIcon
              name={prayer.name}
              size={20}
              color={prayer.isNext ? themeColors.onPrimary : themeColors.textSecondary}
              active={prayer.isNext}
            />
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              style={[
                styles.prayerName,
                { color: prayer.isNext ? themeColors.onPrimary : themeColors.textSecondary },
              ]}
            >
              {prayer.name}
            </Text>
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              style={[
                styles.prayerTime,
                { color: prayer.isNext ? themeColors.onPrimary : themeColors.text },
              ]}
            >
              {prayer.time}
            </Text>
          </View>
        ))}
      </View>

      {onOpenDetail && (
        <TouchableOpacity
          onPress={onOpenDetail}
          activeOpacity={0.75}
          style={[styles.detailAction, { borderTopColor: themeColors.border }]}
          accessibilityRole="button"
          accessibilityLabel="Lihat jadwal salat lengkap termasuk Imsak, Terbit, dan Dhuha"
        >
          <Text style={[styles.detailText, { color: themeColors.primary }]}>
            Lihat jadwal lengkap
          </Text>
          <ChevronRight color={themeColors.primary} size={16} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cardWrapper: {
    width: '100%',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  gridContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xs + 2,
    gap: 4,
  },
  prayerCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: 2,
    borderRadius: borderRadius.md,
  },
  prayerName: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
    marginBottom: 2,
  },
  prayerTime: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  detailAction: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
  },
  detailText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
