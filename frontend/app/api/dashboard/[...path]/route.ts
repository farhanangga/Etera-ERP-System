import { NextResponse } from "next/server";
import { sessionEmail } from "@/lib/auth";

/* Perantara antara halaman dashboard (browser) dan backend, untuk semua aksi simpan/ubah/hapus
   dan pembacaan data milik sendiri (/me). API_SECRET_KEY hanya dibaca di server, jadi tidak
   pernah sampai ke browser. Akun yang bertindak diambil dari cookie sesi yang
   ditandatangani (lib/auth.ts); backend memeriksa perusahaan dan izin perannya. Hanya jalur di bawah /api/dashboard/ yang diteruskan. */

type Ctx = { params: Promise<{ path: string[] }> };

async function forward(req: Request, ctx: Ctx) {
  const apiUrl = process.env.API_URL || "http://localhost:3001";
  const apiKey = process.env.API_SECRET_KEY;
  if (!apiKey) return NextResponse.json({ success: false, message: "Server configuration error" }, { status: 500 });

  // akun yang bertindak = pemilik cookie sesi (ditandatangani server), bukan kiriman dari browser
  const email = await sessionEmail();
  if (!email) return NextResponse.json({ success: false, message: "Please sign in again." }, { status: 401 });

  const { path } = await ctx.params;
  if (!path.length || path.some((p) => !/^[A-Za-z0-9_-]+$/.test(p))) {
    return NextResponse.json({ success: false, message: "Invalid request" }, { status: 400 });
  }

  const hasBody = req.method !== "GET" && req.method !== "DELETE";
  try {
    const res = await fetch(`${apiUrl}/api/dashboard/${path.join("/")}`, {
      method: req.method,
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "x-user-email": email,
      },
      body: hasBody ? await req.text() : undefined,
      cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    if (!data) return NextResponse.json({ success: false, message: "Unexpected response from server" }, { status: 502 });
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ success: false, message: "Can’t reach the server. Please try again." }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PATCH, forward as PUT, forward as DELETE };
