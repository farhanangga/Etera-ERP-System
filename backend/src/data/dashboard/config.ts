import { buildNotifications } from "../../store/events";
import { currentActor } from "../../store/context";
import { themeOf } from "../../store/accountTheme";
import { company, effectivePerms, memberStore, permissions, roles } from "../../store";
import { THEMES } from "./settingsTheme";
import type { ShellConfig } from "../../types/dashboard/shell";

/* =====================================================================
   KONFIGURASI BERSAMA (sidebar, topbar, izin per peran) — atur di sini.
   Data ini dikirim lewat GET /api/dashboard/config dan dipakai frontend di
   app/dashboard/layout.tsx (sidebar dan izin) dan oleh halaman Team & Roles (daftar izin tiap peran), jadi daftar izin
   hanya ada di satu tempat.
   - Peran diambil dari akun yang login (lihat app/auth/signIn/page.tsx).
   - Menu dan widget tampil hanya bila peran punya izin (`perm`) terkait.
   Catatan: hanya untuk prototipe. Untuk produksi, cek izin juga di server.
   ===================================================================== */

const currentMe = () => {
  const a = currentActor();
  const photo = a ? memberStore.find((m) => m.email.toLowerCase() === a.email.toLowerCase())?.photo : undefined;
  return { name: a?.name ?? "", email: a?.email ?? "", role: a ? a.role.charAt(0).toUpperCase() + a.role.slice(1) : "Staff", company: company.name, ...(photo ? { photo } : {}) };
};

/** Palet warna yang dipilih akun yang sedang login, dalam bentuk yang langsung bisa dipakai frontend.
    Mode (terang/gelap) mengikuti kelompok tema yang dipilih. */
const currentTheme = () => {
  const id = themeOf(currentActor()?.email ?? "");
  const dark = THEMES.dark.find((p) => p.id === id);
  const chosen = dark ?? THEMES.light.find((p) => p.id === id) ?? THEMES.light[0]!;
  return { mode: dark ? ("dark" as const) : ("light" as const), id: chosen.id, colors: chosen.colors };
};

export const config: ShellConfig = {
  settings: {
    allowRoleSwitch: true, // matikan sebelum rilis
    requireLogin: true,
    signInHref: "/auth/signIn", // sesuaikan dengan lokasi halaman Sign In Anda
    fallbackUser: { name: "Guest", email: "", role: "Staff", company: "" }, // tidak dipakai: tanpa sesi, frontend diarahkan ke Sign In
  },

  // peran milik perusahaan yang sedang aktif: peran bawaan + peran (divisi) yang dibuat Owner/Admin
  get roleInfo() {
    return Object.fromEntries(roles.map((r) => [r.id, { label: r.label, description: r.description }]));
  },

  // izin yang berlaku untuk akun yang sedang login (akses yang dipilih Owner/Admin, atau izin perannya)
  get myPermissions() {
    const a = currentActor();
    return a ? effectivePerms(a.email, a.role) : [];
  },

  // izin milik perusahaan yang sedang aktif (bisa diubah Owner di Team & Roles)
  get permissions() {
    return permissions;
  },

  // pengguna yang sedang melihat (dari akun yang login) dan tema miliknya
  get me() {
    return currentMe();
  },
  get theme() {
    return currentTheme();
  },

  // ready: false = tampil "Soon" dan belum bisa diklik. Ubah ke true setelah halamannya dibuat.
  // Pembagian halaman:
  // - Profile (/dashboard/profile, dibuka dari kartu nama di sidebar, tanpa izin khusus):
  //   pengaturan milik pengguna sendiri, yaitu data diri, kata sandi, bahasa, zona waktu, dan notifikasi.
  // - Settings (menu di bawah): hanya pengaturan workspace (perusahaan, tagihan, integrasi),
  //   jangan memuat pengaturan profil pengguna.
  menu: [
    { label: "Dashboard", href: "/dashboard/main", icon: "dashboard", perm: "dashboard:view", ready: true },
    { label: "Inventory", href: "/dashboard/inventory", icon: "inventory", perm: "inventory:view", ready: true },
    { label: "Sales", href: "/dashboard/sales", icon: "sales", perm: "sales:view", ready: true },
    { label: "Purchasing", href: "/dashboard/purchasing", icon: "cart", perm: "purchasing:view", ready: true },
    { label: "Finance", href: "/dashboard/finance", icon: "finance", perm: "finance:view", ready: true },
    { label: "HR", href: "/dashboard/hr", icon: "hr", perm: "hr:view", ready: true },
    { label: "Reports", href: "/dashboard/reports", icon: "reports", perm: "reports:view", ready: true },
    { label: "Tasks", href: "/dashboard/tasks", icon: "check", perm: "tasks:view", ready: true },
    { label: "My Salary", href: "/dashboard/salary", icon: "finance", perm: "salary:view", ready: true },
  ],
  adminMenu: [
    { label: "Team & Roles", href: "/dashboard/team", icon: "shield", perm: "team:manage", ready: true },
    { label: "Settings", href: "/dashboard/settings", icon: "settings", perm: "settings:view", ready: true },
  ],

  // Dihitung dari data nyata: invoice paling lama telat, stok paling kritis, dan order terbaru
  get notifications() {
    return buildNotifications();
  },
};
