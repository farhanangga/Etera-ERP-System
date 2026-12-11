import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

/* =====================================================================
   SESI LOGIN (hanya dipakai di server: Server Component dan Route Handler).
   Setelah Sign In / Sign Up berhasil, server menaruh cookie httpOnly berisi email yang
   DITANDATANGANI (HMAC-SHA256 dengan API_SECRET_KEY) dan masa berlakunya. Browser tidak bisa
   membaca atau memalsukannya. Server memakai email ini untuk menentukan perusahaan dan akun
   yang datanya dibaca/diubah di backend (header x-user-email).
   Untuk produksi: ganti dengan library sesi/JWT dan simpan sesi di database.
   ===================================================================== */

export const SESSION_COOKIE = "etera_session";
const REMEMBER_SECONDS = 60 * 60 * 24 * 30; // "Remember me": 30 hari
const SHORT_SECONDS = 60 * 60 * 12; // tanpa "Remember me": hilang saat browser ditutup, maksimal 12 jam

const secret = () => process.env.API_SECRET_KEY ?? "";
const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function createSessionToken(email: string, remember: boolean): string {
  const exp = Math.floor(Date.now() / 1000) + (remember ? REMEMBER_SECONDS : SHORT_SECONDS);
  const payload = Buffer.from(JSON.stringify({ e: email.toLowerCase(), x: exp })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

/** Email dari token yang sah dan belum kedaluwarsa, selain itu null */
export function verifySessionToken(token: string | undefined | null): string | null {
  if (!token || !secret()) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const { e, x } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { e?: string; x?: number };
    return typeof e === "string" && typeof x === "number" && x > Date.now() / 1000 ? e : null;
  } catch {
    return null;
  }
}

/** Opsi cookie sesi. remember = false → cookie sesi (tanpa maxAge) */
export function sessionCookie(token: string, remember: boolean) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(remember ? { maxAge: REMEMBER_SECONDS } : {}),
  };
}

/** Email akun yang sedang login (dari cookie), atau null */
export async function sessionEmail(): Promise<string | null> {
  const jar = await cookies();
  return verifySessionToken(jar.get(SESSION_COOKIE)?.value);
}
