import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  ADMIN_EMAIL,
} from '@/constants/supabase';
import { SURAH_BY_ID } from '@/constants/quran';

/**
 * Dashboard admin tersembunyi di /admin.
 * Login Google lewat Supabase Auth; data hanya terbaca bila email
 * sama dengan ADMIN_EMAIL (ditegakkan juga oleh RLS di database).
 */

const SESSION_KEY = 'admin_supabase_session';

interface Session {
  access_token: string;
  refresh_token?: string;
  expires_at?: number;
  email?: string;
}

interface Overview {
  installs: number;
  installs_ios_est: number;
  devices: number;
  sessions: number;
  quran_pages: number;
  today_devices: number;
  today_sessions: number;
}

interface DailyRow {
  day: string;
  sessions: number;
  devices: number;
  installs: number;
  quran_pages: number;
}

interface MenuRow {
  menu: string;
  opens: number;
}

interface QuranTop {
  top_pages: { page: number; reads: number }[];
  top_surahs: { surah: number; opens: number }[];
  top_juz: { juz: number; reads: number }[];
}

interface HoursPlatforms {
  hours: { hour: number; sessions: number }[];
  platforms: { platform: string; devices: number }[];
  standalone_sessions: number;
  total_sessions: number;
}

const MENU_LABELS: Record<string, string> = {
  beranda: 'Beranda',
  quran: "Al-Qur'an",
  yasin: 'Yasin',
  tahlil: 'Tahlil',
  tawassul: 'Tawassul',
  sholawat_fatih: 'Sholawat Fatih',
  aurod: 'Aurod',
  maulid: 'Maulid',
};

const TABS = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'menu', label: 'Menu' },
  { id: 'quran', label: "Qur'an" },
  { id: 'perangkat', label: 'Perangkat' },
] as const;

type AdminTab = (typeof TABS)[number]['id'];

const RANGES = [
  { label: '7 hari', days: 7 },
  { label: '30 hari', days: 30 },
  { label: '90 hari', days: 90 },
  { label: 'Semua', days: 0 },
];

function fmt(n: number | undefined): string {
  return (n ?? 0).toLocaleString('id-ID');
}

interface HttpError extends Error {
  status?: number;
}

async function rpc<T>(fn: string, days: number, token: string): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ p_days: days }),
  });
  if (!res.ok) {
    const err = new Error(`${fn}: HTTP ${res.status}`) as HttpError;
    err.status = res.status;
    throw err;
  }
  return (await res.json()) as T;
}

/** Token akses Supabase berumur ±1 jam; anggap kedaluwarsa bila sisa <60 detik
 *  atau waktu kedaluwarsanya tidak diketahui (sesi lama). */
function isExpiring(session: Session): boolean {
  if (!session.expires_at) return true;
  return session.expires_at - Math.floor(Date.now() / 1000) < 60;
}

async function fetchEmail(token: string): Promise<string | undefined> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error('sesi tidak valid');
  const user = (await res.json()) as { email?: string };
  return user.email;
}

/** Tukar refresh_token dengan token akses baru. Refresh token berputar,
 *  jadi yang terbaru selalu disimpan. Email diverifikasi ulang dari server. */
async function refreshSession(session: Session): Promise<Session> {
  if (!session.refresh_token) throw new Error('tidak ada refresh token');
  const res = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
    {
      method: 'POST',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    }
  );
  if (!res.ok) throw new Error(`refresh gagal: HTTP ${res.status}`);
  const data = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    user?: { email?: string };
  };
  const email = data.user?.email ?? (await fetchEmail(data.access_token));
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token ?? session.refresh_token,
    expires_at:
      Math.floor(Date.now() / 1000) + Number(data.expires_in ?? 3600),
    email,
  };
}

