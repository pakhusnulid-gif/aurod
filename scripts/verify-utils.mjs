// Verifikasi regresi logika tanggal/salat tanpa framework tes:
// transpile utils terkait dengan TypeScript repo, lalu assert kasus kunci.
// Jalankan: npm test
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, '.tele-temp', 'verify-utils');
const require = createRequire(import.meta.url);

function transpile(relativePath) {
  const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const outPath = path.join(outDir, relativePath.replace(/\.ts$/, '.js'));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, js);
  return outPath;
}

let failures = 0;
function check(label, condition) {
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${label}`);
  if (!condition) failures += 1;
}

try {
  const hijriPath = transpile('utils/hijriDate.ts');
  const schedulePath = transpile('constants/tubanPrayerSchedule2026.ts');
  const prayerPath = transpile('utils/prayerTimes.ts');
  const pasaranPath = transpile('utils/pasaranJawa.ts');
  const repeatPath = transpile('utils/repeatTarget.ts');
  const storagePath = transpile('utils/quranStorage.ts');
  const updatePath = transpile('utils/appUpdate.ts');

  // Stub AsyncStorage agar quranStorage bisa dijalankan di Node.
  const stubDir = path.join(outDir, 'node_modules', '@react-native-async-storage', 'async-storage');
  fs.mkdirSync(stubDir, { recursive: true });
  fs.writeFileSync(path.join(stubDir, 'package.json'), '{"main":"index.js"}');
  fs.writeFileSync(
    path.join(stubDir, 'index.js'),
    'const store = (globalThis.__stubStore ??= new Map()); module.exports = { getItem: async (k) => store.get(k) ?? null, setItem: async (k, v) => { store.set(k, v); }, removeItem: async (k) => { store.delete(k); } };'
  );

  const { gregorianToHijri } = require(hijriPath);
  const { TUBAN_PRAYER_SCHEDULE_2026 } = require(schedulePath);
  const { calculatePrayerTimes, getNextPrayer, getNextPrayerCountdown } = require(prayerPath);

  // --- Hijriyah: jangkar hisab Indonesia + tidak mundur/lompat ---
  const h = (y, m, d) => gregorianToHijri(new Date(y, m - 1, d));
  check('1 Mar 2025 = 1 Ramadhan 1446', (() => { const x = h(2025, 3, 1); return x.day === 1 && x.month === 9 && x.year === 1446; })());
  check('11 Mar 2024 = 1 Ramadhan 1445', (() => { const x = h(2024, 3, 11); return x.day === 1 && x.month === 9 && x.year === 1445; })());
  check('28 Feb 2025 = 29 Sya\'ban (tidak lompat)', (() => { const x = h(2025, 2, 28); return x.day === 29 && x.month === 8; })());
  check('30->31 Jan 2024 berurutan (tidak mundur)', h(2024, 1, 31).day === h(2024, 1, 30).day + 1);

  let prev = null;
  let jumps = 0;
  for (let t = new Date(2024, 0, 1); t < new Date(2028, 0, 1); t.setDate(t.getDate() + 1)) {
    const cur = gregorianToHijri(new Date(t));
    if (prev) {
      const sameMonth = cur.day === prev.day + 1 && cur.month === prev.month && cur.year === prev.year;
      const nextMonth = cur.day === 1 && ((cur.month === prev.month + 1 && cur.year === prev.year) || (cur.month === 1 && cur.year === prev.year + 1));
      if (!sameMonth && !nextMonth) jumps += 1;
    }
    prev = cur;
  }
  check('Hijriyah kontinu 2024-2027 (0 lompat)', jumps === 0);

  // --- Salat: sesudah Isya berikutnya Subuh besok ---
  const TUBAN_LAT = -6.8976;
  const TUBAN_LNG = 112.0478;
  const evening = new Date(2026, 5, 15, 20, 0, 0);
  const todayTimes = calculatePrayerTimes(TUBAN_LAT, TUBAN_LNG, evening);
  const tomorrowTimes = calculatePrayerTimes(TUBAN_LAT, TUBAN_LNG, new Date(2026, 5, 16, 20, 0, 0));
  const next = getNextPrayer(todayTimes, evening, TUBAN_LAT, TUBAN_LNG);
  check('Sesudah Isya: berikutnya Subuh besok', next.name === 'Subuh' && next.time === tomorrowTimes.fajr);

  // --- Salat: tanggal Tuban dibaca dalam WIB di semua zona perangkat ---
  // 2026-06-01T17:30Z = 2 Jun 00:30 WIB; Subuh harus jadwal 2 Jun.
  const instant = new Date('2026-06-01T17:30:00Z');
  const crossMidnight = calculatePrayerTimes(TUBAN_LAT, TUBAN_LNG, instant);
  check('Lookup Tuban lewat tengah malam WIB', crossMidnight.fajr === TUBAN_PRAYER_SCHEDULE_2026['2026-06-02'][1]);

  // 2026-06-01T20:30Z = 2 Jun 03:30 WIB di zona mana pun perangkat berada.
  // Berikutnya harus Subuh hari itu, bukan Dzuhur.
  const beforeFajr = new Date('2026-06-01T20:30:00Z');
  const jun2 = calculatePrayerTimes(TUBAN_LAT, TUBAN_LNG, beforeFajr);
  const [fh, fm] = jun2.fajr.split(':').map(Number);
  const countdown = getNextPrayerCountdown(jun2, beforeFajr, TUBAN_LAT, TUBAN_LNG);
  check(
    'Countdown sebelum Subuh WIB di semua zona',
    countdown.name === 'Subuh' && countdown.remainingSeconds === (fh * 60 + fm) * 60 - (3 * 3600 + 30 * 60)
  );

  // --- Salat: hasil tidak valid (lintang tinggi) menjadi fallback eksplisit ---
  const polar = calculatePrayerTimes(69, 18, new Date(2026, 5, 21));
  check('Lintang polar tidak valid -> source fallback', polar.source === 'fallback');

  // --- Pasaran Jawa ---
  const { getPasaran } = require(pasaranPath);
  check('Pasaran 1 Jan 2024 = Pahing (referensi)', getPasaran(new Date(2024, 0, 1)) === 'Pahing');
  check('Pasaran 2 Jan 2024 = Pon', getPasaran(new Date(2024, 0, 2)) === 'Pon');
  check('Pasaran 31 Des 2023 = Legi (sebelum referensi)', getPasaran(new Date(2023, 11, 31)) === 'Legi');

  // --- Target tasbih: pilihan "atau" memakai angka pertama ---
  const { parseRepeatTarget } = require(repeatPath);
  check('"7x atau 33x" -> 7', parseRepeatTarget('Dibaca 7x atau 33x') === 7);
  check('"(500x atau 1000x)" -> 500', parseRepeatTarget('(500x atau 1000x)') === 500);
  check('"33x" -> 33', parseRepeatTarget('33x') === 33);
  check('kosong -> null, angka 1 -> null', parseRepeatTarget('') === null && parseRepeatTarget(1) === null);

  // --- Storage Quran: posisi korup ditolak, posisi valid diterima ---
  const { getLastRead } = require(storagePath);
  const stubStore = (globalThis.__stubStore ??= new Map());
  stubStore.set('quran:lastRead', JSON.stringify({ surah: 999, page: -1, ayah: 2.5, juz: 99, mode: 'surah' }));
  check('Posisi korup -> null', (await getLastRead()) === null);
  stubStore.set('quran:lastRead', JSON.stringify({ surah: 2, page: 42, ayah: 255, juz: 3, mode: 'surah' }));
  const validPosition = await getLastRead();
  check('Posisi valid diterima', validPosition !== null && validPosition.surah === 2 && validPosition.ayah === 255);

  // --- Pemberitahuan update APK: banding versi, throttle, dismiss per versi ---
  const {
    compareVersions,
    isNewerVersion,
    shouldCheckForUpdate,
    isDismissedVersion,
    parseLatestVersion,
    checkForUpdate,
    dismissUpdateVersion,
    UPDATE_CHECK_INTERVAL_MS,
  } = require(updatePath);
  check('1.0.2 > 1.0.1 > 1.0.0', compareVersions('1.0.2', '1.0.1') > 0 && compareVersions('1.0.1', '1.0.0') > 0);
  check('1.10.0 > 1.9.9 (numerik, bukan leksikal)', isNewerVersion('1.10.0', '1.9.9'));
  check('versi sama / lebih lama / tidak valid bukan update',
    !isNewerVersion('1.0.2', '1.0.2') && !isNewerVersion('1.0.1', '1.0.2') && !isNewerVersion('rusak', '1.0.2'));
  check('prefix v diterima', isNewerVersion('v1.0.3', '1.0.2'));
  const now = 1_800_000_000_000;
  check('throttle: belum pernah cek -> cek', shouldCheckForUpdate(null, now));
  check('throttle: <6 jam -> tidak cek', !shouldCheckForUpdate(now - UPDATE_CHECK_INTERVAL_MS + 1, now));
  check('throttle: >=6 jam -> cek lagi', shouldCheckForUpdate(now - UPDATE_CHECK_INTERVAL_MS, now));
  check('dismiss versi sama disembunyikan, versi berikutnya muncul',
    isDismissedVersion('1.0.3', '1.0.3') && !isDismissedVersion('1.0.3', '1.0.4') && !isDismissedVersion(null, '1.0.3'));
  check('parse version.json valid + url non-https diganti default',
    parseLatestVersion({ version: '1.0.3', url: 'https://contoh.id/unduh' })?.url === 'https://contoh.id/unduh' &&
    parseLatestVersion({ version: '1.0.3', url: 'http://jahat.id' })?.url === 'https://aurod-annidhomiyyah.web.id/unduh' &&
    parseLatestVersion({ version: 'rusak' }) === null);

  // checkForUpdate end-to-end dengan fetch mock + AsyncStorage stub.
  for (const key of [...stubStore.keys()]) {
    if (key.startsWith('aurod.update.')) stubStore.delete(key);
  }
  let fetchCount = 0;
  const mockFetch = async () => {
    fetchCount += 1;
    return { ok: true, json: async () => ({ version: '1.0.3', url: 'https://aurod-annidhomiyyah.web.id/unduh' }) };
  };
  const first = await checkForUpdate('1.0.2', now, mockFetch);
  check('update 1.0.3 terdeteksi dari 1.0.2', first?.version === '1.0.3' && fetchCount === 1);
  const throttled = await checkForUpdate('1.0.2', now + 60_000, mockFetch);
  check('cek kedua dalam 6 jam memakai cache, tanpa fetch', throttled?.version === '1.0.3' && fetchCount === 1);
  await dismissUpdateVersion('1.0.3');
  check('setelah ditutup, 1.0.3 tidak muncul lagi',
    (await checkForUpdate('1.0.2', now + 120_000, mockFetch)) === null);
  check('versi berjalan sudah terbaru -> null',
    (await checkForUpdate('1.0.3', now + UPDATE_CHECK_INTERVAL_MS + 1, mockFetch)) === null);
  const offlineFetch = async () => { throw new Error('offline'); };
  for (const key of [...stubStore.keys()]) {
    if (key.startsWith('aurod.update.')) stubStore.delete(key);
  }
  check('offline -> null, tidak error', (await checkForUpdate('1.0.2', now, offlineFetch)) === null);
} finally {
  fs.rmSync(outDir, { recursive: true, force: true });
}

if (failures > 0) {
  console.error(`\n${failures} pemeriksaan gagal.`);
  process.exit(1);
}
console.log('\nSemua pemeriksaan lulus.');
