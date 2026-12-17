import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '@/constants/supabase';

/**
 * Analytics anonim Aurod untuk dashboard admin.
 * - device_id: UUID acak per perangkat (tanpa identitas pengguna).
 * - session_id: UUID baru tiap aplikasi dibuka dari awal.
 * - Event diantrekan di AsyncStorage dan dikirim berkelompok;
 *   yang terjadi saat offline terkirim begitu online lagi.
 * - Semua kegagalan diam: analytics tidak boleh mengganggu membaca.
 */

export type AnalyticsEvent =
  | 'app_open'
  | 'menu_open'
  | 'quran_page'
  | 'quran_surah'
  | 'install_prompt'
  | 'install_click'
  | 'app_installed'
  | 'standalone_first_open'
  | 'bookmark_add'
  | 'theme_change'
  | 'font_change';

export interface AnalyticsData {
  menu?: string;
  page?: number;
  surah?: number;
  juz?: number;
  meta?: Record<string, unknown>;
}

interface QueuedEvent {
  device_id: string;
  session_id: string;
  event: AnalyticsEvent;
  menu: string | null;
  page: number | null;
  surah: number | null;
  juz: number | null;
  platform: string;
  standalone: boolean;
  referrer: string | null;
  meta: Record<string, unknown>;
}

const DEVICE_KEY = 'analytics_device_id';
const QUEUE_KEY = 'analytics_queue';
const STANDALONE_SEEN_KEY = 'analytics_standalone_seen';
const MAX_QUEUE = 500;

const sessionId = makeUuid();
let deviceIdPromise: Promise<string> | null = null;
let flushing = false;

function makeUuid(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function detectPlatform(): string {
  if (Platform.OS === 'android') return 'android';
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent || '';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  if (/android/i.test(ua)) return 'android';
  return 'desktop';
}

export function isStandalone(): boolean {
  if (Platform.OS !== 'web') return true;
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    nav.standalone === true
  );
}

function referrerHost(): string | null {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null;
  try {
    if (!document.referrer) return null;
    const host = new URL(document.referrer).hostname;
    return host && host !== window.location.hostname ? host.slice(0, 120) : null;
  } catch {
    return null;
  }
}

async function getDeviceId(): Promise<string> {
  if (!deviceIdPromise) {
    deviceIdPromise = (async () => {
      try {
        const existing = await AsyncStorage.getItem(DEVICE_KEY);
        if (existing) return existing;
        const id = makeUuid();
        await AsyncStorage.setItem(DEVICE_KEY, id);
        return id;
      } catch {
        return makeUuid();
      }
    })();
  }
  return deviceIdPromise;
}

async function readQueue(): Promise<QueuedEvent[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeQueue(queue: QueuedEvent[]): Promise<void> {
  try {
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-MAX_QUEUE)));
  } catch {
    // abaikan
  }
}

async function postEvents(events: QueuedEvent[]): Promise<Response> {
  return fetch(`${SUPABASE_URL}/rest/v1/analytics_events`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(events),
  });
}

/**
 * Penolakan permanen dari server (mis. 400 check constraint untuk nilai
 * menu baru yang belum dikenal skema): mengulang event yang sama tidak
 * akan pernah berhasil, jadi event dibuang agar tidak jadi antrean racun
 * yang memenuhi console dengan error berulang. 401/403/408/429 dan 5xx
 * dianggap sementara (auth/rate-limit/server) dan tetap diantrekan,
 * begitu juga kegagalan jaringan.
 */
function isPermanentRejection(status: number): boolean {
  return status >= 400 && status < 500 && ![401, 403, 408, 429].includes(status);
}

export async function flushAnalytics(): Promise<void> {
  if (flushing) return;
  flushing = true;
  try {
    const queue = await readQueue();
    if (queue.length === 0) return;
    let res: Response;
    try {
      res = await postEvents(queue);
    } catch {
      return; // offline — antrean tetap tersimpan
    }
    if (res.ok) {
      // Buang hanya yang terkirim; event yang masuk selama pengiriman tetap antre.
      const current = await readQueue();
      await writeQueue(current.slice(queue.length));
      return;
    }
    if (!isPermanentRejection(res.status)) return; // sementara — coba lagi nanti
    if (queue.length === 1) {
      const current = await readQueue();
      await writeQueue(current.slice(1));
      return;
    }
    // Batch campuran ditolak: kirim ulang satu per satu supaya event yang
    // sah tetap tercatat dan hanya yang ditolak permanen yang dibuang.
    const keep: QueuedEvent[] = [];
    for (const event of queue) {
      try {
        const single = await postEvents([event]);
        if (!single.ok && !isPermanentRejection(single.status)) keep.push(event);
      } catch {
        keep.push(event); // jaringan putus di tengah — simpan untuk nanti
      }
    }
    const current = await readQueue();
    await writeQueue([...keep, ...current.slice(queue.length)]);
  } catch {
    // diam — analytics tidak boleh mengganggu membaca
  } finally {
    flushing = false;
  }
}

export function track(event: AnalyticsEvent, data: AnalyticsData = {}): void {
  void (async () => {
    try {
      const deviceId = await getDeviceId();
      const queue = await readQueue();
      queue.push({
        device_id: deviceId,
        session_id: sessionId,
        event,
        menu: data.menu ?? null,
        page: data.page ?? null,
        surah: data.surah ?? null,
        juz: data.juz ?? null,
        platform: detectPlatform(),
        standalone: isStandalone(),
        referrer: referrerHost(),
        meta: data.meta ?? {},
      });
      await writeQueue(queue);
      void flushAnalytics();
    } catch {
      // diam
    }
  })();
}

let appOpenTracked = false;

/** Dipanggil sekali dari root layout. */
export function trackAppOpen(): void {
  if (appOpenTracked) return;
  appOpenTracked = true;
  track('app_open');
  if (isStandalone()) {
    void (async () => {
      try {
        const seen = await AsyncStorage.getItem(STANDALONE_SEEN_KEY);
        if (!seen) {
          await AsyncStorage.setItem(STANDALONE_SEEN_KEY, 'true');
          track('standalone_first_open');
        }
      } catch {
        // abaikan
      }
    })();
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.addEventListener('online', () => void flushAnalytics());
  }
}
