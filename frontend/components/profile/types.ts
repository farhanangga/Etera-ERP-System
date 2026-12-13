import type { Permission } from "@/components/dashboard/types";

export type NotifyKey = "lowStock" | "overdue" | "orders" | "team" | "digest";

export type ProfileData = {
  languages: { value: string; label: string }[];
  timezones: { value: string; label: string }[];
  /** `perm` kosong = ditampilkan untuk semua peran */
  notifications: { key: NotifyKey; label: string; hint: string; perm?: Permission }[];
  /** modul yang ditampilkan di kartu "Your access" */
  modules: { label: string; perm: Permission }[];
  defaults: { language: string; timezone: string; notify: Record<NotifyKey, boolean> };
};

/** Data profil tambahan yang disimpan per pengguna (di browser, pada prototipe ini) */
export type StoredProfile = {
  phone: string;
  title: string;
  language: string;
  timezone: string;
  notify: Record<NotifyKey, boolean>;
};

/** Isi GET /api/dashboard/me: data profil milik akun yang sedang login */
export type MeData = Partial<StoredProfile> & {
  name: string;
  email: string;
  photo: string | null;
  roleLabel: string;
  department: string;
  employeeId: string;
  joined: string;
} & Pick<StoredProfile, "phone" | "title">;
