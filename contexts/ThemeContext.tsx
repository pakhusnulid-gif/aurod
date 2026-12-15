import React, { createContext, useState, useContext, useEffect, useMemo, useCallback, useRef } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ArabicFontKey,
  DEFAULT_ARABIC_FONT,
  isArabicFontKey,
} from '@/constants/arabicFonts';

type Theme = 'light' | 'dark';
export type QuranViewMode = 'page' | 'ayah';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  fontSize: number;
  setFontSize: (size: number) => void;
  arabicFont: ArabicFontKey;
  setArabicFont: (font: ArabicFontKey) => void;
  showTranslation: boolean;
  setShowTranslation: (value: boolean) => void;
  showLatin: boolean;
  setShowLatin: (value: boolean) => void;
  quranViewMode: QuranViewMode;
  setQuranViewMode: (mode: QuranViewMode) => void;
  hydrated: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const MIN_FONT_SIZE = 18;
export const MAX_FONT_SIZE = 40;
export const DEFAULT_FONT_SIZE = 24;

const STORAGE_KEYS = [
  'theme',
  'fontSize',
  'arabicFont',
  'showTranslation',
  'showLatin',
  'quranViewMode',
] as const;

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemTheme = useColorScheme();
  const [theme, setThemeState] = useState<Theme>(systemTheme === 'dark' ? 'dark' : 'light');
  const [fontSize, setFontSizeState] = useState(DEFAULT_FONT_SIZE);
  const [arabicFont, setArabicFontState] = useState<ArabicFontKey>(DEFAULT_ARABIC_FONT);
  const [showTranslation, setShowTranslationState] = useState(true);
  const [showLatin, setShowLatinState] = useState(true);
  const [quranViewMode, setQuranViewModeState] = useState<QuranViewMode>('page');
  const [hydrated, setHydrated] = useState(false);
  const hydratedRef = useRef(false);
  const fontWriteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Satu multiGet untuk semua pengaturan: nilai tersimpan diterapkan sekali
  // sekaligus sebelum UI interaktif tampil, jadi tidak ada kedipan tema dan
  // perubahan pengguna tidak tertimpa nilai lama yang datang belakangan.
  useEffect(() => {
    let isMounted = true;

    AsyncStorage.multiGet([...STORAGE_KEYS])
      .then((entries) => {
        if (!isMounted) return;
        const saved = Object.fromEntries(entries);
        const savedTheme = saved.theme;
        if (savedTheme === 'light' || savedTheme === 'dark') setThemeState(savedTheme);
        const parsedSize = Number(saved.fontSize);
        if (
          saved.fontSize &&
          Number.isFinite(parsedSize) &&
          parsedSize >= MIN_FONT_SIZE &&
          parsedSize <= MAX_FONT_SIZE
        ) {
          setFontSizeState(parsedSize);
        }
        if (isArabicFontKey(saved.arabicFont)) setArabicFontState(saved.arabicFont);
        if (saved.showTranslation === 'true' || saved.showTranslation === 'false') {
          setShowTranslationState(saved.showTranslation === 'true');
        }
        if (saved.showLatin === 'true' || saved.showLatin === 'false') {
          setShowLatinState(saved.showLatin === 'true');
        }
        if (saved.quranViewMode === 'page' || saved.quranViewMode === 'ayah') {
          setQuranViewModeState(saved.quranViewMode);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) {
          hydratedRef.current = true;
          setHydrated(true);
        }
      });

    return () => {
      isMounted = false;
      if (fontWriteTimer.current) clearTimeout(fontWriteTimer.current);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    if (!hydratedRef.current) return;
    const newTheme: Theme = theme === 'light' ? 'dark' : 'light';
    setThemeState(newTheme);
    AsyncStorage.setItem('theme', newTheme).catch(() => {});
  }, [theme]);

  const setFontSize = useCallback((size: number) => {
    if (!hydratedRef.current) return;
    const clamped = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(size)));
    setFontSizeState(clamped);
    // Slider memanggil ini di setiap tick; tulis ke storage hanya setelah
    // pengguna berhenti menggeser ~300ms, bukan puluhan kali per drag.
    if (fontWriteTimer.current) clearTimeout(fontWriteTimer.current);
    fontWriteTimer.current = setTimeout(() => {
      AsyncStorage.setItem('fontSize', clamped.toString()).catch(() => {});
    }, 300);
  }, []);

  const setArabicFont = useCallback((font: ArabicFontKey) => {
    if (!hydratedRef.current) return;
    setArabicFontState(font);
    AsyncStorage.setItem('arabicFont', font).catch(() => {});
  }, []);

  const setShowTranslation = useCallback((value: boolean) => {
    if (!hydratedRef.current) return;
    setShowTranslationState(value);
    AsyncStorage.setItem('showTranslation', String(value)).catch(() => {});
  }, []);

  const setShowLatin = useCallback((value: boolean) => {
    if (!hydratedRef.current) return;
    setShowLatinState(value);
    AsyncStorage.setItem('showLatin', String(value)).catch(() => {});
  }, []);

  const setQuranViewMode = useCallback((mode: QuranViewMode) => {
    if (!hydratedRef.current) return;
    setQuranViewModeState(mode);
    AsyncStorage.setItem('quranViewMode', mode).catch(() => {});
  }, []);

  const value = useMemo<ThemeContextType>(
    () => ({
      theme,
      toggleTheme,
      fontSize,
      setFontSize,
      arabicFont,
      setArabicFont,
      showTranslation,
      setShowTranslation,
      showLatin,
      setShowLatin,
      quranViewMode,
      setQuranViewMode,
      hydrated,
    }),
    [
      theme,
      toggleTheme,
      fontSize,
      setFontSize,
      arabicFont,
      setArabicFont,
      showTranslation,
      setShowTranslation,
      showLatin,
      setShowLatin,
      quranViewMode,
      setQuranViewMode,
      hydrated,
    ]
  );

  return (
    <ThemeContext.Provider value={value}>
      {hydrated ? children : null}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}

/** Ukuran font bacaan standar (Arab +4, terjemahan −4) untuk layar bacaan utama. */
export function useReadingFontSizes() {
  const { fontSize } = useTheme();
  return useMemo(() => {
    const arabicFontSize = fontSize + 4;
    const translationFontSize = Math.max(14, fontSize - 4);
    return {
      arabicFontSize,
      arabicLineHeight: Math.round(arabicFontSize * 1.85),
      translationFontSize,
      translationLineHeight: Math.round(translationFontSize * 1.55),
    };
  }, [fontSize]);
}
