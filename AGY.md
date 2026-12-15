# Project Architecture & Developer Guide - Aurod An-Nidhomiyyah

> Diselaraskan dengan kode per **15 Desember 2026** (termasuk mode mushaf per-halaman & data per-Juz, Bagian 2–4). Pasangannya untuk hal visual: `design_system.md`.

Dokumen ringkasan arsitektur ini dibuat sebagai panduan cepat pengembang (AI maupun human developer) agar proses pemeliharaan dan revisi fitur dapat langsung tertuju ke file yang relevan tanpa perlu memindai ulang seluruh direktori proyek.

---

## 1. Tech Stack Utama

| Lapisan | Teknologi | Keterangan |
|---|---|---|
| **Core Framework** | **React Native (v0.81.4)** + **React (v19.1.0)** | Base framework aplikasi mobile & web |
| **App Platform** | **Expo (SDK 54)** + **Expo Router (v6.0.8)** | File-based routing, native bridge, build system |
| **Language** | **TypeScript (v5.9.2)** | Strict typing lintas komponen dan data kitab |
| **Platform Target** | **Mobile-First Web (PWA)** + **Android/iOS** | Static export Metro (`output: "static"`), Service Worker offline caching |
| **Typography & Icons** | `@expo-google-fonts/amiri`, `@expo-google-fonts/scheherazade-new`, font lokal `assets/fonts/` (UthmanicHafs, LPMQ-IsepMisbah), `lucide-react-native` | Tipografi Arab (4 pilihan font via `constants/arabicFonts.ts`) dan ikon modern |
| **State & Storage** | **React Context API** + `@react-native-async-storage/async-storage` | State global tema/font lokal tanpa dependensi backend eksternal |
| **Build Tools** | **Metro Bundler**, **EAS Build** (`eas.json`) | Build pipeline native & PWA |

---

## 2. Struktur Folder Penting

