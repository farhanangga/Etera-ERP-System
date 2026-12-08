/* Waktu "sekarang" untuk seluruh data demo. Satu tempat saja, supaya halaman Sales, HR, Team, dll.
   tidak pernah memakai tanggal yang berbeda. Untuk produksi, ganti dengan tanggal sistem.
   Hari ini tetap (data contoh dibuat untuk tanggal ini), tapi jamnya berjalan: mulai 10:45
   saat server dinyalakan, lalu maju mengikuti waktu sungguhan. Jadi aktivitas yang baru
   dicatat selalu tampil sebagai "baru saja", bukan "belum terjadi". */
export const TODAY = "2026-11-27";

const START_MIN = 10 * 60 + 45;
const bootedAt = Date.now();
const pad = (n: number) => String(n).padStart(2, "0");

/** Menit sejak tengah malam (WIB) menurut jam simulasi, maksimal 23:59 */
const simMinutes = () => Math.min(START_MIN + Math.floor((Date.now() - bootedAt) / 60000), 23 * 60 + 59);

/** "sekarang" sebagai ISO dengan zona waktu, mis. 2026-11-27T10:45:00+07:00 */
export const nowIso = () => `${TODAY}T${pad(Math.floor(simMinutes() / 60))}:${pad(simMinutes() % 60)}:00+07:00`;
/** jam sekarang "HH:mm" */
export const nowTime = () => `${pad(Math.floor(simMinutes() / 60))}:${pad(simMinutes() % 60)}`;
