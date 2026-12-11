import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";

/* Sign out: hapus cookie sesi di server. */
export async function POST() {
  const out = NextResponse.json({ success: true });
  out.cookies.set({ name: SESSION_COOKIE, value: "", path: "/", maxAge: 0 });
  return out;
}
