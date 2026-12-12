import { createHmac, timingSafeEqual } from "crypto";

/* Pembuatan dan pemeriksaan token sesi (murni: tidak menyentuh cookie atau permintaan), jadi
   bisa dipakai di proxy.ts, Route Handler, dan Server Component. Token = payload.tanda-tangan,
   ditandatangani HMAC-SHA256 dengan API_SECRET_KEY. */

export const SESSION_COOKIE = "etera_session";
export const REMEMBER_SECONDS = 60 * 60 * 24 * 30; // "Remember me": 30 hari
export const SHORT_SECONDS = 60 * 60 * 12; // tanpa "Remember me": hilang saat browser ditutup, maksimal 12 jam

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
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const { e, x } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { e?: string; x?: number };
    return typeof e === "string" && typeof x === "number" && x > Date.now() / 1000 ? e : null;
  } catch {
    return null;
  }
}
