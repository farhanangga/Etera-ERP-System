import type { Member } from "../../types/dashboard/team";

/* Akun yang punya akses ke aplikasi. Nama diambil dari data karyawan (HR) bila
   emailnya sama, jadi yang tertulis di sini hanya dipakai untuk anggota tanpa data HR. */
// Anggota contoh. Lima akun pertama sama dengan akun demo di halaman Sign In.
export const members: Member[] = [
  { id: "m1", name: "Rina Pratama", email: "owner@etera.app", role: "owner", status: "active", lastActive: "2026-11-27T08:41" },
  { id: "m2", name: "Budi Santoso", email: "admin@etera.app", role: "admin", status: "active", lastActive: "2026-11-27T08:05" },
  { id: "m3", name: "Dewi Anggraini", email: "manager@etera.app", role: "manager", status: "active", lastActive: "2026-11-26T17:30" },
  { id: "m4", name: "Dedi Kurniawan", email: "finance@etera.app", role: "finance", status: "active", lastActive: "2026-11-27T07:58" },
  { id: "m5", name: "Sari Wulandari", email: "staff@etera.app", role: "staff", status: "active", lastActive: "2026-11-27T08:30" },
  { id: "m6", name: "Lina Marlina", email: "lina@tokorina.id", role: "staff", status: "active", lastActive: "2026-11-25T16:12" },
  { id: "m7", name: "", email: "agus@tokorina.id", role: "staff", status: "invited", invitedOn: "2026-11-25" },
  { id: "m8", name: "", email: "maya@tokorina.id", role: "manager", status: "invited", invitedOn: "2026-11-20" },
  { id: "m9", name: "Fajar Nugroho", email: "fajar@tokorina.id", role: "staff", status: "suspended", lastActive: "2026-11-14T15:20" },
];