```text
aurod/
├── app/                          # Routing halaman (Expo Router file-based)
│   ├── _layout.tsx               # Root Layout (font loading, ThemeProvider, Stack)
│   ├── +html.tsx                 # Master template HTML PWA (meta viewport, lang, PWA manifest)
│   ├── +not-found.tsx            # Halaman 404
│   ├── index.tsx                 # Beranda (HeroKubah, PrayerTimes, Menu Utama, Info Pesantren)
│   ├── yasin.tsx                 # Bacaan Yasin Fadhilah (83 ayat + 5 sisipan doa + quick jump)
│   ├── aurod.tsx                 # Bacaan Aurod An-Nidhomiyyah (Pembukaan, Aurod I-III, Hailalah, Sanad)
│   ├── tawassul.tsx              # Bacaan Hadiah Fatihah / Tawassul Masyayikh
│   ├── tahlil.tsx                # Susunan Tahlil lengkap + Doa Penutup
│   ├── sholawat-fatih.tsx        # Bacaan Sholawat Fatih
│   └── quran/                    # Al-Qur'an: index (daftar), [surah].tsx (per ayat), juz/[juz].tsx, page/[page].tsx (mushaf 15 baris)
│
├── components/                   # Komponen antarmuka (Reusable UI)
│   ├── AppShell.tsx              # Wrapper layout responsif (maxWidth 480px beranda, 680px bacaan)
│   ├── Navbar.tsx                # Header atas + kembali + toggle tema & Aa; mendukung subtitle (dipakai mushaf: Juz · Surah)
│   ├── Footer.tsx                # Footer info pondok, hak cipta, dan link sanad (tidak tampil di halaman mushaf)
│   ├── HeroKubah.tsx             # Card kubah emerald: countdown salat berikutnya, tanggal Hijriyah & Pasaran
│   ├── PrayerTimes.tsx           # Strip 5 waktu salat ringkas di beranda (touchable ke detail)
│   ├── PrayerDetailModal.tsx     # Modal detail 8 waktu salat (Imsak, Subuh, Terbit, Dhuha, dll) + navigasi tanggal
│   ├── PrayerTimeIcon.tsx        # Ikon waktu salat beranimasi halus (hanya aktif pada waktu berikutnya; hormati reduce-motion)
│   ├── ReadingSettingsModal.tsx  # Popover Aa: slider ukuran font 18-40px (nonaktif di mode Per Halaman), toggle Latin/terjemah, pemilih font Arab & mode tampil
│   ├── TasbihModal.tsx           # Counter tasbih digital interaktif (terhubung ke target hitungan wirid)
│   ├── TasbihChip.tsx            # Chip hitungan tasbih pada baris bacaan
│   ├── PwaInstallModal.tsx       # Banner / prompt instalasi PWA ke layar utama
│   ├── BottomNav.tsx             # Navigasi bawah (disembunyikan di halaman mushaf; diganti toolbar pager)
│   ├── BottomSheet.tsx           # Kerangka bottom sheet generik
│   ├── AyahMarker.tsx            # Medali rosette nomor ayat (satu ornamen, dipakai mushaf & mode cadangan)
│   ├── MushafPageView.tsx        # Render mushaf 15 baris: fit huruf terukur, kashida dari data, giustifikasi cetak
│   ├── QuranAyahCard.tsx         # Kartu ayat mode per-ayat (surah/juz)
│   ├── QuranAyahSheet.tsx        # Sheet aksi ayat: terjemah, Tandai Terakhir Dibaca, Simpan ke Bookmark, Salin/Bagikan
│   ├── PrevNextNav.tsx           # Navigasi sebelumnya/berikutnya (surah/juz; mushaf memakai toolbar pager sendiri)
│   ├── QuranNotFound.tsx         # Tampilan halaman/surah tidak ditemukan
│   └── MenuColoredIcons.tsx      # Ikon menu beranda (termasuk QuranNavIcon)
│
├── constants/                    # Single source of truth untuk konten data & konfigurasi
│   ├── theme.ts                  # Palet warna dual-mode (Light/Dark WCAG AA), spacing, borderRadius
│   ├── arabicFonts.ts            # 4 font Arab (default Utsmani Madinah) + getArabicFontFamily()
│   ├── aurodData.ts              # Data teks Arab, latin, terjemah Aurod An-Nidhomiyyah & Silsilah Sanad
│   ├── yasinData.ts              # Data teks Arab, latin, terjemah Yasin Fadhilah & 5 Sisipan Doa
│   ├── tawassulData.ts           # Data teks Arab, latin, terjemah Tawassul
│   ├── tahlilData.ts             # Data teks Arab, latin, terjemah Tahlil lengkap
│   ├── tubanPrayerSchedule2026.ts# Data jadwal salat acuan Kemenag Kab. Tuban tahun 2026
│   └── quran/                    # Data Al-Qur'an terindeks (dibuat scripts/build-quran-data.mjs)
│       ├── index.ts              # API data: getSurahAyahs/getAyahsForPage (fetch malas) + re-export loader mushaf
│       ├── surahList.ts          # Metadata 114 surah (SURAH_LIST / SURAH_BY_ID)
│       ├── pageIndex.ts          # Metadata 604 halaman (PAGE_INDEX / PAGE_BY_NUMBER)
│       ├── juzIndex.ts           # Metadata 30 juz (JUZ_INDEX / JUZ_BY_NUMBER)
│       ├── types.ts              # Tipe QuranAyah, QuranPageMeta, MushafLine/Word
│       ├── mushafLines.ts        # Loader malas per-Juz: getMushafLinesForPage() (cache per juz)
│       └── mushaf/juz1..30.ts    # Baris mushaf 15/halaman per juz (GENERATED — jangan edit manual)
│
├── contexts/
│   └── ThemeContext.tsx          # Context pengatur Tema (dark/light), fontSize, showTranslation, showLatin
│
├── utils/                        # Engine komputasi offline & helper
│   ├── prayerTimes.ts            # Kalkulasi waktu salat astronomis real-time + fallback jadwal Tuban
│   ├── locationService.ts        # Geolocation wrapper (GPS native / navigator.geolocation) + default Tuban
│   ├── hijriDate.ts              # Konversi penanggalan Hijriyah
│   ├── pasaranJawa.ts            # Kalkulasi siklus 5 hari pasaran Jawa (Legi, Pahing, Pon, Wage, Kliwon)
│   ├── repeatTarget.ts           # Parser target dzikir dari label bacaan (e.g. "7x", "41x", "100x")
│   ├── quranStorage.ts           # Simpanan posisi baca: bookmark & terakhir dibaca (AsyncStorage)
│   └── quranHelpers.ts           # Label surah/juz/halaman, nama surah Arab & Latin

├── scripts/                      # Script build-time (bukan runtime aplikasi)
│   ├── build-quran-data.mjs      # Unduh/generate data Kemenag → assets/data/quran/*.json + public/quran-data/*.json + indeks constants/quran/
│   ├── build-mushaf-lines.mjs    # Generate baris mushaf 15/halaman + transfer kashida uthmani → constants/quran/mushaf/juz*.ts
│   └── verify-utils.mjs          # Pengujian util (`npm test`)
│
├── hooks/
│   ├── usePwaInstall.ts          # Hook deteksi dan pemicu instalasi PWA (beforeinstallprompt)
│   └── useFrameworkReady.ts      # Hook inisialisasi framework
│
├── public/                       # Aset publik statis untuk Web/PWA (manifest.json, sw.js, icons)
│   └── quran-data/{1..114}.json  # Data ayat per surah, di-fetch malas saat runtime (di-cache Service Worker)
├── assets/data/quran/            # Sumber JSON ayat per surah (hasil build-quran-data.mjs; jangan edit manual)
├── assets/images/                # Aset gambar lokal (icon, favicon, placeholder pesantren)
├── app.json                      # Konfigurasi project Expo, bundle id, PWA output
└── eas.json                      # Konfigurasi build cloud EAS
```

