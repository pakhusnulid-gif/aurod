# Design System - Aurod An-Nidhomiyyah

> Diselaraskan dengan kode & tampilan per **15 Desember 2026** (termasuk mode mushaf per-halaman terbaru, Bagian 6).

## 1. Filosofi Visual
Sistem desain **Aurod An-Nidhomiyyah** menggabungkan kesederhanaan bacaan kitab yang tenang (*calm reading utility*) dengan kehangatan identitas pesantren Nahdliyin (terinspirasi struktur visual aplikasi **NU Online**):
- **Khidmat & Mudah Dibaca:** Teks Arab default memakai font **Utsmani Madinah** (dapat diganti pengguna, Bagian 3) dengan ruang vertikal lega (umumnya `1.75x–1.95x` tergantung permukaan; mode mushaf `2.1x`) agar harakat tidak bertabrakan.
- **Bernuansa Arsitektur Islami:** Menggunakan lengkung kubah/arch lembut pada Hero beranda dan pola garis tepi halus sebagai aksen, bukan dekorasi berlebihan yang mengganggu konsentrasi dzikir.
- **Mobile-First Sejati:** Semua metrik jarak, ukuran tombol, dan tipografi dikalibrasi untuk penggunaan satu tangan di layar `360px - 430px`.

## 2. Token Warna (`constants/theme.ts`)

### Mode Terang (Light Mode - Default Siang)
| Token | Hex | Peran & Rasio Kontras |
|---|---|---|
| `background` | `#F8FAF9` | Latar utama halaman (off-white lembut, menghindari silau `#FFFFFF`) |
| `outerShellBg` | `#EBF1EE` | Latar luar shell pada viewport lebar (di luar frame `maxWidth`) |
| `surface` | `#ECFDF5` | Permukaan navbar, highlight lembut |
| `card` | `#FCFDFC` | Permukaan kartu menu & kontainer |
| `primary` | `#047857` | Warna utama merek (Emerald pesantren), rasio `5.23:1` di atas `#F8FAF9` |
| `primaryDark` | `#065F46` | Gradasi akhir Hero kubah & state aktif |
| `onPrimary` | `#F8FAF9` | Teks/ikon di atas `primary` (`5.23:1`) |
| `text` | `#1E293B` | Teks utama Arab & judul (`13.96:1` di atas `#F8FAF9`) |
| `textSecondary` | `#475569` | Subjudul, metadata, arti bacaan (`7.23:1` di atas `#F8FAF9`) |
| `border` | `#D1DBD6` | Garis pemisah tipis & tepi kartu |
| `shadow` | `#064E3B` | Bayangan bernuansa emerald (bukan `#000000`) |
| `accentGold` | `#B45309` | Aksen emas: medali nomor ayat, penanda waktu salat aktif, aksen mushaf |
| `heroOverlay` | `rgba(4, 78, 57, 0.78)` | Scrim di atas foto Hero agar teks terang selalu terbaca |

### Mode Gelap (Dark Mode - Nyaman Malam/Subuh)
| Token | Hex | Peran & Rasio Kontras |
|---|---|---|
| `background` | `#0F172A` | Latar utama gelap (deep slate) |
| `outerShellBg` | `#090E1A` | Latar luar shell pada viewport lebar |
| `surface` | `#1E293B` | Permukaan navbar & kartu sekunder |
| `card` | `#1E293B` | Permukaan kartu |
| `primary` | `#34D399` | Emerald terang untuk teks/ikon aktif (`9.29:1` di atas `#0F172A`) |
| `primaryDark` | `#10B981` | Aksen tombol & highlight |
| `onPrimary` | `#062E22` | Teks gelap kontras tinggi di atas tombol/pill `primary` |
| `text` | `#F1F5F9` | Teks utama (`16.30:1` di atas `#0F172A`) |
| `textSecondary` | `#94A3B8` | Teks sekunder (`6.96:1` di atas `#0F172A`) |
| `border` | `#334155` | Garis batas lembut antar kartu |
| `shadow` | `#020617` | Bayangan gelap |
| `accentGold` | `#F59E0B` | Aksen emas medali nomor ayat & penanda aktif |
| `heroOverlay` | `rgba(2, 44, 34, 0.82)` | Scrim Hero mode gelap |

