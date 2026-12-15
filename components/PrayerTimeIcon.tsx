import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleProp, ViewStyle } from 'react-native';
import {
  CloudSun,
  Moon,
  MoonStar,
  Sun,
  SunDim,
  Sunrise,
  Sunset,
} from 'lucide-react-native';

interface PrayerTimeIconProps {
  /** Nama waktu: Imsak, Subuh, Terbit, Dhuha, Dzuhur, Ashar, Maghrib, Isya. */
  name: string;
  size?: number;
  color: string;
  /** Hanya ikon aktif (waktu salat berikutnya) yang dianimasikan. */
  active?: boolean;
}

type IconComponent = React.ComponentType<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}>;

const ICON_BY_NAME: Record<string, IconComponent> = {
  imsak: Moon,
  subuh: Sunrise,
  terbit: SunDim,
  dhuha: Sun,
  dzuhur: Sun,
  ashar: CloudSun,
  maghrib: Sunset,
  isya: MoonStar,
};

/**
 * Ikon waktu salat ala Daleel, dengan animasi loop halus yang HANYA berjalan
 * pada waktu berikutnya (`active`): matahari berputar pelan (Dzuhur/Dhuha),
 * matahari terbit bergerak naik (Subuh), awan hanyut (Ashar), matahari
 * tenggelam turun (Maghrib), bintang berkelip (Isya). Nonaktif = diam.
 * Animasi dimatikan bila reduce-motion aktif di perangkat.
 */
export function PrayerTimeIcon({ name, size = 20, color, active = false }: PrayerTimeIconProps) {
  const progress = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const animate = active && !reduceMotion;
  const key = name.toLowerCase();

  useEffect(() => {
    if (!animate) {
      progress.setValue(0);
      return;
    }
    const isSun = key === 'dzuhur' || key === 'dhuha';
    const animation = isSun
      ? Animated.loop(
          Animated.timing(progress, {
            toValue: 1,
            duration: 14000,
            easing: Easing.linear,
            useNativeDriver: true,
          })
        )
      : Animated.loop(
          Animated.sequence([
            Animated.timing(progress, {
              toValue: 1,
              duration: 1600,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(progress, {
              toValue: 0,
              duration: 1600,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ])
        );
    animation.start();
    return () => animation.stop();
  }, [animate, key, progress]);

  const Icon = ICON_BY_NAME[key] ?? Sun;

  let transform: StyleProp<ViewStyle> = undefined;
  if (animate) {
    if (key === 'dzuhur' || key === 'dhuha') {
      transform = {
        transform: [
          {
            rotate: progress.interpolate({
              inputRange: [0, 1],
              outputRange: ['0deg', '360deg'],
            }),
          },
        ],
      };
    } else if (key === 'subuh' || key === 'terbit') {
      transform = {
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -2.5],
            }),
          },
        ],
      };
    } else if (key === 'ashar') {
      transform = {
        transform: [
          {
            translateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [-1.5, 1.5],
            }),
          },
        ],
      };
    } else if (key === 'maghrib') {
      transform = {
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 2],
            }),
          },
        ],
      };
    } else {
      // Imsak/Isya: kelip lembut ala bintang.
      transform = {
        opacity: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0.85, 1],
        }),
        transform: [
          {
            scale: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 1.12],
            }),
          },
        ],
      };
    }
  }

  return (
    <Animated.View style={transform} accessible={false}>
      <Icon size={size} color={color} strokeWidth={active ? 2.1 : 1.8} />
    </Animated.View>
  );
}
