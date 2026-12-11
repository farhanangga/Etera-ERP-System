import { sessionEmail } from "@/lib/auth";

/* Pengambil data dari backend (khusus dipanggil di server component / layout).
   API_URL dan API_SECRET_KEY dibaca di server, jadi kunci tidak pernah sampai ke browser.
   Email akun yang login (dari cookie sesi) dikirim sebagai x-user-email: backend memakainya
   untuk menentukan perusahaan mana yang datanya dibaca.
   Semua endpoint dashboard ada di backend: src/routes/dashboardRoutes.ts */

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function fetchDashboard<T>(path: string): Promise<T> {
  const apiUrl = process.env.API_URL || "http://localhost:3001";
  const apiKey = process.env.API_SECRET_KEY;
  const email = await sessionEmail();
  if (!email) throw new ApiError("Not signed in", 401);
  const url = `${apiUrl}/api/dashboard/${path}`;

  let res: Response;
  try {
    res = await fetch(url, { headers: { "x-api-key": apiKey ?? "", "x-user-email": email }, cache: "no-store" });
  } catch {
    throw new ApiError(`Can’t reach the backend at ${apiUrl}. Is the server running?`, 0);
  }
  if (!res.ok) throw new ApiError(`Backend returned ${res.status} for /api/dashboard/${path}`, res.status);

  const json = (await res.json()) as { success?: boolean; data?: T };
  if (!json.success || json.data === undefined) throw new ApiError(`Unexpected response for /api/dashboard/${path}`, 502);
  return json.data;
}
