import { buildNotifications } from "../../store/events";
import { currentActor } from "../../store/context";
import { company, permissions, theme } from "../../store";
import themeData from "./settingsTheme";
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
  return { name: a?.name ?? "", email: a?.email ?? "", role: a ? a.role.charAt(0).toUpperCase() + a.role.slice(1) : "Staff", company: company.name };
};

/** Palet warna yang dipilih perusahaan ini, dalam bentuk yang langsung bisa dipakai frontend */
const currentTheme = () => {
  const palettes = theme.darkMode ? themeData.dark : themeData.light;
  const chosen = palettes.find((p) => p.id === (theme.darkMode ? theme.dark : theme.light)) ?? palettes[0]!;
  return { mode: theme.darkMode ? ("dark" as const) : ("light" as const), id: chosen.id, colors: chosen.colors };
};

export const config: ShellConfig = {
  settings: {
    allowRoleSwitch: true, // matikan sebelum rilis
    requireLogin: true,
    signInHref: "/auth/signIn", // sesuaikan dengan lokasi halaman Sign In Anda
    fallbackUser: { name: "Guest", email: "", role: "Staff", company: "" }, // tidak dipakai: tanpa sesi, frontend diarahkan ke Sign In
  },

  roleInfo: {
    owner: { label: "Owner", description: "Full view of your business: sales, cash, stock, team, and subscription." },
    admin: { label: "Admin", description: "Run daily operations, manage people, and keep every module in order." },
    manager: { label: "Manager", description: "Track sales, purchasing, and stock, and keep orders moving." },
    finance: { label: "Finance", description: "Keep receivables, invoices, and cash flow under control." },
    staff: { label: "Staff", description: "Your tasks, orders, and stock alerts for today." },
  },

  // izin milik perusahaan yang sedang aktif (bisa diubah Owner di Team & Roles)
  get permissions() {
    return permissions;
  },

  // pengguna yang sedang melihat (dari akun yang login) dan tema perusahaan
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
