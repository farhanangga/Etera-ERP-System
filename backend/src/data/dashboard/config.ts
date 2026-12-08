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

export const config: ShellConfig = {
  settings: {
    allowRoleSwitch: true, // matikan sebelum rilis
    requireLogin: true,
    signInHref: "/auth/signIn", // sesuaikan dengan lokasi halaman Sign In Anda
    fallbackUser: { name: "Guest Owner", email: "owner@etera.app", role: "Owner", company: "Toko Rina" },
  },

  roleInfo: {
    owner: { label: "Owner", description: "Full view of your business: sales, cash, stock, team, and subscription." },
    admin: { label: "Admin", description: "Run daily operations, manage people, and keep every module in order." },
    manager: { label: "Manager", description: "Track sales, purchasing, and stock, and keep orders moving." },
    finance: { label: "Finance", description: "Keep receivables, invoices, and cash flow under control." },
    staff: { label: "Staff", description: "Your tasks, orders, and stock alerts for today." },
  },

  permissions: {
    owner: [
      "dashboard:view", "inventory:view", "inventory:manage", "inventory:adjust", "inventory:cost",
      "sales:view", "sales:create", "sales:manage", "sales:payment", "sales:all", "purchasing:view", "purchasing:create", "purchasing:manage", "purchasing:receive", "purchasing:payment", "purchasing:all", "finance:view", "hr:view", "hr:manage", "hr:payroll", "reports:view", "team:manage", "team:roles", "settings:view", "settings:company",
      "kpi:business", "chart:sales", "finance:receivables", "finance:cashflow", "products:top", "stock:low",
      "orders:pending", "invoices:unpaid", "activity:view", "billing:plan", "onboarding:view",
    ],
    admin: [
      "dashboard:view", "inventory:view", "inventory:manage", "inventory:adjust", "inventory:cost",
      "sales:view", "sales:create", "sales:manage", "sales:payment", "sales:all", "purchasing:view", "purchasing:create", "purchasing:manage", "purchasing:receive", "purchasing:payment", "purchasing:all", "finance:view", "hr:view", "hr:manage", "reports:view", "team:manage", "settings:view", "settings:company",
      "kpi:business", "chart:sales", "finance:receivables", "products:top", "stock:low",
      "orders:pending", "invoices:unpaid", "activity:view", "onboarding:view",
    ],
    manager: [
      "dashboard:view", "inventory:view", "inventory:manage", "inventory:adjust", "inventory:cost",
      "sales:view", "sales:create", "sales:manage", "sales:all", "purchasing:view", "purchasing:create", "purchasing:manage", "purchasing:receive", "purchasing:all", "reports:view", "settings:view",
      "kpi:business", "chart:sales", "products:top", "stock:low", "orders:pending", "activity:view",
    ],
    finance: [
      "dashboard:view", "sales:view", "sales:payment", "sales:all", "hr:view", "hr:payroll", "purchasing:view", "purchasing:payment", "purchasing:all", "finance:view", "reports:view", "settings:view",
      "kpi:business", "chart:sales", "finance:receivables", "finance:cashflow", "invoices:unpaid", "activity:view",
    ],
    staff: [
      "dashboard:view", "inventory:view", "inventory:adjust", "sales:view", "sales:create", "settings:view",
      "kpi:staff", "products:top", "stock:low", "orders:pending", "activity:view",
    ],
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

  notifications: [
    { text: "Invoice INV-2188 is 5 days overdue", time: "10 min ago" },
    { text: "Gula Aren 1kg is below minimum stock", time: "1 hour ago" },
    { text: "New order SO-1044 from Toko Sinar Jaya", time: "2 hours ago" },
  ],
};