### Token Semantik Callout & Badge (Dual-Mode)
- **Callout Sisipan / Catatan:** Light (`#ECFDF5` / border `#10B981` / teks `#065F46`), Dark (`#064E3B` / border `#10B981` / teks `#A7F3D0`).
- **Badge Pengulangan (Success):** Light (`#ECFDF5` / `#6EE7B7` / `#065F46`), Dark (`#022C22` / `#059669` / `#6EE7B7`).
- **Badge Instruksi (Warning):** Light (`#FEF3C7` / `#F59E0B` / `#92400E`), Dark (`#451A03` / `#D97706` / `#FDE68A`).
- **Badge Wirid (Info):** Light (`#EFF6FF` / `#93C5FD` / `#1E40AF`), Dark (`#172554` / `#3B82F6` / `#BFDBFE`).
- **Badge Parsial (Neutral):** Light (`#F1F5F9` / `#CBD5E1` / `#334155`), Dark (`#1E293B` / `#475569` / `#CBD5E1`).
- **Hero Overlay Scrim:** Token `heroOverlay` (light `rgba(4, 78, 57, 0.78)`, dark `rgba(2, 44, 34, 0.82)`) di atas foto pesantren agar teks putih `#F8FAF9` selalu terbaca jelas tanpa bergantung pada kecerahan foto.

## 3. Tipografi & Arah Teks (Bidi/RTL)

### Font Family
- **Arab:** 4 pilihan dari `constants/arabicFonts.ts` via `getArabicFontFamily(arabicFont, 'regular' | 'bold')` — **Utsmani Madinah** (default; keluarga `UthmanicHafs`), **LPMQ Kemenag** (`LPMQ-IsepMisbah`, mushaf RI), **Scheherazade** (`ScheherazadeNew-Regular/Bold`), **Amiri** (`Amiri-Regular/Bold`). Hanya Scheherazade & Amiri yang punya varian bold terpisah.
- **UI & Terjemahan Latin:** System sans-serif default (`San Francisco` di iOS, `Roboto` di Android, sistem sans di web).

### Aturan Skala & Line Height
- **Ukuran Huruf Bacaan (User-Controlled):** `18px - 40px` (default `24px`, disimpan di `AsyncStorage`). **Pengecualian mode mushaf per-halaman:** ukuran huruf **otomatis pas layar** dan slider resize dimatikan di Pengaturan Bacaan (Bagian 6).
- **Teks Arab Utama:** `fontSize = base + 4` (Yasin/Aurod) atau `base` (Tawassul/Tahlil); `lineHeight` bervariasi per permukaan (`±1.75x–1.95x`): mushaf per-halaman `2.1x` (Bagian 6), teks mengalir cadangan `1.95x`, permukaan lain `±1.75x–1.85x`. Wajib `writingDirection: 'rtl'` dan `textAlign: 'right'` (atau `justify` khusus teks mengalir).
- **Teks Latin / Catatan:** `fontSize = Math.max(15, base - 2)`, `lineHeight = Math.round(size * 1.55)`, `writingDirection: 'ltr'`.
- **Teks Terjemahan / Arti:** `fontSize = Math.max(14, base - 4)`, `lineHeight = Math.round(size * 1.55)`, `writingDirection: 'ltr'`.
- **Angka Dinamis (Jam, Countdown, Jadwal Salat, Nomor Ayat, Tasbih):** Wajib memakai `fontVariant: ['tabular-nums']` agar angka tidak bergeser lebarnya saat detik/menit berubah.
- **Proteksi Font Scaling OS:** Label jadwal salat di `PrayerTimes` memakai batas `maxFontSizeMultiplier={1.2}` agar tidak terpotong di layar `320px`.

## 4. Spasi, Sudut & Grid Responsif (Mobile-First)

### Skala Spasi (`spacing`)
- `xs: 4`, `sm: 8`, `md: 16`, `lg: 24`, `xl: 32`, `xxl: 48` (berbasis kelipatan `4px`).

### Skala Sudut (`borderRadius`)
- `sm: 8` (pill kecil / kartu waktu salat)
- `md: 12` (badge instruksi, tombol, modal pill)
- `lg: 16` (kartu menu, kartu sisipan, floating panel, kartu foto pesantren)
- `xl: 20` (lengkungan bawah Hero Kubah / sheet modal)
- `full: 9999` (badge nomor ayat, lingkaran ikon, tombol tasbih)

