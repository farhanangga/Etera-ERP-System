/* Pengambil data dari backend (khusus dipanggil di server component / layout).
   API_URL dan API_SECRET_KEY dibaca di server, jadi kunci tidak pernah sampai
   ke browser. Semua endpoint dashboard ada di backend: src/routes/dashboardRoutes.ts */

export async function fetchDashboard<T>(path: string): Promise<T> {
  const apiUrl = process.env.API_URL || "http://localhost:3001";
  const apiKey = process.env.API_SECRET_KEY;
  const url = `${apiUrl}/api/dashboard/${path}`;

  let res: Response;
  try {
    res = await fetch(url, { headers: { "x-api-key": apiKey ?? "" }, cache: "no-store" });
  } catch {
    throw new Error(`Can’t reach the backend at ${apiUrl}. Is the server running?`);
  }
  if (!res.ok) throw new Error(`Backend returned ${res.status} for /api/dashboard/${path}`);

  const json = (await res.json()) as { success?: boolean; data?: T };
  if (!json.success || json.data === undefined) throw new Error(`Unexpected response for /api/dashboard/${path}`);
  return json.data;
}