export default function AdminScreen() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [days, setDays] = useState(30);
  const [tab, setTab] = useState<AdminTab>('ringkasan');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [daily, setDaily] = useState<DailyRow[]>([]);
  const [menus, setMenus] = useState<MenuRow[]>([]);
  const [quranTop, setQuranTop] = useState<QuranTop | null>(null);
  const [hoursPlatforms, setHoursPlatforms] = useState<HoursPlatforms | null>(null);

  // Tangkap token dari redirect Google (#access_token=...) atau sesi tersimpan.
  useEffect(() => {
    void (async () => {
      try {
        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.hash) {
          const params = new URLSearchParams(window.location.hash.slice(1));
          const access = params.get('access_token');
          if (access) {
            const s: Session = {
              access_token: access,
              refresh_token: params.get('refresh_token') ?? undefined,
              expires_at:
                Math.floor(Date.now() / 1000) + Number(params.get('expires_in') ?? 3600),
            };
            await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(s));
            window.history.replaceState(null, '', window.location.pathname);
            setSession(s);
            setChecking(false);
            return;
          }
        }
        const raw = await AsyncStorage.getItem(SESSION_KEY);
        if (raw) {
          const stored = JSON.parse(raw) as Session;
          if (isExpiring(stored)) {
            if (stored.refresh_token) {
              try {
                const renewed = await refreshSession(stored);
                await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(renewed));
                setSession(renewed);
                return;
              } catch {
                // jatuh ke sesi berakhir di bawah
              }
            }
            // Sesi lama tanpa refresh token / refresh gagal: login ulang,
            // bukan dashboard angka 0 dengan error 401 berulang.
            await AsyncStorage.removeItem(SESSION_KEY);
            setNotice('Sesi berakhir, silakan masuk lagi.');
            return;
          }
          setSession(stored);
        }
      } catch {
        // abaikan
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  // Pastikan email sesi adalah admin.
  useEffect(() => {
    if (!session || session.email) return;
    void (async () => {
      try {
        const email = await fetchEmail(session.access_token);
        const s = { ...session, email };
        await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(s));
        setSession(s);
      } catch {
        // Token mungkin kedaluwarsa: coba refresh sekali sebelum menyerah.
        try {
          const renewed = await refreshSession(session);
          await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(renewed));
          setSession(renewed);
        } catch {
          await AsyncStorage.removeItem(SESSION_KEY);
          setSession(null);
          setNotice('Sesi berakhir, silakan masuk lagi.');
        }
      }
    })();
  }, [session]);

  const isAdmin = session?.email === ADMIN_EMAIL;

  const expireSession = useCallback(async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    setSession(null);
    setOverview(null);
    setDaily([]);
    setMenus([]);
    setQuranTop(null);
    setHoursPlatforms(null);
    setError(null);
    setNotice('Sesi berakhir, silakan masuk lagi.');
  }, []);

  const load = useCallback(async () => {
    if (!session || !isAdmin) return;
    setLoading(true);
    setError(null);
    const fetchAll = async (token: string) => {
      const [ov, dy, mn, qt, hp] = await Promise.all([
        rpc<Overview>('stats_overview', days, token),
        rpc<DailyRow[]>('stats_daily', days === 0 ? 30 : Math.min(days, 30), token),
        rpc<MenuRow[]>('stats_menus', days, token),
        rpc<QuranTop>('stats_quran_top', days, token),
        rpc<HoursPlatforms>('stats_hours_platforms', days, token),
      ]);
      setOverview(ov);
      setDaily(dy);
      setMenus(mn);
      setQuranTop(qt);
      setHoursPlatforms(hp);
    };
    try {
      let current = session;
      if (isExpiring(current)) {
        if (!current.refresh_token) {
          await expireSession();
          return;
        }
        current = await refreshSession(current);
        await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(current));
        setSession(current);
        if (current.email !== ADMIN_EMAIL) return;
      }
      try {
        await fetchAll(current.access_token);
      } catch (e) {
        // 401 sekali: refresh lalu ulangi; gagal lagi = sesi berakhir.
        if ((e as HttpError).status !== 401 || !current.refresh_token) throw e;
        const renewed = await refreshSession(current);
        await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(renewed));
        setSession(renewed);
        if (renewed.email !== ADMIN_EMAIL) return;
        await fetchAll(renewed.access_token);
      }
    } catch (e) {
      if ((e as HttpError).status === 401 || /refresh gagal/.test(e instanceof Error ? e.message : '')) {
        await expireSession();
      } else {
        setError(e instanceof Error ? e.message : 'Gagal memuat data');
      }
    } finally {
      setLoading(false);
    }
  }, [session, isAdmin, days, expireSession]);

  useEffect(() => {
    void load();
  }, [load]);

  const login = () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      // Login Google admin memakai redirect web; di aplikasi Android
      // arahkan ke dashboard versi web agar tidak mentok/crash.
      Linking.openURL('https://aurod-annidhomiyyah.web.id/admin').catch(() => {});
      return;
    }
    const redirect = `${window.location.origin}/admin`;
    window.location.href =
      `${SUPABASE_URL}/auth/v1/authorize?provider=google` +
      `&redirect_to=${encodeURIComponent(redirect)}`;
  };

  const logout = async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    setSession(null);
    setOverview(null);
  };

  if (checking) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#c5a880" />
      </View>
    );
  }

  if (!session || !session.email) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Dashboard Aurod</Text>
        <Text style={styles.sub}>
          {notice ??
            (Platform.OS === 'web'
              ? 'Masuk dengan akun Google admin.'
              : 'Dashboard admin dibuka lewat web. Ketuk tombol di bawah untuk membukanya di browser.')}
        </Text>
        <Pressable style={styles.loginBtn} onPress={login}>
          <Text style={styles.loginText}>
            {Platform.OS === 'web' ? 'Masuk dengan Google' : 'Buka Dashboard di Web'}
          </Text>
        </Pressable>
      </View>
    );
  }

  if (!isAdmin) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Tidak diizinkan</Text>
        <Text style={styles.sub}>
          {session.email} bukan akun admin dashboard ini.
        </Text>
        <Pressable style={styles.loginBtn} onPress={logout}>
          <Text style={styles.loginText}>Keluar</Text>
        </Pressable>
      </View>
    );
  }

  const maxDaily = Math.max(1, ...daily.map((d) => d.sessions));
  const totalMenuOpens = Math.max(1, menus.reduce((a, m) => a + m.opens, 0));
  const peakHour = hoursPlatforms?.hours.reduce(
    (best, h) => (h.sessions > (best?.sessions ?? -1) ? h : best),
    null as { hour: number; sessions: number } | null
  );
  const standalonePct =
    hoursPlatforms && hoursPlatforms.total_sessions > 0
      ? Math.round(
          (hoursPlatforms.standalone_sessions / hoursPlatforms.total_sessions) * 100
        )
      : 0;

  return (
    <View style={styles.root}>
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <View style={styles.head}>
        <View>
          <Text style={styles.title}>Dashboard Aurod</Text>
          <Text style={styles.sub}>{session.email} · /admin</Text>
        </View>
        <Pressable style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Keluar</Text>
        </Pressable>
      </View>

      <View style={styles.rangeRow}>
        {RANGES.map((r) => (
          <Pressable
            key={r.days}
            onPress={() => setDays(r.days)}
            style={[styles.rangeChip, days === r.days && styles.rangeChipOn]}
          >
            <Text style={[styles.rangeText, days === r.days && styles.rangeTextOn]}>
              {r.label}
            </Text>
          </Pressable>
        ))}
        {loading ? <ActivityIndicator color="#c5a880" /> : null}
      </View>

      {error ? <Text style={styles.error}>Gagal memuat: {error}</Text> : null}

      {tab === 'ringkasan' ? (
      <>
      <View style={styles.grid}>
        <Card label="Aplikasi dipasang" value={fmt(overview?.installs)} />
        <Card label="Perangkat unik" value={fmt(overview?.devices)} />
        <Card label="Sesi baca" value={fmt(overview?.sessions)} />
        <Card label="Halaman Qur'an dibaca" value={fmt(overview?.quran_pages)} />
        <View style={[styles.card, styles.cardWide]}>
          <Text style={styles.cardLabel}>Pengguna hari ini</Text>
          <Text style={styles.cardNum}>
            {fmt(overview?.today_devices)}{' '}
            <Text style={styles.cardUnit}>
              perangkat · {fmt(overview?.today_sessions)} sesi
            </Text>
          </Text>
        </View>
      </View>

      <Text style={styles.h2}>Tren sesi baca</Text>
      <View style={styles.panel}>
        {daily.length === 0 ? (
          <Text style={styles.empty}>Belum ada data pada rentang ini.</Text>
        ) : (
          <View style={styles.bars}>
            {daily.map((d) => (
              <View key={d.day} style={styles.barCol}>
                <View
                  style={[
                    styles.bar,
                    { height: Math.max(4, (d.sessions / maxDaily) * 96) },
                  ]}
                />
                <Text style={styles.barDay}>{Number(d.day.slice(8, 10))}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      </>
      ) : null}

      {tab === 'menu' ? (
      <>
      <Text style={[styles.h2, styles.h2First]}>Menu paling sering dibuka</Text>
      <View style={styles.panel}>
        {menus.length === 0 ? (
          <Text style={styles.empty}>Belum ada data menu.</Text>
        ) : (
          menus.map((m) => (
            <View key={m.menu} style={styles.menuRow}>
              <Text style={styles.menuName}>{MENU_LABELS[m.menu] ?? m.menu}</Text>
              <View style={styles.track}>
                <View
                  style={[
                    styles.trackFill,
                    { width: `${Math.max(2, (m.opens / totalMenuOpens) * 100)}%` },
                  ]}
                />
              </View>
              <Text style={styles.menuVal}>
                {fmt(m.opens)} · {Math.round((m.opens / totalMenuOpens) * 100)}%
              </Text>
            </View>
          ))
        )}
      </View>

      </>
      ) : null}

      {tab === 'quran' ? (
      <>
      <Text style={[styles.h2, styles.h2First]}>Qur'an teratas</Text>
      <View style={styles.panel}>
        {(quranTop?.top_surahs ?? []).slice(0, 5).map((s) => (
          <ListRow
            key={`s${s.surah}`}
            left={`Surah ${SURAH_BY_ID[s.surah]?.latin ?? s.surah}`}
            right={`${fmt(s.opens)}× dibuka`}
          />
        ))}
        {(quranTop?.top_pages ?? []).slice(0, 5).map((p) => (
          <ListRow key={`p${p.page}`} left={`Halaman ${p.page}`} right={`${fmt(p.reads)}× dibaca`} />
        ))}
        {(quranTop?.top_juz ?? []).slice(0, 3).map((j) => (
          <ListRow key={`j${j.juz}`} left={`Juz ${j.juz}`} right={`${fmt(j.reads)} halaman`} />
        ))}
        {!quranTop ||
        (quranTop.top_surahs.length === 0 && quranTop.top_pages.length === 0) ? (
          <Text style={styles.empty}>Belum ada data bacaan Qur'an.</Text>
        ) : null}
      </View>

      </>
      ) : null}

      {tab === 'perangkat' ? (
      <>
      <Text style={[styles.h2, styles.h2First]}>Jam ramai & perangkat</Text>
      <View style={styles.panel}>
        <ListRow
          left="Paling ramai"
          right={
            peakHour
              ? `${String(peakHour.hour).padStart(2, '0')}.00–${String(
                  (peakHour.hour + 1) % 24
                ).padStart(2, '0')}.00 WIB`
              : '—'
          }
        />
        {(hoursPlatforms?.platforms ?? []).map((p) => (
          <ListRow key={p.platform} left={p.platform} right={`${fmt(p.devices)} perangkat`} />
        ))}
        <ListRow left="Dibuka sebagai aplikasi" right={`${standalonePct}% sesi`} />
        <ListRow
          left="Install perkiraan iPhone"
          right={`${fmt(overview?.installs_ios_est)} perangkat`}
        />
      </View>

      <Text style={styles.note}>
        Catatan: install Android terhitung dari event browser; iPhone memakai
        perkiraan pertama dibuka sebagai aplikasi terpasang. Data pengguna
        anonim per perangkat.
      </Text>
      </>
      ) : null}
    </ScrollView>
    <View style={styles.tabBarWrap}>
      <View style={styles.tabBar}>
        {TABS.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => setTab(t.id)}
            style={[styles.tabBtn, tab === t.id && styles.tabBtnOn]}
          >
            <Text style={[styles.tabText, tab === t.id && styles.tabTextOn]}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
    </View>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>{label}</Text>
      <Text style={styles.cardNum}>{value}</Text>
    </View>
  );
}

function ListRow({ left, right }: { left: string; right: string }) {
  return (
    <View style={styles.listRow}>
      <Text style={styles.listLeft}>{left}</Text>
      <Text style={styles.listRight}>{right}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0b1220' },
  scroll: { flex: 1 },
  content: { padding: 18, paddingBottom: 24, maxWidth: 640, width: '100%', alignSelf: 'center' },
  center: {
    flex: 1,
    backgroundColor: '#0b1220',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { color: '#eef2f7', fontSize: 21, fontWeight: '800' },
  sub: { color: '#93a4bb', fontSize: 12, marginTop: 3 },
  logoutBtn: {
    borderWidth: 1,
    borderColor: '#2b3a52',
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  logoutText: { color: '#c8d4e6', fontSize: 12 },
  loginBtn: {
    backgroundColor: '#c5a880',
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 22,
    marginTop: 12,
  },
  loginText: { color: '#14100a', fontWeight: '700' },
  rangeRow: { flexDirection: 'row', gap: 8, marginVertical: 16, alignItems: 'center' },
  rangeChip: {
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 999,
    backgroundColor: '#162238',
  },
  rangeChipOn: { backgroundColor: '#c5a880' },
  rangeText: { color: '#aebdd2', fontSize: 13 },
  rangeTextOn: { color: '#14100a', fontWeight: '700' },
  error: { color: '#f87171', marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: {
    backgroundColor: '#121e33',
    borderWidth: 1,
    borderColor: '#223350',
    borderRadius: 16,
    padding: 14,
    width: '48%',
    flexGrow: 1,
  },
  cardWide: { width: '100%' },
  cardLabel: { color: '#93a4bb', fontSize: 12 },
  cardNum: { color: '#eef2f7', fontSize: 27, fontWeight: '800', marginTop: 5 },
  cardUnit: { color: '#93a4bb', fontSize: 14, fontWeight: '600' },
  h2: { color: '#eef2f7', fontSize: 15, fontWeight: '700', marginTop: 20, marginBottom: 10 },
  panel: {
    backgroundColor: '#121e33',
    borderWidth: 1,
    borderColor: '#223350',
    borderRadius: 16,
    padding: 14,
  },
  empty: { color: '#7d90ab', fontSize: 13 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, minHeight: 118 },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '100%', maxWidth: 34, backgroundColor: '#c5a880', borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  barDay: { color: '#7d90ab', fontSize: 10, marginTop: 5 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 7 },
  menuName: { color: '#eef2f7', width: 104, fontSize: 14 },
  track: { flex: 1, height: 9, backgroundColor: '#1c2c47', borderRadius: 99, overflow: 'hidden' },
  trackFill: { height: '100%', backgroundColor: '#35d0a5', borderRadius: 99 },
  menuVal: { color: '#c8d4e6', width: 84, textAlign: 'right', fontSize: 13 },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#1d2c46',
  },
  listLeft: { color: '#eef2f7', fontSize: 14, fontWeight: '600' },
  listRight: { color: '#c8d4e6', fontSize: 14 },
  note: { color: '#7d90ab', fontSize: 11.5, lineHeight: 17, marginTop: 16 },
  h2First: { marginTop: 2 },
  tabBarWrap: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 14,
    backgroundColor: '#0b1220',
  },
  tabBar: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: '#101b2e',
    borderWidth: 1,
    borderColor: '#223350',
    borderRadius: 18,
    padding: 6,
    maxWidth: 612,
    width: '100%',
    alignSelf: 'center',
  },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 13 },
  tabBtnOn: { backgroundColor: '#c5a880' },
  tabText: { color: '#93a4bb', fontSize: 12.5, fontWeight: '600' },
  tabTextOn: { color: '#14100a', fontWeight: '700' },
});