### Breakpoint & Perilaku Kontainer
| Tier Layar | Lebar Viewport | Padding Horizontal Utama | Perilaku Shell & Grid |
|---|---|---|---|
| **Compact Phone** | `320px - 374px` | `16px` (`spacing.md`) | Kolom tunggal penuh. Kartu jadwal salat memakai strip kompak atau 5 pill tanpa tepi berlebih. Padding dalam kotak sisipan `16px`. |
| **Standard Phone** | `375px - 479px` | `16px - 20px` | Kolom tunggal penuh. Grid menu `2x2` (atau `4` shortcut ringkas + 2 kartu info pesantren). Seluruh menu utama muat di atas lipatan layar. |
| **Phablet / Large Phone** | `480px - 767px` | `20px - 24px` | Kontainer beranda terpusat maksimal `480px`, bacaan maksimal `640px`. |
| **Tablet / Desktop Web** | `>= 768px` | `24px` | **Mobile-First App Shell:** Beranda terpusat dalam frame `maxWidth: 480px` (atau `520px` dengan border/elevasi halus di atas latar netral luar shell), dan halaman bacaan terpusat `maxWidth: 680px`. `Navbar`, konten, dan kontrol mengambang memakai lebar selaras agar tidak ada ikon terlempar ke tepi layar `1440px`. |

## 5. Ikonografi, Aset & Interaksi
- **Ikon:** Menggunakan satu keluarga `lucide-react-native` dengan `strokeWidth` bawaan pustaka (`2`) untuk ikon UI; ikon SVG kustom (rosette `AyahMarker`, ikon menu, ornamen) memakai stroke bervariasi (`±0.75–2.5`) menyesuaikan detailnya. Dilarang menggunakan emoji Unicode di komponen UI yang terlihat pengguna.
- **Touch Target:** Seluruh elemen interaktif (tombol navbar, kartu menu, tautan footer, chip navigasi ayat, tombol tasbih, tombol toolbar mushaf) wajib memiliki area sentuh minimal `44x44px` (via dimensi eksplisit atau `hitSlop`).
- **Safe Area:** Header atas dan kontrol bawah wajib memakai `useSafeAreaInsets()` agar tidak bertabrakan dengan notch/Dynamic Island atau gesture bar bawah HP.
- **Motion:** Umpan balik sentuh via `activeOpacity` (`0.6–0.78` tergantung komponen), transisi sheet/modal (slide), animasi pager mushaf (`Animated`, timing ±240ms + spring balik — Bagian 6), dan animasi loop halus ikon waktu salat (`PrayerTimeIcon`, hanya pada waktu berikutnya). Khusus animasi ikon salat menghormati `AccessibilityInfo.isReduceMotionEnabled()`; permukaan lain belum.
- **Seleksi Teks Dimatikan di Area Baca:** Teks mushaf/bacaan memakai `selectable={false}` + `userSelect: 'none'` agar tekan-lama tidak memicu seleksi/copy bawaan browser/WebView (Bagian 6).

## 6. Mode Mushaf Per Halaman (`app/quran/page/[page].tsx` + `MushafPageView`)
Tampilan baca Al-Qur'an per halaman meniru mushaf cetak 15 baris dan perilaku NU Online. Berlaku untuk semua 604 halaman (data per-Juz, muat malas — lihat catatan arsitektur di bawah).

### 6.1 Layout Full-Bleed
- **Tanpa bingkai kartu:** mode mushaf tidak memakai border emas/radius/shadow (mode cadangan teks-mengalir tetap berbingkai).
- **Padding horizontal total ±12dp** (konten `6` + frame `6` di layar <480dp) agar teks mendekati tepi layar; padding vertikal frame & badan halaman `4dp`.
- **Header halaman di Navbar:** judul `Halaman {n}` dengan subtitle `{Juz} · {Nama Surah}` (`14px`, bold) — bukan baris terpisah di dalam halaman.

