import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  PanResponder,
  Animated,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { track } from '@/utils/analytics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Layers,
} from 'lucide-react-native';
import { AppShell } from '@/components/AppShell';
import { AyahMarker } from '@/components/AyahMarker';
import { MushafPageView } from '@/components/MushafPageView';
import { QuranNotFound } from '@/components/QuranNotFound';
import { Navbar } from '@/components/Navbar';
import { QuranAyahSheet } from '@/components/QuranAyahSheet';
import { ReadingSettingsModal } from '@/components/ReadingSettingsModal';
import { useTheme } from '@/contexts/ThemeContext';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { getArabicFontFamily } from '@/constants/arabicFonts';
import {
  PAGE_BY_NUMBER,
  getMushafLinesForPage,
  getAyahsForPage,
  type QuranAyah,
} from '@/constants/quran';
import {
  getPageJuzLabel,
  getPageSurahLabel,
  getSurahArabicName,
  getSurahName,
} from '@/utils/quranHelpers';
import { toArabicDigits } from '@/utils/arabicNumerals';
import {
  clearBookmark,
  getBookmark,
  saveBookmark,
  saveLastRead,
  type QuranPosition,
} from '@/utils/quranStorage';

const BISMILLAH = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';
const TOTAL_PAGES = 604;

// Preferensi mode bersih disimpan di variabel modul: layar halaman ini
// ter-remount setiap pindah halaman (router.replace), jadi state lokal
// akan selalu kembali normal. Variabel modul bertahan selama sesi aplikasi.
let lastChromeVisible = true;

interface PageSegment {
  surahId: number;
  ayahs: QuranAyah[];
}

/** Ayat satu halaman dipecah per surah agar tiap surah tetap punya blok sendiri. */
function buildSegments(ayahs: QuranAyah[]): PageSegment[] {
  const segments: PageSegment[] = [];
  for (const ayah of ayahs) {
    const last = segments[segments.length - 1];
    if (last && last.surahId === ayah.s) {
      last.ayahs.push(ayah);
    } else {
      segments.push({ surahId: ayah.s, ayahs: [ayah] });
    }
  }
  return segments;
}

