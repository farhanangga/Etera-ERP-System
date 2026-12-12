import { cookies } from "next/headers";
import { REMEMBER_SECONDS, SESSION_COOKIE, createSessionToken, verifySessionToken } from "@/lib/session-token";

/* =====================================================================
   SESI LOGIN (hanya dipakai di server: Server Component dan Route Handler).
   Setelah Sign In / Sign Up berhasil, server menaruh cookie httpOnly berisi email yang
   DITANDATANGANI (lihat lib/session-token.ts) dan masa berlakunya. Browser tidak bisa membaca
   atau memalsukannya. Server memakai email ini untuk menentukan perusahaan dan akun yang
   datanya dibaca/diubah di backend (header x-user-email).
   Untuk produksi: ganti dengan library sesi/JWT dan simpan sesi di database.
   ===================================================================== */
export { SESSION_COOKIE, createSessionToken, verifySessionToken };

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

/** Email akun yang sedang login (dari cookie), atau null.
    Membaca cookie = akses data per-permintaan: hanya boleh dipanggil di dalam <Suspense>
    (Cache Components) atau di Route Handler. */
export async function sessionEmail(): Promise<string | null> {
  const jar = await cookies();
  return verifySessionToken(jar.get(SESSION_COOKIE)?.value);
}