### 6.2 Huruf Otomatis Pas Layar (Bukan Setting Pengguna)
- Slider ukuran huruf **dimatikan** dan font **dikunci ke LPMQ Kemenag** saat mode Per Halaman aktif (label slider menjadi "Otomatis") di Pengaturan Bacaan.
- Ukuran huruf **seragam per-Juz**: `min(lebarTersedia * 0.94 / denominatorJuzFont, fitTinggi)` dengan denominator = persentil-90 lebar shaped (HarfBuzz) baris se-Juz per font Arab, ditambah cap fit per-halaman untuk baris yang lebih padat dari itu (`constants/quran/mushafDenominators.ts`, lantai `12px`). Semua halaman dalam satu juz memakai ukuran huruf yang sama pada lebar layar yang sama — tidak berubah per halaman. Pengukuran lebar kata di layar dipakai untuk cap halaman padat tersebut dan menghitung sisa ruang kashida.
- **Kashida dari data:** posisi tatweel (ـ) tertanam di data dari teks uthmani Quran.com (posisi cetak Madinah, dipindahkan ke teks Kemenag saat build). Renderer hanya **memperpanjang tatweel yang sudah ada** di titik-titik itu proporsional terhadap sisa ruang baris (batas aman `70%` sisa, maks `35%` lebar baris, maks +4 tatweel per titik) — tidak menebak titik baru.
- **Justifikasi:** semua baris rata kanan-kiri penuh (kashida + space-between secukupnya). **Hanya baris terakhir halaman** yang boleh pendek alami rata kanan. Baris pendek di tengah halaman tetap dijustifikasi penuh.
- **Nomor ayat:** satu medali rosette `AyahMarker` utuh (ornamen emas tunggal, ukuran `1.15x` huruf) — bukan glyph `﴿ ﴾`. Band nama surah tetap berupa pill terpusat.

### 6.3 Interaksi: Ketuk vs Tekan Lama (Dipisah Tegas)
- **Ketuk sekali di area baca = mode bersih (clean view):** Navbar dan toolbar hilang, tersisa hanya teks dan nomor halaman kecil di tengah bawah. Ketuk lagi memunculkannya. Mode bersih **dipertahankan antar-halaman**; ukuran teks tidak berubah; blok teks **terpusat vertikal** (center) saat bersih, seperti NU Online.
- **Tekan lama kata ayat (±450ms, timer manual `onPressIn`) = sheet menu ayat:** Lihat Terjemah & Catatan, **Tandai Terakhir Dibaca**, **Simpan ke Bookmark**, Salin/Bagikan. Sengaja dipisah dari ketuk agar tidak pernah bertabrakan; timer manual dipakai karena `onLongPress` bawaan tidak andal di WebView/browser.

### 6.4 Pager Geser RTL & Toolbar
- **Swipe mengikuti jari** (bukan potongan halaman): halaman aktif bergeser bersama jari dan halaman tetangga tampil bersebelahan; lepas melewati ambang (±70dp dominan horizontal) animasi lanjut, di bawahnya spring balik.
- **Arah baca Arab:** geser **kiri→kanan = halaman berikutnya**, kanan→kiri = sebelumnya. Di tepi mushaf (halaman 1/604) drag ke arah keluar tidak ditangkap.
- **Toolbar bawah tetap** (pengganti BottomNav yang disembunyikan di halaman mushaf): ikon saja, target `44dp` — **Berikutnya di kiri (‹)**, bookmark, Baris per Ayat, Juz, **Sebelumnya di kanan (›)**. Ketuk tombol ikut menganimasikan geser searah. Label teks hanya lewat `accessibilityLabel`.
- Tidak ada Footer/atribusi/banner kartu di halaman mushaf; info "mushaf 15 baris" tinggal di Pengaturan Bacaan.

### 6.5 Catatan Arsitektur Data (Dampak Tampilan)
- Data baris ada per file Juz: `constants/quran/mushaf/juz1.ts … juz30.ts`, dimuat malas via `getMushafLinesForPage()` (cache per Juz) — file Juz tetangga ikut termuat hanya saat preview swipe lintas batas. Sumber build: `scripts/build-mushaf-lines.mjs` (pemenggalan baris + posisi kashida dari Quran.com uthmani, teks Kemenag).
- Konsekuensi tampilan: font/tema mengikuti pengaturan seperti biasa (teks dinamis, bukan gambar halaman) — medali ayat, pewarnaan bookmark, dan sheet ayat tetap berfungsi di atas layout 15 baris ini.

