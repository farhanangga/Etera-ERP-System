import { NextResponse } from "next/server";

/* Perantara antara halaman dashboard (browser) dan backend, untuk semua aksi simpan/ubah/hapus
   dan pembacaan data milik sendiri (/me). API_SECRET_KEY hanya dibaca di server, jadi tidak
   pernah sampai ke browser. Browser mengirim email sesi di header x-user-email; backend yang
   memeriksa izin perannya. Hanya jalur di bawah /api/dashboard/ yang diteruskan. */

type Ctx = { params: Promise<{ path: string[] }> };

async function forward(req: Request, ctx: Ctx) {
  const apiUrl = process.env.API_URL || "http://localhost:3001";
  const apiKey = process.env.API_SECRET_KEY;
  if (!apiKey) return NextResponse.json({ success: false, message: "Server configuration error" }, { status: 500 });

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
        "x-user-email": req.headers.get("x-user-email") ?? "",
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
