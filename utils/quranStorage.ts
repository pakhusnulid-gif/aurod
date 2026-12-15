import AsyncStorage from '@react-native-async-storage/async-storage';

export type QuranReadMode = 'surah' | 'page';

export interface QuranPosition {
  surah: number;
  ayah: number;
  page: number;
  juz: number;
  mode: QuranReadMode;
  updatedAt: number;
}

const LAST_READ_KEY = 'quran:lastRead';
const BOOKMARK_KEY = 'quran:bookmark';

function parsePosition(raw: string | null): QuranPosition | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<QuranPosition>;
    if (!data || typeof data.surah !== 'number' || typeof data.page !== 'number') {
      return null;
    }
    return {
      surah: data.surah,
      ayah: typeof data.ayah === 'number' && data.ayah > 0 ? data.ayah : 1,
      page: data.page,
      juz: typeof data.juz === 'number' && data.juz > 0 ? data.juz : 1,
      mode: data.mode === 'page' ? 'page' : 'surah',
      updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

async function getPosition(key: string): Promise<QuranPosition | null> {
  try {
    return parsePosition(await AsyncStorage.getItem(key));
  } catch {
    return null;
  }
}

async function setPosition(
  key: string,
  position: Omit<QuranPosition, 'updatedAt'>
): Promise<QuranPosition> {
  const payload: QuranPosition = { ...position, updatedAt: Date.now() };
  try {
    await AsyncStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Storage is best-effort; reading must keep working offline even if it fails.
  }
  return payload;
}

export function getLastRead(): Promise<QuranPosition | null> {
  return getPosition(LAST_READ_KEY);
}

export function saveLastRead(
  position: Omit<QuranPosition, 'updatedAt'>
): Promise<QuranPosition> {
  return setPosition(LAST_READ_KEY, position);
}

export function getBookmark(): Promise<QuranPosition | null> {
  return getPosition(BOOKMARK_KEY);
}

export function saveBookmark(
  position: Omit<QuranPosition, 'updatedAt'>
): Promise<QuranPosition> {
  return setPosition(BOOKMARK_KEY, position);
}

export async function clearBookmark(): Promise<void> {
  try {
    await AsyncStorage.removeItem(BOOKMARK_KEY);
  } catch {
    // Ignore storage failures.
  }
}