export default function QuranPageScreen() {
  const { page: pageParam } = useLocalSearchParams<{ page?: string }>();
  const router = useRouter();
  const { theme, fontSize, arabicFont, showTranslation, showLatin, quranViewMode } =
    useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const themeColors = colors[theme];
  // Mode per halaman mengunci font ke LPMQ Kemenag (standar mushaf RI),
  // sama seperti slider ukuran yang dimatikan di mode ini.
  const effectiveArabicFont = quranViewMode === 'page' ? 'lpmq' : arabicFont;
  const arabicFontRegular = getArabicFontFamily(effectiveArabicFont, 'regular');
  const arabicFontBold = getArabicFontFamily(effectiveArabicFont, 'bold');

  const pageNumber = Number(pageParam);
  const pageMeta = PAGE_BY_NUMBER[pageNumber];

  // Analytics: halaman yang benar-benar dibaca (bukan swipe lewat).
  useEffect(() => {
    if (!pageMeta) return;
    const timer = setTimeout(() => {
      track('quran_page', {
        menu: 'quran',
        page: pageNumber,
        surah: pageMeta.surahStart,
        juz: pageMeta.juz[0],
      });
    }, 2000);
    return () => clearTimeout(timer);
  }, [pageNumber, pageMeta]);
  const [ayahs, setAyahs] = useState<QuranAyah[]>([]);

  useEffect(() => {
    let active = true;
    if (!PAGE_BY_NUMBER[pageNumber]) {
      setAyahs([]);
      return;
    }
    getAyahsForPage(pageNumber)
      .then((data) => {
        if (active) setAyahs(data);
      })
      .catch(() => {
        if (active) setAyahs([]);
      });
    return () => {
      active = false;
    };
  }, [pageNumber]);
  const segments = useMemo(() => buildSegments(ayahs), [ayahs]);
  const ayahByKey = useMemo(() => {
    const map = new Map<string, QuranAyah>();
    for (const ayah of ayahs) map.set(`${ayah.s}-${ayah.a}`, ayah);
    return map;
  }, [ayahs]);
  const firstAyah = ayahs[0];
  const mushafLines = getMushafLinesForPage(pageNumber);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bookmark, setBookmark] = useState<QuranPosition | null>(null);
  const [activeAyah, setActiveAyah] = useState<QuranAyah | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  // Mode layar bersih: KETUK di area baca = sembunyikan/tampilkan Navbar+toolbar.
  // TEKAN LAMA kata ayat = menu ayat. Dua gesture berbeda, tanpa jeda balapan:
  // long-press pada kata menyalakan flag ini SEBELUM jari diangkat, sehingga
  // touch-end tidak ikut men-toggle. Ukuran teks TIDAK berubah.
  const [chromeVisible, setChromeVisibleState] = useState(lastChromeVisible);
  const setChromeVisible = useCallback(
    (updater: boolean | ((prev: boolean) => boolean)) => {
      setChromeVisibleState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        lastChromeVisible = next;
        return next;
      });
    },
    []
  );
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const wordActionRef = useRef(false);
  const wordLongPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Pager geser: dragX mengikuti jari, halaman tetangga tampil bersebelahan.
  const [dragX] = useState(() => new Animated.Value(0));
  const [dragDirection, setDragDirection] = useState(0); // 1 = berikutnya, -1 = sebelumnya
  const dragDirectionRef = useRef(0);
  const navigatingRef = useRef(false);
  const setDragSign = useCallback((sign: number) => {
    if (dragDirectionRef.current !== sign) {
      dragDirectionRef.current = sign;
      setDragDirection(sign);
    }
  }, []);

  // Mode mushaf full-bleed: padding konten + padding frame total ≈16-20dp
  // agar lebar teks maksimal (huruf bisa lebih besar). Mode cadangan tetap.
  const horizontalPad = mushafLines
    ? width < 480
      ? spacing.xs + 2
      : spacing.sm + 2
    : width < 480
      ? spacing.sm + 2
      : spacing.md;
  const pageFontSize = fontSize + 1;
  const pageLineHeight = Math.round(pageFontSize * 1.95);
  // Rasio line-height mushaf tetap 2,0× untuk semua halaman; ukuran huruf
  // terkunci global di MushafPageView (lebar/tinggi layar saja).
  const mushafLineHeight = Math.round(pageFontSize * 2.0);
  const markerSize = Math.round(pageFontSize * 0.95);
  const metaFontSize = Math.max(10, Math.round(fontSize * 0.42));

  useEffect(() => {
    let active = true;
    getBookmark()
      .then((saved) => {
        if (active) setBookmark(saved);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pageNumber]);

  useEffect(() => {
    if (!pageMeta || !firstAyah) return;
    saveLastRead({
      surah: firstAyah.s,
      ayah: firstAyah.a,
      page: pageNumber,
      juz: firstAyah.jz,
      mode: 'page',
    }).catch(() => {});
    setActiveAyah(null);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [pageMeta, pageNumber, firstAyah]);

  const isBookmarked = useCallback(
    (ayah: QuranAyah) =>
      Boolean(bookmark && bookmark.surah === ayah.s && bookmark.ayah === ayah.a),
    [bookmark]
  );

  // Dipanggil dari TEKAN LAMA kata (bukan ketuk): tandai agar lepasnya jari
  // tidak ikut men-toggle layar bersih.
  const handleSelectAyah = useCallback((ayah: QuranAyah) => {
    wordActionRef.current = true;
    setActiveAyah(ayah);
  }, []);

  const handleSelectAyahByKey = useCallback(
    (surah: number, ayah: number) => {
      wordActionRef.current = true;
      const found = ayahByKey.get(`${surah}-${ayah}`);
      if (found) setActiveAyah(found);
    },
    [ayahByKey]
  );

  // Long-press manual (timer onPressIn) untuk mode cadangan: onLongPress
  // bawaan tidak andal di WebView/browser.
  const clearWordLongPress = useCallback(() => {
    if (wordLongPressTimerRef.current) {
      clearTimeout(wordLongPressTimerRef.current);
      wordLongPressTimerRef.current = null;
    }
  }, []);
  const startWordLongPress = useCallback(
    (ayah: QuranAyah) => {
      clearWordLongPress();
      wordLongPressTimerRef.current = setTimeout(() => {
        wordLongPressTimerRef.current = null;
        handleSelectAyah(ayah);
      }, 450);
    },
    [clearWordLongPress, handleSelectAyah]
  );

  const isBookmarkedByKey = useCallback(
    (surah: number, ayah: number) => {
      const found = ayahByKey.get(`${surah}-${ayah}`);
      return found ? isBookmarked(found) : false;
    },
    [ayahByKey, isBookmarked]
  );

  const toggleBookmark = useCallback(async (ayah: QuranAyah) => {
    if (isBookmarked(ayah)) {
      await clearBookmark();
      setBookmark(null);
      return;
    }
    const saved = await saveBookmark({
      surah: ayah.s,
      ayah: ayah.a,
      page: pageNumber,
      juz: ayah.jz,
      mode: 'page',
    });
    setBookmark(saved);
  }, [isBookmarked, pageNumber]);

  const goToPage = (nextPage: number) => {
    if (nextPage < 1 || nextPage > TOTAL_PAGES) return;
    router.replace({
      pathname: '/quran/page/[page]',
      params: { page: String(nextPage) },
    });
  };

  // Kembali ke posisi semula bila swipe dibatalkan/di bawah ambang.
  const springBack = useCallback(() => {
    Animated.spring(dragX, {
      toValue: 0,
      useNativeDriver: true,
      speed: 20,
      bounciness: 4,
    }).start(() => setDragSign(0));
  }, [dragX, setDragSign]);

  // Animasi lanjut ke halaman tujuan (sign +1 = berikutnya, -1 = sebelumnya):
  // halaman aktif bergeser penuh searah swipe, lalu navigasi.
  const animateToPage = useCallback(
    (sign: 1 | -1) => {
      if (navigatingRef.current) return;
      const target = sign > 0 ? pageNumber + 1 : pageNumber - 1;
      if (target < 1 || target > TOTAL_PAGES) {
        springBack();
        return;
      }
      navigatingRef.current = true;
      setDragSign(sign);
      Animated.timing(dragX, {
        toValue: sign * width,
        duration: 240,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) goToPage(target);
      });
    },
    // goToPage dibuat ulang tiap render; responder di-refresh lewat pageNumber.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pageNumber, width, dragX, setDragSign, springBack]
  );

  // Swipe halaman mengikuti jari sesuai arah baca Arab: geser kiri→kanan
  // (dx > 0) menarik halaman BERIKUTNYA dari kiri, kanan→kiri SEBELUMNYA.
  // Hanya tangkap gerak dominan horizontal agar scroll vertikal & ketuk
  // ayat tidak terganggu. Di tepi (hal. 1/604) arah keluar tidak ditangkap.
  const pageSwipeResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => {
          if (Math.abs(g.dx) <= 14 || Math.abs(g.dx) <= Math.abs(g.dy) * 1.5) {
            return false;
          }
          return g.dx > 0 ? pageNumber < TOTAL_PAGES : pageNumber > 1;
        },
        onPanResponderMove: (_, g) => {
          setDragSign(g.dx >= 0 ? 1 : -1);
          dragX.setValue(g.dx);
        },
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) >= 70) {
            animateToPage(g.dx > 0 ? 1 : -1);
          } else {
            springBack();
          }
        },
        onPanResponderTerminate: () => springBack(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pageNumber, dragX, setDragSign, animateToPage, springBack]
  );

  // Halaman baru termuat: reset posisi pager saja. Mode layar bersih
  // DIPERTAHANKAN antar-halaman sampai pengguna mengetuk lagi.
  useEffect(() => {
    dragX.setValue(0);
    dragDirectionRef.current = 0;
    setDragDirection(0);
    navigatingRef.current = false;
    wordActionRef.current = false;
  }, [pageNumber, dragX]);

  if (!pageMeta) {
    return <QuranNotFound navbarTitle="Halaman" message="Halaman tidak ditemukan." />;
  }

  const startBookmarked = firstAyah ? isBookmarked(firstAyah) : false;
  const showExtraText = showTranslation || showLatin;

  // Tinggi area baca = tinggi layar − Navbar − toolbar bawah − padding.
  // Dipakai MushafPageView agar 15 baris muat satu layar tanpa scroll.
  const isMushafMode = Boolean(mushafLines);
  const navbarHeight =
    Math.max(insets.top, spacing.sm) +
    spacing.xs + // paddingTop ekstra di Navbar
    (spacing.xs + 2) + // paddingBottom Navbar
    44 + // minHeight baris Navbar (subtitle sudah termasuk di dalamnya)
    1; // borderBottom
  const toolbarHeight =
    (spacing.xs + 2) + 44 + Math.max(insets.bottom, spacing.xs);
  const frameVerticalPad = isMushafMode ? spacing.xs * 2 : (spacing.sm + 2) * 2;
  const bodyVerticalPad = isMushafMode ? spacing.xs * 2 : (spacing.sm + 2) * 2;
  const mushafAvailableHeight = Math.max(
    200,
    height -
      navbarHeight -
      toolbarHeight -
      (spacing.sm + 2) - // paddingTop konten
      spacing.sm - // paddingBottom konten
      frameVerticalPad -
      bodyVerticalPad -
      (!pageMeta.catchWord ? 26 : 0) // baris penanda akhir mushaf (harap. terakhir saja)
  );

  // Halaman tetangga untuk pager geser (hanya mode mushaf yang punya baris statis).
  const neighborPageNumber = dragDirection > 0 ? pageNumber + 1 : pageNumber - 1;
  const neighborLines =
    dragDirection !== 0
      ? getMushafLinesForPage(neighborPageNumber)
      : undefined;
  const neighborTranslateX = Animated.subtract(dragX, dragDirection * width);

  return (
    <AppShell maxWidth={680}>
      {chromeVisible ? (
        <Navbar
          title={`Halaman ${pageNumber}`}
          subtitle={
            isMushafMode
              ? `${getPageJuzLabel(pageMeta)} · ${getSurahName(pageMeta.surahStart)}`
              : undefined
          }
          showBack
          showReadingSettings
          onOpenReadingSettings={() => setSettingsOpen(true)}
        />
      ) : null}

      <View style={styles.scrollWrap} {...pageSwipeResponder.panHandlers}>
      {/* Halaman tetangga untuk efek pager saat swipe */}
      {neighborLines ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pagerPane,
            {
              backgroundColor: themeColors.background,
              transform: [{ translateX: neighborTranslateX }],
            },
          ]}
        >
          <View
            style={[
              styles.content,
              {
                flex: 1,
                paddingHorizontal: horizontalPad,
                justifyContent: chromeVisible ? 'flex-start' : 'center',
              },
            ]}
          >
            {/* Padding persis sama dengan halaman aktif agar lebar teks,
                ukuran huruf terkunci, dan tinggi blok identik saat swipe. */}
            <View style={[styles.pageFrame, styles.pageFrameMushaf]}>
              <View style={[styles.pageBody, styles.pageBodyMushaf]}>
              <MushafPageView
                pageNumber={neighborPageNumber}
                lines={neighborLines}
                isBookmarked={isBookmarkedByKey}
                onSelectAyah={handleSelectAyahByKey}
                fontSize={pageFontSize}
                lineHeight={mushafLineHeight}
                availableHeight={mushafAvailableHeight}
                fontFamily={arabicFontRegular}
                fontFamilyBold={arabicFontBold}
                textColor={themeColors.text}
                primaryColor={themeColors.primary}
                accentColor={theme === 'dark' ? '#C5A880' : '#A27B36'}
                highlightColor={theme === 'dark' ? 'rgba(52, 211, 153, 0.18)' : '#FEF3C7'}
                bandBg={themeColors.surface}
              />
              </View>
            </View>
          </View>
        </Animated.View>
      ) : null}

      <Animated.View
        style={[styles.pagerCurrent, { transform: [{ translateX: dragX }] }]}
      >
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal: horizontalPad,
            // Mode bersih: blok teks di tengah vertikal (seperti NU Online),
            // bukan menempel atas. Halaman panjang tidak terpengaruh.
            flexGrow: 1,
            justifyContent: chromeVisible ? 'flex-start' : 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
        onTouchStart={(e) => {
          wordActionRef.current = false;
          const t = e.nativeEvent.touches?.[0];
          touchStartRef.current = t ? { x: t.pageX, y: t.pageY } : null;
        }}
        onTouchEnd={(e) => {
          const start = touchStartRef.current;
          const t = e.nativeEvent.changedTouches?.[0];
          touchStartRef.current = null;
          if (!start || !t) return;
          const moved = Math.max(
            Math.abs(t.pageX - start.x),
            Math.abs(t.pageY - start.y)
          );
          if (moved >= 14) return;
          // Tekan lama kata ayat barusan terjadi (flag menyala sebelum jari
          // diangkat) → sheet ayat yang tampil, JANGAN toggle layar bersih.
          if (wordActionRef.current) {
            wordActionRef.current = false;
            return;
          }
          setChromeVisible((v) => !v);
        }}
      >
        {/* Lembar mushaf: satu blok teks mengalir, dibingkai seperti halaman cetak.
            Info "15 baris mengikuti mushaf cetak" kini ada di Pengaturan Bacaan. */}
        <View
          style={[
            styles.pageFrame,
            {
              backgroundColor: themeColors.card,
              borderColor: themeColors.accentGold,
              shadowColor: themeColors.shadow,
            },
            // Mode mushaf: borderless full-bleed, header pindah ke Navbar.
            isMushafMode && styles.pageFrameMushaf,
          ]}
        >
          {!isMushafMode ? (
          <View style={styles.pageHeader}>
            <Text
              style={[styles.pageHeaderMeta, { color: themeColors.textSecondary, fontSize: metaFontSize }]}
              numberOfLines={1}
            >
              {getPageJuzLabel(pageMeta)}
            </Text>
            <Text
              style={[
                styles.pageHeaderSurah,
                {
                  color: themeColors.primary,
                  fontFamily: arabicFontBold,
                  fontSize: Math.round(fontSize * 0.72),
                },
              ]}
              numberOfLines={1}
            >
              {getSurahArabicName(pageMeta.surahStart)}
            </Text>
            <Text
              style={[styles.pageHeaderMeta, { color: themeColors.textSecondary, fontSize: metaFontSize }]}
              numberOfLines={1}
            >
              {toArabicDigits(pageNumber)}
            </Text>
          </View>
          ) : null}

          <View
            style={[
              styles.pageBody,
              { borderColor: theme === 'dark' ? 'rgba(197, 168, 128, 0.35)' : 'rgba(162, 123, 54, 0.35)' },
              isMushafMode && styles.pageBodyMushaf,
            ]}
          >
            {mushafLines ? (
              <MushafPageView
                pageNumber={pageNumber}
                lines={mushafLines}
                isBookmarked={isBookmarkedByKey}
                onSelectAyah={handleSelectAyahByKey}
                fontSize={pageFontSize}
                lineHeight={mushafLineHeight}
                availableHeight={mushafAvailableHeight}
                fontFamily={arabicFontRegular}
                fontFamilyBold={arabicFontBold}
                textColor={themeColors.text}
                primaryColor={themeColors.primary}
                accentColor={theme === 'dark' ? '#C5A880' : '#A27B36'}
                highlightColor={theme === 'dark' ? 'rgba(52, 211, 153, 0.18)' : '#FEF3C7'}
                bandBg={themeColors.surface}
              />
            ) : (
            segments.map((segment) => {
              const first = segment.ayahs[0];
              const startsSurah = first.a === 1;
              const showBismillah =
                startsSurah && segment.surahId !== 1 && segment.surahId !== 9;

              return (
                <View key={`${segment.surahId}-${first.a}`} style={styles.segment}>
                  {startsSurah && (
                    <View
                      style={[
                        styles.surahBand,
                        { borderColor: themeColors.accentGold },
                      ]}
                    >
                      <Text
                        style={[
                          styles.surahBandText,
                          {
                            color: themeColors.primary,
                            fontFamily: arabicFontBold,
                            fontSize: Math.round(fontSize * 0.68),
                          },
                        ]}
                      >
                        {`سُورَةُ ${getSurahArabicName(segment.surahId)}`}
                      </Text>
                    </View>
                  )}

                  <Text
                    selectable={false}
                    style={[
                      styles.pageText,
                      {
                        color: themeColors.text,
                        fontFamily: arabicFontRegular,
                        fontSize: pageFontSize,
                        lineHeight: pageLineHeight,
                      },
                    ]}
                  >
                    {showBismillah ? (
                      <>
                        <Text
                          style={[
                            styles.bismillahInline,
                            { fontFamily: arabicFontRegular },
                          ]}
                        >
                          {BISMILLAH}
                        </Text>
                        {'\u00A0\u00A0'}
                      </>
                    ) : null}

                    {segment.ayahs.map((ayah) => {
                      const marked = isBookmarked(ayah);

                      return (
                        <Text
                          key={`${ayah.s}-${ayah.a}`}
                          selectable={false}
                          onPressIn={() => startWordLongPress(ayah)}
                          onPressOut={clearWordLongPress}
                          onLongPress={() => handleSelectAyah(ayah)}
                          style={[
                            marked && {
                              backgroundColor:
                                theme === 'dark'
                                  ? 'rgba(52, 211, 153, 0.18)'
                                  : '#FEF3C7',
                            },
                          ]}
                        >
                          {ayah.ar}
                          {'  '}
                          <AyahMarker
                            number={ayah.a}
                            size={markerSize}
                            color={theme === 'dark' ? '#C5A880' : '#A27B36'}
                            textColor={themeColors.text}
                          />
                          {'  '}
                        </Text>
                      );
                    })}
                  </Text>
                </View>
              );
            })
            )}
          </View>

          {/* Kata alihan dihapus. Baris ini hanya penanda akhir di halaman terakhir. */}
          {!pageMeta.catchWord ? (
            <Text
              style={[styles.endRow, { color: themeColors.calloutText }]}
            >
              Akhir mushaf · Halaman {TOTAL_PAGES}
            </Text>
          ) : null}
        </View>

        {showExtraText && (
          <View
            style={[
              styles.extraBlock,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
            ]}
          >
            <Text style={[styles.extraLabel, { color: themeColors.textSecondary }]}>
              {getPageSurahLabel(pageMeta)}
            </Text>
            {ayahs.map((ayah) => (
              <Text
                key={`extra-${ayah.s}-${ayah.a}`}
                style={[
                  styles.extraRow,
                  {
                    color: themeColors.text,
                    fontSize: Math.max(13, fontSize - 8),
                    lineHeight: Math.round(Math.max(13, fontSize - 8) * 1.55),
                  },
                ]}
              >
                <Text style={{ color: themeColors.primary, fontWeight: '800' }}>
                  {ayah.a}.{' '}
                </Text>
                {showLatin && ayah.lt ? `${ayah.lt}\n` : ''}
                {showTranslation ? ayah.tr : ''}
              </Text>
            ))}
          </View>
        )}

      </ScrollView>
      </Animated.View>

      {/* Mode bersih: hanya nomor halaman kecil di tengah bawah (seperti NU Online) */}
      {!chromeVisible ? (
        <Text
          pointerEvents="none"
          style={[
            styles.cleanPageNumber,
            {
              color: themeColors.textSecondary,
              bottom: Math.max(insets.bottom, spacing.xs) + 2,
            },
          ]}
        >
          {pageNumber}
        </Text>
      ) : null}
      </View>

      {/* Toolbar bawah tetap (pengganti BottomNav + tombol aksi + prev/next):
          ikon saja, selalu terlihat, tidak ikut scroll */}
      {chromeVisible ? (
      <View
        style={[
          styles.toolbar,
          {
            backgroundColor: themeColors.surface,
            borderTopColor: themeColors.border,
            paddingBottom: Math.max(insets.bottom, spacing.xs),
          },
        ]}
      >
        {/* Arah baca Arab: Berikutnya di kiri (‹), Sebelumnya di kanan (›) */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => animateToPage(1)}
          disabled={pageNumber >= TOTAL_PAGES}
          accessibilityRole="button"
          accessibilityLabel="Halaman berikutnya"
          accessibilityState={{ disabled: pageNumber >= TOTAL_PAGES }}
          style={[
            styles.toolbarButton,
            pageNumber >= TOTAL_PAGES && styles.toolbarButtonDisabled,
          ]}
        >
          <ChevronLeft color={themeColors.text} size={22} />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => firstAyah && toggleBookmark(firstAyah)}
          disabled={!firstAyah}
          accessibilityRole="button"
          accessibilityLabel="Tandai halaman ini"
          accessibilityState={{ selected: startBookmarked }}
          style={styles.toolbarButton}
        >
          {startBookmarked ? (
            <BookmarkCheck color={themeColors.primary} size={21} />
          ) : (
            <Bookmark color={themeColors.textSecondary} size={21} />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() =>
            router.push({
              pathname: '/quran/[surah]',
              params: {
                surah: String(pageMeta.surahStart),
                ayah: String(pageMeta.ayahStart),
              },
            })
          }
          accessibilityRole="button"
          accessibilityLabel="Buka surah pada halaman ini (baris per ayat)"
          style={styles.toolbarButton}
        >
          <BookOpen color={themeColors.textSecondary} size={21} />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() =>
            router.push({
              pathname: '/quran/juz/[juz]',
              params: { juz: String(pageMeta.juz[0] ?? 1) },
            })
          }
          accessibilityRole="button"
          accessibilityLabel={`Buka juz ${pageMeta.juz[0] ?? 1}`}
          style={styles.toolbarButton}
        >
          <Layers color={themeColors.textSecondary} size={21} />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => animateToPage(-1)}
          disabled={pageNumber <= 1}
          accessibilityRole="button"
          accessibilityLabel="Halaman sebelumnya"
          accessibilityState={{ disabled: pageNumber <= 1 }}
          style={[styles.toolbarButton, pageNumber <= 1 && styles.toolbarButtonDisabled]}
        >
          <ChevronRight color={themeColors.text} size={22} />
        </TouchableOpacity>
      </View>
      ) : null}

      <QuranAyahSheet
        ayah={activeAyah}
        bookmarked={Boolean(activeAyah && isBookmarked(activeAyah))}
        mode="page"
        onToggleBookmark={() => {
          if (activeAyah) toggleBookmark(activeAyah);
        }}
        onClose={() => setActiveAyah(null)}
      />

      <ReadingSettingsModal
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        showTranslationOption
        showLatinOption
        showViewModeOption
      />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  scrollWrap: {
    flex: 1,
  },
  pagerPane: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  pagerCurrent: {
    flex: 1,
  },
  cleanPageNumber: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingTop: spacing.sm + 2,
    paddingBottom: spacing.sm,
  },
  pageFrame: {
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    padding: spacing.sm + 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  // Mode mushaf: tanpa bingkai kartu — teks mendekati tepi layar.
  pageFrameMushaf: {
    borderWidth: 0,
    borderRadius: 0,
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: spacing.xs,
  },
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingBottom: spacing.xs + 2,
  },
  pageHeaderMeta: {
    fontWeight: '700',
    minWidth: 48,
  },
  pageHeaderSurah: {
    flex: 1,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  pageBody: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: spacing.sm + 2,
    gap: spacing.sm,
  },
  // Mode mushaf: garis atas/bawah frame dibuang, padding vertikal minimal.
  pageBodyMushaf: {
    borderTopWidth: 0,
    borderBottomWidth: 0,
    paddingVertical: spacing.xs,
  },
  segment: {
    gap: spacing.xs,
  },
  surahBand: {
    borderWidth: 1,
    borderRadius: borderRadius.sm,
    paddingVertical: 3,
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  surahBandText: {
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  pageText: {
    textAlign: 'justify',
    writingDirection: 'rtl',
    // Tekan lama = menu ayat aplikasi, bukan seleksi/copy bawaan browser/WebView.
    userSelect: 'none',
  },
  bismillahInline: {
    writingDirection: 'rtl',
  },
  endRow: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    paddingTop: spacing.xs + 2,
  },
  toolbar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: spacing.xs + 2,
    paddingHorizontal: spacing.sm,
  },
  toolbarButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbarButtonDisabled: {
    opacity: 0.35,
  },
  extraBlock: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    marginTop: spacing.sm + 2,
    gap: spacing.xs + 2,
  },
  extraLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  extraRow: {
    writingDirection: 'ltr',
  },
});
