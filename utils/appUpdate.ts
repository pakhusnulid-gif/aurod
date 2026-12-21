import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Pemberitahuan update khusus APK Android.
 *
 * Sumber versi terbaru: public/version.json di repo, dibaca APK dari
 * raw GitHub branch main. Setiap rilis berikutnya cukup ubah file itu
 * (dan halaman /unduh) — tanpa endpoint baru dan tanpa rate limit API.
 * Gagal/offline = diam, tidak mengganggu pemakaian.
 */
export const VERSION_JSON_URL =
  'https://raw.githubusercontent.com/pakhusnulid-gif/aurod/main/public/version.json';
export const DEFAULT_UPDATE_URL = 'https://aurod-annidhomiyyah.web.id/unduh';
export const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 jam

const LAST_CHECK_KEY = 'aurod.update.lastCheckAt';
const LATEST_KEY = 'aurod.update.latest';
const DISMISSED_KEY = 'aurod.update.dismissedVersion';

export interface LatestVersion {
  version: string;
  url: string;
}

/** "1.0.2" / "v1.0.2" -> [1,0,2]; tidak valid -> null. */
export function parseVersion(value: unknown): number[] | null {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^v?(\d+)\.(\d+)\.(\d+)$/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** >0 bila a lebih baru dari b, <0 bila lebih lama, 0 bila sama/tidak valid. */
export function compareVersions(a: string, b: string): number {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

export function isNewerVersion(latest: string, current: string): boolean {
  return compareVersions(latest, current) > 0;
}

export function shouldCheckForUpdate(
  lastCheckAt: number | null,
  now: number,
  intervalMs: number = UPDATE_CHECK_INTERVAL_MS
): boolean {
  if (!lastCheckAt || !Number.isFinite(lastCheckAt)) return true;
  return now - lastCheckAt >= intervalMs;
}

/** Penutupan diingat per versi: versi sama tidak muncul lagi, versi berikutnya muncul. */
export function isDismissedVersion(dismissed: string | null, latest: string): boolean {
  return dismissed !== null && compareVersions(dismissed, latest) === 0 && parseVersion(latest) !== null;
}

export function parseLatestVersion(payload: unknown): LatestVersion | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as { version?: unknown; url?: unknown };
  if (!parseVersion(obj.version)) return null;
  const url =
    typeof obj.url === 'string' && /^https:\/\//.test(obj.url) ? obj.url : DEFAULT_UPDATE_URL;
  return { version: (obj.version as string).trim().replace(/^v/, ''), url };
}

type FetchFn = (url: string, init?: { signal?: AbortSignal }) => Promise<{
  ok: boolean;
  json: () => Promise<unknown>;
}>;

export async function fetchLatestVersion(
  fetchFn: FetchFn = fetch as unknown as FetchFn,
  now: number = Date.now()
): Promise<LatestVersion | null> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const response = await fetchFn(`${VERSION_JSON_URL}?t=${now}`, {
      signal: controller?.signal,
    });
    if (!response.ok) return null;
    return parseLatestVersion(await response.json());
  } catch {
    return null; // offline/gagal: diam saja
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Kembalikan info versi terbaru bila lebih baru dari versi berjalan dan
 * belum ditutup pengguna untuk versi itu; selain itu null.
 * Cek jaringan paling sering sekali per 6 jam; di antaranya memakai
 * hasil terakhir yang tersimpan agar banner tetap konsisten.
 */
export async function checkForUpdate(
  currentVersion: string,
  now: number = Date.now(),
  fetchFn?: FetchFn
): Promise<LatestVersion | null> {
  try {
    const [lastCheckRaw, latestRaw, dismissed] = await Promise.all([
      AsyncStorage.getItem(LAST_CHECK_KEY),
      AsyncStorage.getItem(LATEST_KEY),
      AsyncStorage.getItem(DISMISSED_KEY),
    ]);
    const lastCheckAt = lastCheckRaw ? Number(lastCheckRaw) : null;
    let latest: LatestVersion | null = null;
    if (latestRaw) {
      try {
        latest = parseLatestVersion(JSON.parse(latestRaw));
      } catch {
        latest = null;
      }
    }
    if (shouldCheckForUpdate(lastCheckAt, now)) {
      const fetched = await fetchLatestVersion(fetchFn, now);
      await AsyncStorage.setItem(LAST_CHECK_KEY, String(now)).catch(() => {});
      if (fetched) {
        latest = fetched;
        await AsyncStorage.setItem(LATEST_KEY, JSON.stringify(fetched)).catch(() => {});
      }
    }
    if (!latest) return null;
    if (!isNewerVersion(latest.version, currentVersion)) return null;
    if (isDismissedVersion(dismissed, latest.version)) return null;
    return latest;
  } catch {
    return null;
  }
}

export async function dismissUpdateVersion(version: string): Promise<void> {
  await AsyncStorage.setItem(DISMISSED_KEY, version).catch(() => {});
}
