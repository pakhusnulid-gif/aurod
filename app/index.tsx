import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Linking,
  useWindowDimensions,
  Platform,
  type ImageSourcePropType,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowUpRight, ChevronRight, Download } from 'lucide-react-native';
import { AppShell } from '@/components/AppShell';
import { BottomNav } from '@/components/BottomNav';
import { Navbar } from '@/components/Navbar';
import { HeroKubah } from '@/components/HeroKubah';
import { PrayerTimes } from '@/components/PrayerTimes';
import { MaulidMenuIcon, WebKasanMenuIcon } from '@/components/MenuColoredIcons';
import { PrayerDetailModal } from '@/components/PrayerDetailModal';
import { PwaInstallModal } from '@/components/PwaInstallModal';
import { Footer } from '@/components/Footer';
import { useTheme } from '@/contexts/ThemeContext';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { getCurrentLocation, LocationData } from '@/utils/locationService';

const SANAD_IMAGE = require('@/assets/images/sanad-kitab.jpg');
const MAJELIS_IMAGE = require('@/assets/images/majelis-rutinan.jpg');
// Ikon webp baru (256px).
const TAWASSUL_ICON = require('@/assets/icon/tawassul.webp');
const TAHLIL_ICON = require('@/assets/icon/tahlil.webp');
const SHOLAWAT_ICON = require('@/assets/icon/sholawat-fatih.webp');

type AppRoute = '/tawassul' | '/tahlil' | '/sholawat-fatih' | '/maulid';

interface MenuItem {
  id: number;
  title: string;
  route?: AppRoute;
  externalUrl?: string;
  /** Ikon SVG lama (MenuColoredIcons) bila tidak ada `image`. */
  Icon?: React.ComponentType<{ size?: number }>;
  /** Ikon webp baru — bila ada, didahulukan atas `Icon`. */
  image?: ImageSourcePropType;
  /** Label kecil di pojok kartu (mis. BARU). */
  badge?: string;
  /** Kartu ditonjolkan dengan border aksen. */
  highlighted?: boolean;
}

/**
 * Beranda hanya memuat amalan yang TIDAK ada di bottom nav.
 * Al-Qur'an, Yasin Fadhilah, dan Aurod sudah jadi tab bawah (tidak dobel).
 * Tawassul, Tahlil & Sholawat memakai ikon webp baru; Web Kasan SVG lama,
 * semuanya dalam badge latar seragam (calloutBg).
 * Label Indonesia saja; teks Arab muncul di halaman bacaan masing-masing.
 */
const MENU_ITEMS: MenuItem[] = [
  { id: 1, title: 'Tawassul', route: '/tawassul', image: TAWASSUL_ICON },
  { id: 2, title: 'Tahlil dan Doa', route: '/tahlil', image: TAHLIL_ICON },
  { id: 3, title: 'Sholawat Fatih', route: '/sholawat-fatih', image: SHOLAWAT_ICON },
  { id: 4, title: 'Maulid', route: '/maulid', Icon: MaulidMenuIcon },
  { id: 5, title: 'Web Kasan', externalUrl: 'https://www.kasantuban.web.id/', Icon: WebKasanMenuIcon },
];

const DEFAULT_LOCATION: LocationData = {
  latitude: -6.8976,
  longitude: 112.0478,
  city: 'Tuban',
  region: 'Jawa Timur',
};

