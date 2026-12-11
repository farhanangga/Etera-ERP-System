import { NextResponse } from "next/server";
import { createSessionToken, sessionCookie } from "@/lib/auth";

/* Perantara antara form Sign Up (browser) dan backend. Membuat perusahaan baru (kosong) dengan
   pendaftar sebagai Owner, lalu langsung memasang cookie sesi. API_SECRET_KEY tetap di server. */
export async function POST(req: Request) {
  const apiUrl = process.env.API_URL || "http://localhost:3001";
  const apiKey = process.env.API_SECRET_KEY;
  if (!apiKey) return NextResponse.json({ success: false, message: "Server configuration error" }, { status: 500 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request" }, { status: 400 });
  }

  try {
    const res = await fetch(`${apiUrl}/api/signUp`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey, "x-forwarded-for": req.headers.get("x-forwarded-for") ?? "" },
      body: JSON.stringify({ name: body.name, email: body.email, company: body.company, industry: body.industry, password: body.password }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    if (!data) return NextResponse.json({ success: false, message: "Unexpected response from server" }, { status: 502 });
    const out = NextResponse.json(data, { status: res.status });
    if (res.ok && data.success && typeof data.data?.email === "string") {
      out.cookies.set(sessionCookie(createSessionToken(data.data.email, true), true));
    }
    return out;
  } catch {
    return NextResponse.json({ success: false, message: "Can’t reach the server. Please try again." }, { status: 502 });
  }
}
