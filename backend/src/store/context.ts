/* Pelaku permintaan yang sedang diproses. Diisi sekali per request oleh routes/dashboardRoutes.ts
   (sebelum data dibaca), jadi aman karena Node memproses satu handler sinkron sampai selesai.
   Dipakai bagian yang perlu tahu "siapa yang melihat" (mis. GET /config dan widget "mine"). */
import type { Role } from "../types/dashboard/shell";

export type Actor = { name: string; email: string; role: Role };

let current: Actor | undefined;
export const setCurrentActor = (a: Actor | undefined) => {
  current = a;
};
export const currentActor = () => current;
