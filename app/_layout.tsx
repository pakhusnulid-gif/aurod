import { useEffect, useState } from 'react';
import { Stack, usePathname } from 'expo-router';
import Head from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import { Platform, View, Text, Image } from 'react-native';
import { Asset } from 'expo-asset';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext';
import { colors } from '@/constants/theme';
// Impor dalam per-face: impor dari root paket menarik semua varian font
// (termasuk Italic/weight yang tidak dipakai) ke dalam bundle web.
import { useFonts } from 'expo-font';
import { Amiri_400Regular } from '@expo-google-fonts/amiri/400Regular';
import { Amiri_700Bold } from '@expo-google-fonts/amiri/700Bold';
import { ScheherazadeNew_400Regular } from '@expo-google-fonts/scheherazade-new/400Regular';
import { ScheherazadeNew_700Bold } from '@expo-google-fonts/scheherazade-new/700Bold';
import * as SplashScreen from 'expo-splash-screen';
import { track, trackAppOpen } from '@/utils/analytics';
import UpdateBanner from '@/components/UpdateBanner';

const UTHMANIC_FONT_ASSET = require('@/assets/fonts/UthmanicHafs.ttf');
const LPMQ_FONT_ASSET = require('@/assets/fonts/LPMQ-IsepMisbah.ttf');

function resolveFontUri(source: unknown): string | null {
  if (typeof source === 'string') return source || null;
  if (typeof source === 'number') {
    const resolved = Asset.fromModule(source);
    return resolved.uri || resolved.localUri || null;
  }
  if (typeof source === 'object' && source !== null) {
    const obj = source as { uri?: unknown; localUri?: string; default?: string };
    if (typeof obj.uri === 'number') return resolveFontUri(obj.uri);
    if (typeof obj.uri === 'string') return obj.uri;
    return obj.localUri || obj.default || null;
  }
  return null;
}

SplashScreen.preventAutoHideAsync();

function ensureHeadTag(selector: string, createTag: () => HTMLElement) {
  let el = document.head.querySelector(selector) as HTMLElement | null;
  if (!el) {
    el = createTag();
    document.head.appendChild(el);
  }
  return el;
}

const MENU_BY_PATH: Record<string, string> = {
  '/': 'beranda',
  '/quran': 'quran',
  '/yasin': 'yasin',
  '/tahlil': 'tahlil',
  '/tawassul': 'tawassul',
  '/sholawat-fatih': 'sholawat_fatih',
  '/maulid': 'maulid',
  '/aurod': 'aurod',
};

function RootLayoutContent() {
  const { theme } = useTheme();
  const pathname = usePathname();

  useEffect(() => {
    trackAppOpen();
  }, []);

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;
    const menu =
      MENU_BY_PATH[pathname] ??
      (pathname.startsWith('/quran')
        ? 'quran'
        : pathname.startsWith('/maulid')
          ? 'maulid'
          : null);
    if (menu) track('menu_open', { menu });
  }, [pathname]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const metaTheme = ensureHeadTag('meta[name="theme-color"]', () => {
      const el = document.createElement('meta');
      el.name = 'theme-color';
      return el;
    }) as HTMLMetaElement;
    metaTheme.content = colors[theme].surface;
  }, [theme]);

  return (
    <>
      <Head>
        <title>Aurod An-Nidhomiyyah</title>
        <meta
          name="description"
          content="Jadwal Sholat, Al-Qur'an Per Halaman, Yasin Fadhilah, Tahlil dan Doa, serta Maulid 5 kitab dalam satu aplikasi Aurod An-Nidhomiyyah."
        />
      </Head>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="quran/index" />
        <Stack.Screen name="quran/[surah]" />
        <Stack.Screen name="quran/juz/[juz]" />
        <Stack.Screen name="quran/page/[page]" />
        <Stack.Screen name="yasin" />
        <Stack.Screen name="aurod" />
        <Stack.Screen name="tawassul" />
        <Stack.Screen name="tahlil" />
        <Stack.Screen name="sholawat-fatih" />
        <Stack.Screen name="maulid/index" />
        <Stack.Screen name="maulid/[kitab]/index" />
        <Stack.Screen name="maulid/[kitab]/[fasal]" />
        <Stack.Screen name="unduh" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="+not-found" />
      </Stack>
      {/* Pemberitahuan update hanya di APK/native pada beranda;
          web/PWA update otomatis sehingga tidak perlu banner. */}
      {Platform.OS !== 'web' && pathname === '/' ? <UpdateBanner /> : null}
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
    </>
  );
}

