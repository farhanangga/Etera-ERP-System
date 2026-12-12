import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session-token";

/* Penjaga halaman dashboard (Next.js 16: proxy.ts, dulu middleware.ts).
   Berjalan SEBELUM halaman dirender: tanpa cookie sesi yang sah, /dashboard/* dialihkan (307) ke Sign In.
   Ini hanya pemeriksaan tanda tangan dan masa berlaku; apakah akunnya masih aktif diperiksa
   backend di setiap permintaan data (401 → layout mengalihkan ke Sign In). */
export function proxy(req: NextRequest) {
  if (verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/auth/signIn";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/dashboard/:path*"] };
