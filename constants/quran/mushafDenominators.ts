/**
 * Denominator lebar baris GLOBAL per font Arab, satuan em.
 *
 * Satu angka untuk seluruh 604 halaman: ukuran huruf mode Per Halaman
 * hanya bergantung pada lebar layar (dan batas tinggi layar), tidak lagi
 * berubah antarhalaman atau antarjuz seperti denominator per-Juz lama.
 *
 * Angka dipilih di sekitar persentil-90 lebar baris shaped seluruh mushaf.
 * Baris yang lebih padat dari itu tidak mengecilkan huruf halaman —
 * MushafPageView memampatkan baris tersebut secara horizontal (scaleX)
 * secukupnya, dan baris yang jauh lebih pendek dirata-tengah, bukan
 * diregangkan paksa. Tinggi blok dengan demikian selalu tepat
 * 15 × line-height di semua halaman.
 */
export const MUSHAF_GLOBAL_DENOMINATORS: Record<string, number> = {
  uthmanic: 17.4,
  lpmq: 19.0,
  scheherazade: 18.4,
  amiri: 16.9,
};
