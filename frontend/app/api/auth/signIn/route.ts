import { NextResponse } from "next/server";
import { createSessionToken, sessionCookie } from "@/lib/auth";

/* Perantara antara form Sign In (browser) dan backend.
   API_SECRET_KEY hanya dibaca di server, jadi tidak pernah sampai ke browser. */

export async function POST(req: Request) {
  const apiUrl = process.env.API_URL || "http://localhost:3001";
  const apiKey = process.env.API_SECRET_KEY;

  if (!apiKey) {
    return NextResponse.json({ success: false, message: "Server configuration error" }, { status: 500 });
  }

  let body: { email?: unknown; password?: unknown; remember?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request" }, { status: 400 });
  }

  try {
    const res = await fetch(`${apiUrl}/api/signIn`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({ email: body.email, password: body.password }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => null);

    if (!data) {
      return NextResponse.json({ success: false, message: "Unexpected response from server" }, { status: 502 });
    }
    const out = NextResponse.json(data, { status: res.status });
    // login berhasil: pasang cookie sesi (httpOnly, ditandatangani) untuk perusahaan akun ini
    if (res.ok && data.success && typeof data.data?.email === "string") {
      const remember = body.remember === true;
      out.cookies.set(sessionCookie(createSessionToken(data.data.email, remember), remember));
    }
    return out;
  } catch {
    return NextResponse.json({ success: false, message: "Can’t reach the server. Please try again." }, { status: 502 });
  }
}