export default function RootLayout() {
  useFrameworkReady();
  const [fontTimedOut, setFontTimedOut] = useState(false);
  const [uthmanicReady, setUthmanicReady] = useState(Platform.OS !== 'web');

  // UthmanicHafs lacks Latin 'BESbswy' test glyphs used by FontFaceObserver on web,
  // so register it natively via FontFace API on web while native loads all faces directly.
  // Di web, Amiri & Scheherazade TIDAK dimuat dari paket expo-google-fonts:
  // asset-nya tereksport ke dist/assets/node_modules/... dan folder itu
  // tidak ikut ter-deploy ke hosting (URL-nya mengembalikan HTML aplikasi,
  // muncul peringatan "Failed to decode downloaded font / OTS parsing
  // error" dan font-nya tidak pernah termuat). Keduanya didaftarkan lewat
  // @font-face dari Google Fonts di effect di bawah; native tetap lokal.
  const [fontsLoaded, fontError] = useFonts(
    Platform.OS === 'web'
      ? {
          'LPMQ-IsepMisbah': LPMQ_FONT_ASSET,
        }
      : {
          'Amiri-Regular': Amiri_400Regular,
          'Amiri-Bold': Amiri_700Bold,
          'ScheherazadeNew-Regular': ScheherazadeNew_400Regular,
          'ScheherazadeNew-Bold': ScheherazadeNew_700Bold,
          'UthmanicHafs': UTHMANIC_FONT_ASSET,
          'LPMQ-IsepMisbah': LPMQ_FONT_ASSET,
        }
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const uri = resolveFontUri(UTHMANIC_FONT_ASSET);
    if (!uri) {
      setUthmanicReady(true);
      return;
    }

    const styleEl = ensureHeadTag('style#aurod-custom-fonts', () => {
      const el = document.createElement('style');
      el.id = 'aurod-custom-fonts';
      return el;
    });
    styleEl.textContent = [
      `@font-face{font-family:"UthmanicHafs";src:url("${uri}");font-display:swap;}`,
      '@font-face{font-family:"Amiri-Regular";src:url("https://fonts.gstatic.com/s/amiri/v30/J7aRnpd8CGxBHqUp.ttf") format("truetype");font-display:swap;}',
      '@font-face{font-family:"Amiri-Bold";src:url("https://fonts.gstatic.com/s/amiri/v30/J7acnpd8CGxBHp2VkZY4.ttf") format("truetype");font-display:swap;}',
      '@font-face{font-family:"ScheherazadeNew-Regular";src:url("https://fonts.gstatic.com/s/scheherazadenew/v21/4UaZrFhTvxVnHDvUkUiHg8jprP4DCwM.ttf") format("truetype");font-display:swap;}',
      '@font-face{font-family:"ScheherazadeNew-Bold";src:url("https://fonts.gstatic.com/s/scheherazadenew/v21/4UaerFhTvxVnHDvUkUiHg8jprP4DM79DHlY.ttf") format("truetype");font-display:swap;}',
    ].join('\n');

    let cancelled = false;
    if (typeof FontFace !== 'undefined') {
      const face = new FontFace('UthmanicHafs', `url("${uri}")`, { display: 'swap' });
      face
        .load()
        .then((loaded) => {
          (document.fonts as unknown as { add?: (f: FontFace) => void }).add?.(loaded);
          if (!cancelled) setUthmanicReady(true);
        })
        .catch(() => {
          if (!cancelled) setUthmanicReady(true);
        });
    } else {
      setUthmanicReady(true);
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFontTimedOut(true);
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  const allFontsReady = ((fontsLoaded || Boolean(fontError)) && uthmanicReady) || fontTimedOut;

  useEffect(() => {
    if (allFontsReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [allFontsReady]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const registerServiceWorker = () => {
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker
            .register('/sw.js')
            .then((registration) => {
              // PWA yang dibiarkan terbuka lama: periksa update tiap kali
              // tab terlihat lagi, bukan hanya saat registrasi pertama.
              const checkForUpdate = () => {
                if (document.visibilityState === 'visible') {
                  registration.update().catch(() => {});
                }
              };
              document.addEventListener('visibilitychange', checkForUpdate);
              registration.addEventListener('updatefound', () => {
                const newWorker = registration.installing;
                if (!newWorker) return;
                newWorker.addEventListener('statechange', () => {
                  if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    newWorker.postMessage({ type: 'SKIP_WAITING' });
                  }
                });
              });
            })
            .catch((error) => {
              console.error('Service Worker registration failed:', error);
            });
        }
      };

      if (document.readyState === 'complete') {
        registerServiceWorker();
      } else {
        window.addEventListener('load', registerServiceWorker);
      }

      ensureHeadTag('link[rel="manifest"]', () => {
        const link = document.createElement('link');
        link.rel = 'manifest';
        link.href = '/manifest.json';
        return link;
      });

      ensureHeadTag('link[rel="apple-touch-icon"]', () => {
        const touchIcon = document.createElement('link');
        touchIcon.rel = 'apple-touch-icon';
        touchIcon.href = '/icon-192.png';
        return touchIcon;
      });

      ensureHeadTag('meta[name="apple-mobile-web-app-capable"]', () => {
        const metaApple = document.createElement('meta');
        metaApple.name = 'apple-mobile-web-app-capable';
        metaApple.content = 'yes';
        return metaApple;
      });

      ensureHeadTag('meta[name="apple-mobile-web-app-title"]', () => {
        const metaTitle = document.createElement('meta');
        metaTitle.name = 'apple-mobile-web-app-title';
        metaTitle.content = 'Aurod';
        return metaTitle;
      });

      ensureHeadTag('meta[name="mobile-web-app-capable"]', () => {
        const metaMobile = document.createElement('meta');
        metaMobile.name = 'mobile-web-app-capable';
        metaMobile.content = 'yes';
        return metaMobile;
      });

      const metaViewport = document.querySelector('meta[name="viewport"]');
      if (metaViewport) {
        metaViewport.setAttribute('content', 'width=device-width, initial-scale=1.0, viewport-fit=cover');
      }

      document.body.style.overscrollBehaviorY = 'contain';
      document.body.style.overscrollBehaviorX = 'none';
      document.documentElement.style.overscrollBehaviorY = 'contain';
      document.documentElement.style.overscrollBehaviorX = 'none';

      return () => {
        window.removeEventListener('load', registerServiceWorker);
      };
    }
  }, []);

  if (!allFontsReady) {
    // Fallback bermerek (warna splash) alih-alih layar putih kosong saat
    // font lambat dimuat pada jaringan pelan.
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#10B981',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <Image
          source={require('@/assets/images/logo-kasan.png')}
          style={{ width: 96, height: 96, borderRadius: 20 }}
          accessibilityLabel="Logo Pondok Pesantren An-Nidhomiyyah"
        />
        <Text
          style={{
            color: '#FFFFFF',
            fontSize: 18,
            fontWeight: '700',
            marginTop: 16,
            textAlign: 'center',
          }}
        >
          Aurod An-Nidhomiyyah
        </Text>
      </View>
    );
  }

  return (
    <ThemeProvider>
      <RootLayoutContent />
    </ThemeProvider>
  );
}
