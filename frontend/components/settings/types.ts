import type { Permission } from "@/components/dashboard/types";
import type { IconName } from "@/components/ui/Icon";

/* ---------- daftar menu di /dashboard/settings ---------- */
export type SettingsItem = {
  title: string;
  description: string;
  href: string;
  icon: IconName;
  perm: Permission;
};

/* ---------- notifikasi ---------- */
export type NotifChannel = "inApp" | "email";

/** Satu jenis pemberitahuan. Hanya tampil untuk peran yang punya izin `perm`. */
export type NotifEvent = {
  id: string;
  label: string;
  description: string;
  perm: Permission;
  defaults: Record<NotifChannel, boolean>;
};

export type NotificationsData = {
  notifications: NotifEvent[];
};

/* ---------- perusahaan ---------- */
export type CompanySettings = {
  name: string;
  address: string;
  phone: string;
  email: string;
  taxId: string; // NPWP
  timezone: string;
  taxRate: number; // PPN (%)
  invoicePrefix: string;
  currency: string;
};

export type CompanyData = {
  company: CompanySettings;
  timezones: { value: string; label: string }[];
};

/* ---------- log aktivitas ---------- */
export type ActivityModule = "inventory" | "sales" | "purchasing" | "finance" | "hr" | "team" | "settings" | "account";

export type ActivityEntry = {
  id: string;
  who: string; // nama lengkap, sama dengan nama akun
  text: string; // contoh: "confirmed order SO-1044"
  module: ActivityModule;
  time: string; // ISO dengan zona waktu
};

export type ActivityData = {
  entries: ActivityEntry[];
  modules: { value: ActivityModule; label: string }[];
};

/* ---------- tema warna (statis dulu) ---------- */
export type ThemePalette = {
  primary: string; // sidebar, tombol, judul
  accent: string; // sorotan, menu aktif, hover
  background: string; // latar halaman
};

/** Satu kelompok warna siap pakai. Pengguna hanya memilih, tidak mengubah warnanya. */
export type ThemePreset = {
  id: string;
  name: string;
  description: string;
  colors: ThemePalette;
};

export type ThemeData = {
  light: ThemePreset[]; // 6 tema terang
  dark: ThemePreset[]; // 6 tema gelap (memilihnya otomatis menjadikan aplikasi bermode gelap)
  selected: string; // id tema yang dipilih
};

/* ---------- informasi website ---------- */
export type AboutData = {
  version: string;
  lastUpdated: string; // YYYY-MM-DD
  details: { label: string; value: string }[];
  releases: { version: string; date: string; notes: string[] }[];
};
