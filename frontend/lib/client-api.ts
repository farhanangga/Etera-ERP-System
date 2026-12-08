"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { readSession } from "@/lib/session";

/* Pengirim aksi dari browser ke backend (lewat app/api/dashboard/[...path]/route.ts).
   Semua halaman dashboard memakai ini untuk menyimpan perubahan. Backend memeriksa
   masukan dan izin, lalu halaman diambil ulang (router.refresh) supaya semua angka
   berasal dari server, bukan dari salinan di browser. */

export type ApiResult<T> = { ok: true; data: T } | { ok: false; message: string };

export async function sendApi<T = unknown>(method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE", path: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`/api/dashboard/${path}`, {
      method,
      headers: { "Content-Type": "application/json", "x-user-email": readSession()?.email ?? "" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = (await res.json().catch(() => null)) as { success?: boolean; data?: T; message?: string } | null;
    if (!json || !res.ok || !json.success) return { ok: false, message: json?.message ?? "Something went wrong. Please try again." };
    return { ok: true, data: json.data as T };
  } catch {
    return { ok: false, message: "Can’t reach the server. Please try again." };
  }
}

/** Kirim aksi, lalu ambil ulang data halaman bila berhasil. `busy` = permintaan sedang berjalan. */
export function useApi() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const send = useCallback(
    async <T = unknown,>(method: "POST" | "PATCH" | "PUT" | "DELETE", path: string, body?: unknown): Promise<ApiResult<T>> => {
      setBusy(true);
      const res = await sendApi<T>(method, path, body);
      setBusy(false);
      if (res.ok) router.refresh();
      return res;
    },
    [router],
  );

  return { send, busy };
}
