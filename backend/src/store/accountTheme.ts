/* Tema warna tiap AKUN (bukan per perusahaan). Kuncinya email, yang unik di seluruh aplikasi.
   Akun yang belum pernah memilih memakai tema bawaan. Untuk produksi: jadikan kolom di tabel akun. */
export const DEFAULT_THEME_ID = "brown-orange";

const chosen = new Map<string, string>();
const keyOf = (email: string) => email.trim().toLowerCase();

export const themeOf = (email: string) => chosen.get(keyOf(email)) ?? DEFAULT_THEME_ID;
export const setThemeOf = (email: string, id: string) => void chosen.set(keyOf(email), id);
export const forgetThemeOf = (email: string) => void chosen.delete(keyOf(email));