---

## 3. Lokasi Konfigurasi Database & API

1. **Database / Backend**:
   - **Arsitektur**: Aplikasi ini **100% Client-Side Offline-First** (Static Site / Serverless PWA).
   - **Cloud Database**: **TIDAK ADA**. Paket starter `@supabase/supabase-js` sudah dihapus dari `package.json`; tidak ada backend/koneksi aktif.
   - **Penyimpanan Lokal (Persistence)**: Menggunakan `@react-native-async-storage/async-storage` via [`contexts/ThemeContext.tsx`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/contexts/ThemeContext.tsx).
     - Kunci tersimpan: `theme` (`'light'` | `'dark'`), `fontSize` (number `18-40`), `arabicFont`, `showTranslation` (boolean), `showLatin` (boolean), `quranViewMode` (`'page'` | `'ayah'`).
     - Kunci posisi baca Al-Qur'an ([`utils/quranStorage.ts`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/utils/quranStorage.ts)): `quran:lastRead` dan `quran:bookmark` (berisi `{surah, ayah, page, juz, mode}`).

2. **API & Layanan Eksternal**:
   - **API Konten / Kitab runtime**: **Tidak ada**. Naskah wirid lokal di `constants/*Data.ts`. Data Al-Qur'an per surah diambil **malas dari aset statis sendiri** `GET /quran-data/{surahId}.json` (folder `public/quran-data/`, di-cache Service Worker setelah pertama dibuka; hanya jalur web yang didukung — build native perlu URL server/asset). File sumbernya `assets/data/quran/{1..114}.json`, keduanya digenerate script build-time di bawah.
   - **API saat build-time saja (bukan runtime)**: `scripts/build-quran-data.mjs` mengambil data Kemenag; `scripts/build-mushaf-lines.mjs` mengambil pemenggalan baris + teks uthmani (termasuk posisi kashida) dari **API Quran.com** dan menulisnya menjadi `constants/quran/mushaf/juz*.ts`. Aplikasi terpasang tidak pernah memanggil keduanya.
   - **API Jadwal Salat**: **Tidak memanggil API pihak ketiga**. Waktu salat dikalkulasi langsung di perangkat pengguna secara matematis-astronomis di [`utils/prayerTimes.ts`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/utils/prayerTimes.ts) dengan acuan tabel lokal di [`constants/tubanPrayerSchedule2026.ts`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/constants/tubanPrayerSchedule2026.ts).
   - **API Lokasi**: Native memakai GPS perangkat (`expo-location`) melalui [`utils/locationService.ts`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/utils/locationService.ts); **web selalu memakai lokasi Tuban** (`getWebLocation` mengembalikan default, tanpa Web Geolocation). Fallback default: Tuban (`lat: -6.8976, lng: 112.0478`).
   - **Konfigurasi Build & Environment**: Seluruh setelan aplikasi dikelola di [`app.json`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/app.json) dan [`eas.json`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/eas.json). Tidak ada file `.env` rahasia yang wajib disediakan untuk menjalankan aplikasi.

