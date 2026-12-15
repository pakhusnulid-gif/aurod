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

function isIntInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

function parsePosition(raw: string | null): QuranPosition | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<QuranPosition>;
    // Posisi tersimpan tidak dipercaya membabi buta: nilai korup/editan di
    // luar rentang (mis. surah 999, ayat 2.5) membuat kartu resume rusak.
    if (
      !data ||
      !isIntInRange(data.surah, 1, 114) ||
      !isIntInRange(data.ayah, 1, 286) ||
      !isIntInRange(data.page, 1, 604) ||
      !isIntInRange(data.juz, 1, 30)
    ) {
      return null;
    }
    return {
      surah: data.surah,
      ayah: data.ayah,
      page: data.page,
      juz: data.juz,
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