export default function HomeScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { width } = useWindowDimensions();
  const themeColors = colors[theme];
  const [location, setLocation] = useState<LocationData>(DEFAULT_LOCATION);
  const [prayerModalOpen, setPrayerModalOpen] = useState(false);

  const pwaInstall = usePwaInstall();

  useEffect(() => {
    let isMounted = true;
    getCurrentLocation()
      .then((loc) => {
        if (isMounted) setLocation(loc);
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const isCompactWidth = width < 390;
  const horizontalPad = isCompactWidth ? spacing.md : spacing.md + 4;
  const menuRows = MENU_ITEMS.reduce<MenuItem[][]>((rows, item, index) => {
    if (index % 2 === 0) rows.push([]);
    rows[rows.length - 1].push(item);
    return rows;
  }, []);

  const handleMenuPress = (item: MenuItem) => {
    if (item.externalUrl) {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const opened = window.open(item.externalUrl, '_blank', 'noopener,noreferrer');
        if (opened) return;
      }
      Linking.openURL(item.externalUrl).catch(() => {});
      return;
    }
    if (item.route) {
      router.push(item.route);
    }
  };

  return (
    <AppShell maxWidth={480}>
      <Navbar title="Aurod An-Nidhomiyyah" showBrandLogo />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <HeroKubah
          latitude={location.latitude}
          longitude={location.longitude}
          city={location.city}
          region={location.region}
          onPressSchedule={() => setPrayerModalOpen(true)}
        />

        <View
          style={[
            styles.archBody,
            {
              backgroundColor: themeColors.background,
              paddingHorizontal: horizontalPad,
            },
          ]}
        >
          <View style={styles.prayerStripOverlap}>
            <PrayerTimes onOpenDetail={() => setPrayerModalOpen(true)} />
          </View>

          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionLabel, { color: themeColors.textSecondary }]}>
              Amalan & Wirid
            </Text>

            <View style={styles.menuGrid}>
              {menuRows.map((row, rowIndex) => (
                <View key={rowIndex} style={styles.gridRow}>
                  {row.map((item) => {
                    const Icon = item.Icon;
                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={[
                          styles.gridCard,
                          {
                            backgroundColor: item.highlighted
                              ? themeColors.calloutBg
                              : themeColors.card,
                            borderColor: item.highlighted
                              ? themeColors.calloutBorder
                              : themeColors.border,
                            shadowColor: themeColors.shadow,
                          },
                        ]}
                        onPress={() => handleMenuPress(item)}
                        activeOpacity={0.75}
                        accessibilityRole="button"
                        accessibilityLabel={
                          item.externalUrl ? `${item.title} - buka situs luar` : item.title
                        }
                      >
                        <View
                          style={[styles.iconBadge, { backgroundColor: themeColors.calloutBg }]}
                        >
                          {item.image ? (
                            <Image
                              source={item.image}
                              style={styles.menuImage}
                              resizeMode="cover"
                              accessibilityLabel=""
                            />
                          ) : Icon ? (
                            <Icon size={38} />
                          ) : null}
                        </View>
                        <Text
                          style={[styles.cardTitle, { color: themeColors.text }]}
                          numberOfLines={2}
                        >
                          {item.title}
                        </Text>
                        {item.badge ? (
                          <View
                            style={[styles.menuBadge, { backgroundColor: themeColors.primary }]}
                          >
                            <Text
                              style={[styles.menuBadgeText, { color: themeColors.onPrimary }]}
                            >
                              {item.badge}
                            </Text>
                          </View>
                        ) : null}
                        {item.externalUrl ? (
                          <View style={styles.externalMark}>
                            <ArrowUpRight color={themeColors.textSecondary} size={16} />
                          </View>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                  {Array.from({ length: 2 - row.length }).map((_, spacerIndex) => (
                    <View key={`spacer-${rowIndex}-${spacerIndex}`} style={styles.gridSpacer} />
                  ))}
                </View>
              ))}
            </View>
          </View>

          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionLabel, { color: themeColors.textSecondary }]}>
              Pesantren & Sanad
            </Text>

            <TouchableOpacity
              onPress={() => router.push({ pathname: '/aurod', params: { section: 'sanad' } })}
              activeOpacity={0.78}
              accessibilityRole="button"
              accessibilityLabel="Buka Silsilah Sanad Aurod KH. Ahmad Musyaffa"
              style={[
                styles.editorialCard,
                { backgroundColor: themeColors.card, borderColor: themeColors.border },
              ]}
            >
              <Image source={SANAD_IMAGE} style={styles.editorialThumb} />
              <View style={styles.editorialBody}>
                <Text style={[styles.editorialTag, { color: themeColors.primary }]}>
                  Silsilah Sanad
                </Text>
                <Text style={[styles.editorialTitle, { color: themeColors.text }]} numberOfLines={2}>
                  Sanad Aurod Lazimah Thoriqoh
                </Text>
                <Text style={[styles.editorialSub, { color: themeColors.textSecondary }]} numberOfLines={1}>
                  KH. Ahmad Musyaffa&apos; bin Ma&apos;sum
                </Text>
              </View>
              <ChevronRight color={themeColors.textSecondary} size={18} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push({ pathname: '/aurod', params: { section: 'hailalah' } })}
              activeOpacity={0.78}
              accessibilityRole="button"
              accessibilityLabel="Buka panduan Rutinan Hailalah Jum'at Ba'da Ashar"
              style={[
                styles.editorialCard,
                { backgroundColor: themeColors.card, borderColor: themeColors.border },
              ]}
            >
              <Image source={MAJELIS_IMAGE} style={styles.editorialThumb} />
              <View style={styles.editorialBody}>
                <Text style={[styles.editorialTag, { color: themeColors.primary }]}>
                  Jadwal Rutinan
                </Text>
                <Text style={[styles.editorialTitle, { color: themeColors.text }]} numberOfLines={2}>
                  Hailalah Jum&apos;at Ba&apos;da Ashar
                </Text>
                <Text style={[styles.editorialSub, { color: themeColors.textSecondary }]} numberOfLines={1}>
                  Pondok Pesantren An-Nidhomiyyah Tuban
                </Text>
              </View>
              <ChevronRight color={themeColors.textSecondary} size={18} />
            </TouchableOpacity>
          </View>

          {pwaInstall.isWeb && !pwaInstall.isInstalled && (
            <TouchableOpacity
              onPress={pwaInstall.openModal}
              activeOpacity={0.78}
              accessibilityRole="button"
              accessibilityLabel="Buka panduan pasang aplikasi ke layar utama"
              style={[
                styles.installBanner,
                {
                  backgroundColor: themeColors.calloutBg,
                  borderColor: themeColors.calloutBorder,
                },
              ]}
            >
              <View style={[styles.installIconWrap, { backgroundColor: themeColors.primary }]}>
                <Download color={themeColors.onPrimary} size={18} />
              </View>
              <View style={styles.installTextWrap}>
                <Text style={[styles.installTitle, { color: themeColors.primary }]}>
                  Pasang Aplikasi ke Layar Utama
                </Text>
                <Text style={[styles.installSub, { color: themeColors.calloutText }]}>
                  Bisa dibuka offline di Android & iPhone
                </Text>
              </View>
              <ChevronRight color={themeColors.primary} size={18} />
            </TouchableOpacity>
          )}

          {Platform.OS === 'web' && (
            <TouchableOpacity
              onPress={() => router.push('/unduh')}
              activeOpacity={0.78}
              accessibilityRole="button"
              accessibilityLabel="Unduh APK Android Aurod"
              style={{ alignSelf: 'center', paddingVertical: 10 }}
            >
              <Text style={{ color: themeColors.primary, fontSize: 14, fontWeight: '700' }}>
                Unduh APK Android
              </Text>
            </TouchableOpacity>
          )}

          <Footer />
        </View>
      </ScrollView>

      <BottomNav active="home" />

      <PrayerDetailModal
        visible={prayerModalOpen}
        onClose={() => setPrayerModalOpen(false)}
        latitude={location.latitude}
        longitude={location.longitude}
        city={location.city}
        region={location.region}
      />

      {pwaInstall.isWeb && (
        <PwaInstallModal
          visible={pwaInstall.modalVisible}
          platformType={pwaInstall.platformType}
          isInAppBrowser={pwaInstall.isInAppBrowser}
          isIosNonSafari={pwaInstall.isIosNonSafari}
          canInstallNatively={pwaInstall.canInstallNatively}
          onTriggerNativeInstall={pwaInstall.triggerNativeInstall}
          onCopyUrl={pwaInstall.copyAppUrl}
          onDismissLater={pwaInstall.dismissLater}
          onDismissForever={pwaInstall.dismissForever}
        />
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  archBody: {
    borderTopLeftRadius: borderRadius.xl + 4,
    borderTopRightRadius: borderRadius.xl + 4,
    marginTop: -18,
    paddingTop: spacing.xs,
  },
  prayerStripOverlap: {
    marginTop: -spacing.xs,
    marginBottom: spacing.lg,
  },
  sectionBlock: {
    marginBottom: spacing.lg,
    gap: spacing.sm + 2,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  menuGrid: {
    gap: spacing.sm + 2,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  gridSpacer: {
    flex: 1,
  },
  gridCard: {
    flex: 1,
    minHeight: 96,
    padding: spacing.md - 2,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    elevation: 1,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  menuImage: {
    width: '100%',
    height: '100%',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: spacing.sm,
    userSelect: 'none',
  },
  menuBadge: {
    position: 'absolute',
    top: spacing.sm + 2,
    right: spacing.sm + 2,
    borderRadius: borderRadius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  menuBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  externalMark: {
    position: 'absolute',
    top: spacing.sm + 2,
    right: spacing.sm + 2,
  },
  editorialCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm + 2,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing.sm + 4,
    minHeight: 84,
  },
  editorialThumb: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.md,
  },
  editorialBody: {
    flex: 1,
    gap: 2,
  },
  editorialTag: {
    fontSize: 11,
    fontWeight: '700',
  },
  editorialTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  editorialSub: {
    fontSize: 12,
  },
  installBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm + 4,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing.sm + 2,
    minHeight: 62,
    marginBottom: spacing.md,
  },
  installIconWrap: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  installTextWrap: {
    flex: 1,
    gap: 1,
  },
  installTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  installSub: {
    fontSize: 12,
  },
});