---

## 4. Aturan Penting Pengerjaan Revisi (Fast Track Guide)

Gunakan daftar ini agar revisi berikutnya dapat langsung dieksekusi tanpa perlu membaca seluruh berkas:

### A. Integritas Konten Kitab (Aturan Paling Sakral)
- **Dilarang keras mengubah harakat, memotong ayat, atau meringkas teks Arab** di [`constants/yasinData.ts`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/constants/yasinData.ts), [`constants/aurodData.ts`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/constants/aurodData.ts), [`constants/tawassulData.ts`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/constants/tawassulData.ts), maupun [`constants/tahlilData.ts`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/constants/tahlilData.ts) kecuali atas instruksi eksplisit perbaikan naskah dari munjiz/pesantren.
- Semua teks Arab **wajib** menyertakan style `writingDirection: 'rtl'` dan font dari `getArabicFontFamily(arabicFont, 'regular' | 'bold')` di [`constants/arabicFonts.ts`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/constants/arabicFonts.ts) (nama family terdaftar seperti `'Amiri-Regular'`/`'Amiri-Bold'` — **bukan** `Amiri_400Regular`). Teks terjemahan/Latin **wajib** `writingDirection: 'ltr'`.
- **Data mushaf adalah hasil generate**: `constants/quran/mushaf/juz*.ts`, `assets/data/quran/*.json`, dan `public/quran-data/*.json` **dilarang diedit manual** — ubah lewat `scripts/build-mushaf-lines.mjs` / `scripts/build-quran-data.mjs`. Token kata di data mushaf memang sudah ditransplantasi tatweel (ـ) dari teks uthmani; itu bagian dari data, bukan kesalahan teks. Peringatan: `build-quran-data.mjs` menulis ulang `constants/quran/index.ts` — templatenya harus tetap mengekspor `getMushafLinesForPage`/`getMushafJuzData` (bukan `MUSHAF_LINES` lama).

### B. Standar Tampilan & Layout Mobile-First
- **AppShell Constraint**:
  - Halaman Beranda (`app/index.tsx`): dibatasi `maxWidth: 480` agar proporsional di tablet/desktop.
  - Halaman Bacaan (`yasin.tsx`, `aurod.tsx`, dll.): dibatasi `maxWidth: 680` agar baris bacaan nyaman dibaca.
- **Lebar Layar Kritis**: Selalu uji kompatibilitas pada viewport sempit **320px - 360px** (mis. iPhone SE / Android compact). Jangan gunakan padding berlebih atau teks uppercase panjang pada strip waktu salat.
- **Konsistensi Tema**: Gunakan token warna dari [`constants/theme.ts`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/constants/theme.ts) melalui `useTheme()`. Jangan menulis hex color acak secara hardcoded di dalam komponen.

### C. Panduan Navigasi Perubahan Cepat (Quick Dispatch)

