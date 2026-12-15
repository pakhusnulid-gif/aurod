export interface HijriDate {
  day: number;
  month: number;
  year: number;
  monthName: string;
  dayName: string;
}

const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  'Rabiul Awal',
  'Rabiul Akhir',
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  "Sya'ban",
  'Ramadhan',
  'Syawwal',
  'Dzulqadah',
  'Dzulhijjah',
];

const ARABIC_DAYS = [
  'Al-Ahad',
  'Al-Ithnayn',
  'Ath-Thulatha',
  "Al-Arbi'a",
  'Al-Khamis',
  "Al-Jumu'ah",
  'As-Sabt',
];

// Kalender Hijriyah sipil (hisab): epoch 1 Muharram 1 H = JDN 1948440.
// Panjang bulan bergantian 30/29; Dzulhijjah 30 hanya pada tahun kabisat
// siklus 30 tahun. Cara lama (Kuwaiti) mundur/lompat hari di batas bulan.
const HIJRI_EPOCH_JDN = 1948440;

function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

function daysBeforeHijriYear(year: number): number {
  return 354 * (year - 1) + Math.floor((3 + 11 * year) / 30);
}

function isHijriLeapYear(year: number): boolean {
  return (11 * year + 14) % 30 < 11;
}

export function gregorianToHijri(date: Date): HijriDate {
  let days = gregorianToJdn(date.getFullYear(), date.getMonth() + 1, date.getDate()) - HIJRI_EPOCH_JDN;

  let hijriYear = Math.floor(days / 354) + 1;
  while (days < daysBeforeHijriYear(hijriYear)) hijriYear -= 1;
  while (days >= daysBeforeHijriYear(hijriYear + 1)) hijriYear += 1;
  days -= daysBeforeHijriYear(hijriYear);

  let hijriMonth = 1;
  for (;;) {
    const monthLength =
      hijriMonth === 12 ? (isHijriLeapYear(hijriYear) ? 30 : 29) : hijriMonth % 2 === 1 ? 30 : 29;
    if (days < monthLength) break;
    days -= monthLength;
    hijriMonth += 1;
  }
  const hijriDay = days + 1;

  const dayOfWeek = date.getDay();

  return {
    day: hijriDay,
    month: hijriMonth,
    year: hijriYear,
    monthName: HIJRI_MONTHS[hijriMonth - 1] || '',
    dayName: ARABIC_DAYS[dayOfWeek],
  };
}

export function formatHijriDate(hijri: HijriDate): string {
  return `${hijri.day} ${hijri.monthName} ${hijri.year} H`;
}
