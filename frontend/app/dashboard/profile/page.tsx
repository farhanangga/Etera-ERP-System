import type { Metadata } from "next";
import ProfileView from "@/components/profile/ProfileView";
import type { ProfileData } from "@/components/profile/types";

export const metadata: Metadata = {
  title: "My profile – ETERA",
  description: "Your personal details, password, and preferences.",
};

/* =====================================================================
   DATA HALAMAN PROFIL — atur pilihan dan nilai awal di sini.
   Halaman ini dibuka dari kartu nama + role di sidebar (dan menu akun di
   topbar). Semua peran yang sudah login boleh membukanya, jadi tidak ada
   izin khusus. Yang bisa diubah: nama, jabatan, telepon, bahasa, zona waktu,
   notifikasi, dan kata sandi. Email, perusahaan, dan role hanya ditampilkan:
   email dan role diatur Owner/Admin di Team & Roles, perusahaan di Settings.
   Catatan: hanya untuk prototipe. Nama disimpan ke sesi login; data lain
   disimpan di browser ini saja. Untuk produksi, simpan lewat API.
   ===================================================================== */

const data: ProfileData = {
  languages: [
    { value: "en", label: "English" },
    { value: "id", label: "Bahasa Indonesia" },
  ],
  timezones: [
    { value: "Asia/Jakarta", label: "Jakarta (WIB, UTC+7)" },
    { value: "Asia/Makassar", label: "Makassar (WITA, UTC+8)" },
    { value: "Asia/Jayapura", label: "Jayapura (WIT, UTC+9)" },
  ],
  // `perm`: opsi hanya tampil bila peran punya izin itu (mis. notifikasi stok hanya untuk yang bisa melihat stok menipis)
  notifications: [
    { key: "lowStock", label: "Low stock alerts", hint: "When a product falls below its minimum stock", perm: "stock:low" },
    { key: "overdue", label: "Overdue invoices", hint: "When an invoice passes its due date", perm: "invoices:unpaid" },
    { key: "orders", label: "New orders", hint: "When a new order comes in", perm: "orders:pending" },
    { key: "team", label: "Team activity", hint: "Invites, role changes, and suspended accounts", perm: "team:manage" },
    { key: "digest", label: "Weekly summary", hint: "A short recap every Monday morning" },
  ],
  modules: [
    { label: "Dashboard", perm: "dashboard:view" },
    { label: "Inventory", perm: "inventory:view" },
    { label: "Sales", perm: "sales:view" },
    { label: "Purchasing", perm: "purchasing:view" },
    { label: "Finance", perm: "finance:view" },
    { label: "HR", perm: "hr:view" },
    { label: "Reports", perm: "reports:view" },
    { label: "Team & Roles", perm: "team:manage" },
  ],
  defaults: {
    language: "en",
    timezone: "Asia/Jakarta",
    notify: { lowStock: true, overdue: true, orders: true, team: true, digest: false },
  },
};

export default function ProfilePage() {
  return <ProfileView data={data} />;
}