| Jika Ingin Mengubah... | Langsung Buka File... |
|---|---|
| **Koreksi Teks Wirid / Sisipan Doa / Terjemahan** | `constants/<namaFitur>Data.ts` |
| **Tata Letak / Tampilan Halaman Bacaan** | `app/<namaFitur>.tsx` dan `components/Navbar.tsx` |
| **Slider Ukuran Font / Toggle Latin & Terjemah** | `components/ReadingSettingsModal.tsx` & `contexts/ThemeContext.tsx` |
| **Perilaku Hitungan Dzikir (Tasbih Digital)** | `components/TasbihModal.tsx` & `utils/repeatTarget.ts` |
| **Hero Kubah, Hitung Mundur Salat, Pasaran Jawa** | `components/HeroKubah.tsx`, `utils/prayerTimes.ts`, `utils/pasaranJawa.ts` |
| **Modal Detail Jadwal Salat (8 Waktu)** | `components/PrayerDetailModal.tsx` |
| **Menu Utama Beranda & Profil Pesantren** | `app/index.tsx` |
| **Layar Al-Qur'an (surah, juz, per halaman)** | `app/quran/`, `components/QuranAyahCard.tsx`, `components/BottomNav.tsx` |
| **Layout Mushaf Per Halaman (pager geser, mode bersih, toolbar RTL)** | `app/quran/page/[page].tsx` |
| **Render Baris Mushaf (fit huruf terukur, kashida, giustifikasi)** | `components/MushafPageView.tsx` |
| **Sheet Aksi Ayat (terjemah, terakhir dibaca, bookmark)** | `components/QuranAyahSheet.tsx`, `utils/quranStorage.ts` |
| **Medali Nomor Ayat** | `components/AyahMarker.tsx` |
| **Data Baris Mushaf & Posisi Kashida (generate ulang)** | `scripts/build-mushaf-lines.mjs` → `constants/quran/mushaf/juz*.ts`, loader di `constants/quran/mushafLines.ts` |
| **Data Al-Qur'an Kemenag (teks per surah)** | `assets/data/quran/`, `public/quran-data/`, `constants/quran/` (indeks), `scripts/build-quran-data.mjs` |
| **Warna, Spacing, dan Gaya Global** | `constants/theme.ts` |
| **Pengaturan Web PWA (Nama App, Icon, Service Worker)** | `app/+html.tsx`, `public/manifest.json`, `public/sw.js`, `app.json` |

### D. Performa & Pencegahan Bug
- **Timer & Countdown**: Hitung mundur detik hanya boleh dijalankan di komponen leaf ([`components/HeroKubah.tsx`](file:///L:/5.%20PONDOK%20NIDOMIYYYAH/3.%20KASAN/APLIKASI%20AUROD/AUROD%20CODEBASE/aurod/components/HeroKubah.tsx)) dan **wajib** dibersihkan dengan `clearInterval` saat unmount untuk mencegah memory leak.
- **Gesture Mushaf (jangan digabung)**: Ketuk area baca = toggle layar bersih; **tekan-lama kata (±450ms) = sheet ayat**. Pakai timer manual `onPressIn/onPressOut` — `onLongPress` bawaan tidak andal di WebView/browser. Jaga pemisahannya lewat flag yang diset saat long-press terjadi *sebelum* jari diangkat. Semua teks mushaf wajib `selectable={false}` + `userSelect: 'none'` agar long-press tidak memicu seleksi/copy bawaan browser.
- **Ukuran Huruf Mushaf Seragam per-Juz**: Font dihitung dari denominator shaped-width per-Juz per-font (`constants/quran/mushafDenominators.ts`, hasil hitung HarfBuzz offline) — jangan kembalikan ke fit per-halaman, itu membuat ukuran huruf melompat antar-halaman. Pengukuran kata di layar (`fitAppliedRef`, sekali per halaman/lebar) kini hanya untuk hitung sisa lebar kashida; guard anti-loop tetap wajib.
- **Data Jangan Dimuat Semua di Awal**: Data mushaf diload malas per-Juz (`getMushafLinesForPage`); data ayat per-surah di-fetch malas dari `/quran-data/`. Jangan impor keduanya secara statis massal di komponen awal — itu yang membuat start berat (±3,7 MB JSON ayat + ±3,5 MB data baris).
- **PWA Build Test**: Untuk memvalidasi build web/PWA lokal, jalankan perintah `npm run build:web` atau `npx expo export -p web`.
