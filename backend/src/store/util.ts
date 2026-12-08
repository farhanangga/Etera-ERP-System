/* Utilitas kecil untuk tanggal (YYYY-MM-DD, selalu UTC) dan angka acak yang
   hasilnya selalu sama (deterministik), supaya data tidak berubah tiap server restart. */

export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

export const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay(); // 0 = Minggu
export const isWeekend = (iso: string) => weekday(iso) === 0 || weekday(iso) === 6;
export const daysInMonth = (month: string) => {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};
export const monthBounds = (month: string) => ({ start: `${month}-01`, end: `${month}-${String(daysInMonth(month)).padStart(2, "0")}` });

export function weekdaysBetween(from: string, to: string) {
  let n = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) if (!isWeekend(d)) n++;
  return n;
}

/** Daftar bulan YYYY-MM dari `from` sampai `to` (inklusif) */
export function monthsBetween(from: string, to: string) {
  const out: string[] = [];
  let [y, m] = from.split("-").map(Number) as [number, number];
  const [ty, tm] = to.split("-").map(Number) as [number, number];
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

/** Pembangkit angka acak mulberry32: seed yang sama selalu menghasilkan urutan yang sama */
export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** bilangan bulat dari min sampai max (inklusif) */
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    pick: <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)]!,
    /** pilih satu item berdasarkan bobot */
    weighted: <T>(list: readonly T[], weight: (x: T) => number): T => {
      const total = list.reduce((s, x) => s + weight(x), 0);
      let r = next() * total;
      for (const x of list) {
        r -= weight(x);
        if (r <= 0) return x;
      }
      return list[list.length - 1]!;
    },
  };
}

export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Jam kerja (08:00–17:29) yang selalu sama untuk kunci yang sama. Data transaksi hanya punya tanggal. */
export function clock(key: string) {
  const mins = 8 * 60 + (hash(key) % (9 * 60 + 30));
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** 2026-11-25 + 10:42 -> "25 Nov 2026, 10:42" */
export const prettyStamp = (date: string, time: string) => `${date.slice(8, 10).replace(/^0/, "")} ${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}, ${time}`;

export const pad = (n: number, w = 2) => String(n).padStart(w, "0");
