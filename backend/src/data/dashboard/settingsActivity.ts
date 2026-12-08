/* Sumber data endpoint GET /api/dashboard/settings/activity. Dipindahkan dari halaman frontend
   (activity/page.tsx); tipe datanya ada di src/types/dashboard/. */
import { getEvents } from "../../store/events";
import type { ActivityData } from "../../types/dashboard/settings";

/* DATA HALAMAN ACTIVITY LOG (statis). Izin halaman: activity:view.
   - Owner dan Admin (team:manage) melihat semua aktivitas; peran lain hanya
     aktivitasnya sendiri (dicocokkan lewat `who` = nama akun).
   - `time` memakai format ISO dengan zona waktu (+07:00 = WIB).
   Untuk produksi, ambil dari API dan saring di server. */
export default function build(): ActivityData {
  return {
    modules: [
      { value: "inventory", label: "Inventory" },
      { value: "sales", label: "Sales" },
      { value: "purchasing", label: "Purchasing" },
      { value: "finance", label: "Finance" },
      { value: "hr", label: "HR" },
      { value: "team", label: "Team & Roles" },
      { value: "settings", label: "Settings" },
      { value: "account", label: "Account" },
    ],
    // Riwayat aktivitas 14 hari terakhir, diturunkan dari order, pembayaran, PO, penerimaan barang, stok opname, cuti, dan undangan tim
    entries: getEvents().slice(0, 80).map(({ at: _at, ...entry }) => entry),
  };
}
