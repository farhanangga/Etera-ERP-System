import type { Metadata } from "next";
import SettingsView from "@/components/settings/SettingsView";
import type { SettingsItem } from "@/components/settings/types";

export const metadata: Metadata = {
  title: "Settings – ETERA",
  description: "Company details, notifications, activity log, theme color, and website information.",
};

/* =====================================================================
   DAFTAR SETTINGS (statis) — tiap baris membuka halamannya sendiri di
   app/dashboard/settings/<nama>/page.tsx. Data tiap halaman diatur di
   file page.tsx halaman itu. Sidebar, peran, dan izin ada di
   lib/dashboard-config.ts.
   Baris hanya tampil bila peran punya izin `perm`:
   - settings:company → Company (Owner, Admin)
   - activity:view    → Activity log
   - settings:view    → lainnya
   Tombol Sign out ada di bawah daftar (lihat SettingsView).
   Catatan: hanya untuk prototipe. Untuk produksi, cek izin juga di server.
   ===================================================================== */

const items: SettingsItem[] = [
  { title: "Company", description: "Business details, tax, invoice prefix, and time zone.", href: "/dashboard/settings/company", icon: "building", perm: "settings:company" },
  { title: "Notifications", description: "Choose what you’re told about, and where.", href: "/dashboard/settings/notifications", icon: "bell", perm: "settings:view" },
  { title: "Activity log", description: "See who did what across your workspace.", href: "/dashboard/settings/activity", icon: "history", perm: "activity:view" },
  { title: "Theme color", description: "Brand colors and dark mode.", href: "/dashboard/settings/theme", icon: "palette", perm: "settings:view" },
  { title: "Website information", description: "Version, last update, and other details.", href: "/dashboard/settings/about", icon: "info", perm: "settings:view" },
];

export default function SettingsPage() {
  return <SettingsView items={items} />;
}
