import type { Metadata } from "next";
import ActivityLogView from "@/components/settings/ActivityLogView";
import type { ActivityData } from "@/components/settings/types";

export const metadata: Metadata = {
  title: "Activity log – Settings – ETERA",
  description: "A record of who did what across your workspace.",
};

/* DATA HALAMAN ACTIVITY LOG (statis). Izin halaman: activity:view.
   - Owner dan Admin (team:manage) melihat semua aktivitas; peran lain hanya
     aktivitasnya sendiri (dicocokkan lewat `who` = nama akun).
   - `time` memakai format ISO dengan zona waktu (+07:00 = WIB).
   Untuk produksi, ambil dari API dan saring di server. */
const data: ActivityData = {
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
  entries: [
    { id: "a1", who: "Sari Wulandari", text: "recorded stock-in for Kopi Arabika 250g", module: "inventory", time: "2026-11-27T08:30:00+07:00" },
    { id: "a2", who: "Budi Santoso", text: "approved a leave request", module: "hr", time: "2026-11-27T08:05:00+07:00" },
    { id: "a3", who: "Dedi Kurniawan", text: "recorded payment for INV-2201", module: "finance", time: "2026-11-27T07:58:00+07:00" },
    { id: "a4", who: "Dewi Anggraini", text: "confirmed order SO-1044", module: "sales", time: "2026-11-26T16:40:00+07:00" },
    { id: "a5", who: "Rina Pratama", text: "invited new.staff@tokorina.id", module: "team", time: "2026-11-26T16:20:00+07:00" },
    { id: "a6", who: "Dewi Anggraini", text: "created purchase order PO-0312", module: "purchasing", time: "2026-11-26T14:05:00+07:00" },
    { id: "a7", who: "Dedi Kurniawan", text: "created invoice INV-2209", module: "finance", time: "2026-11-26T11:42:00+07:00" },
    { id: "a8", who: "Sari Wulandari", text: "packed order SO-1043", module: "sales", time: "2026-11-26T10:15:00+07:00" },
    { id: "a9", who: "Budi Santoso", text: "updated company details", module: "settings", time: "2026-11-26T09:30:00+07:00" },
    { id: "a10", who: "Rina Pratama", text: "changed a team member’s role to Manager", module: "team", time: "2026-11-25T15:10:00+07:00" },
    { id: "a11", who: "Sari Wulandari", text: "counted stock for Gula Aren 1kg", module: "inventory", time: "2026-11-25T13:00:00+07:00" },
    { id: "a12", who: "Dewi Anggraini", text: "received goods for PO-0309", module: "purchasing", time: "2026-11-25T10:48:00+07:00" },
    { id: "a13", who: "Dedi Kurniawan", text: "paid the supplier bill for PO-0309", module: "purchasing", time: "2026-11-24T16:35:00+07:00" },
    { id: "a14", who: "Budi Santoso", text: "updated product Teh Melati", module: "inventory", time: "2026-11-24T09:20:00+07:00" },
    { id: "a15", who: "Rina Pratama", text: "signed in", module: "account", time: "2026-11-24T08:02:00+07:00" },
  ],
};

export default function ActivityPage() {
  return <ActivityLogView data={data} />;
}
