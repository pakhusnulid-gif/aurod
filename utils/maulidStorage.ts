import AsyncStorage from '@react-native-async-storage/async-storage';
import { getMaulidKitab } from '@/constants/maulidData';

export interface MaulidBookmark {
  kitab: string;
  fasal: number;
  updatedAt: number;
}

const BOOKMARK_KEY = 'maulid:bookmark';
const SHOW_ARABIC_KEY = 'maulid:showArabic';

function parseBookmark(raw: string | null): MaulidBookmark | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<MaulidBookmark>;
    const kitab = typeof data.kitab === 'string' ? getMaulidKitab(data.kitab) : undefined;
    if (
      !kitab ||
      typeof data.fasal !== 'number' ||
      !Number.isInteger(data.fasal) ||
      data.fasal < 1 ||
      data.fasal > kitab.fasal.length
    ) {
      return null;
    }
    return {
      kitab: kitab.id,
      fasal: data.fasal,
      updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export async function getMaulidBookmark(): Promise<MaulidBookmark | null> {
  try {
    return parseBookmark(await AsyncStorage.getItem(BOOKMARK_KEY));
  } catch {
    return null;
  }
}

export async function saveMaulidBookmark(kitab: string, fasal: number): Promise<MaulidBookmark> {
  const payload: MaulidBookmark = { kitab, fasal, updatedAt: Date.now() };
  try {
    await AsyncStorage.setItem(BOOKMARK_KEY, JSON.stringify(payload));
  } catch {
    // Storage is best-effort; reading must keep working offline even if it fails.
  }
  return payload;
}

export async function clearMaulidBookmark(): Promise<void> {
  try {
    await AsyncStorage.removeItem(BOOKMARK_KEY);
  } catch {
    // Best-effort, sama seperti bookmark Al-Qur'an.
  }
}

export async function getMaulidShowArabic(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(SHOW_ARABIC_KEY)) !== 'false';
  } catch {
    return true;
  }
}

export function saveMaulidShowArabic(value: boolean): void {
  AsyncStorage.setItem(SHOW_ARABIC_KEY, value ? 'true' : 'false').catch(() => {});
}
