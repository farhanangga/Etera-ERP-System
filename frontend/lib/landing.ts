import { connection } from "next/server";
import { faqs, features, hero, plans } from "@/lib/content";

/* Pengambil konten landing page dari backend (hero, about, pricing/FAQ).
   Bila backend tidak berjalan, salah alamat (API_URL), atau kuncinya tidak cocok, halaman TIDAK
   crash dengan "fetch failed": konten bawaan di lib/content.ts dipakai sebagai cadangan, dan
   penyebabnya dicatat di log server. Dashboard tetap butuh backend (lihat lib/api.ts). */
export async function fetchLanding<T>(path: string, fallback: T): Promise<T> {
  await connection(); // selalu dirender saat diminta (bukan dibekukan saat build), supaya konten mengikuti backend
  const apiUrl = process.env.API_URL || "http://localhost:3001";
  const apiKey = process.env.API_SECRET_KEY;
  if (!apiKey) {
    console.warn(`[landing] API_SECRET_KEY belum diisi; memakai konten bawaan untuk /api/${path}`);
    return fallback;
  }
  try {
    const res = await fetch(`${apiUrl}/api/${path}`, { headers: { "x-api-key": apiKey }, cache: "no-store" });
    if (!res.ok) {
      console.warn(`[landing] /api/${path} membalas ${res.status}; memakai konten bawaan`);
      return fallback;
    }
    const json = (await res.json()) as { success?: boolean; data?: T };
    return json.success && json.data !== undefined ? json.data : fallback;
  } catch (e) {
    // sinyal internal Next.js (mis. halaman dinamis) harus diteruskan, bukan ditelan
    if ((e as { digest?: string })?.digest?.startsWith("NEXT_") || (e as { digest?: string })?.digest === "DYNAMIC_SERVER_USAGE") throw e;
    console.warn(`[landing] Tidak bisa menghubungi backend di ${apiUrl} (${(e as Error).message}); memakai konten bawaan untuk /api/${path}`);
    return fallback;
  }
}

/** Cadangan: bentuknya sama dengan yang dikirim backend */
export const heroFallback = { id: 1, title: hero.lines, description: hero.text };
export const aboutFallback = features;
export const pricingFaqFallback = { plans, faqs };
