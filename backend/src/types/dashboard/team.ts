import type { Permission, Role } from "./shell";

export type MemberStatus = "active" | "invited" | "suspended";

export type Member = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: MemberStatus;
  lastActive?: string; // YYYY-MM-DDTHH:mm, kosong bila belum pernah masuk
  invitedOn?: string; // YYYY-MM-DD, hanya untuk status "invited"
};

/** Peran = kelompok/divisi. Nama jabatan tiap karyawan bebas, tetapi peran yang sama mengelompokkan mereka. */
export type RoleDef = {
  id: string;
  label: string;
  description: string;
  /** peran bawaan tidak bisa dihapus */
  builtin: boolean;
  /** email ketua divisi (anggota aktif dengan peran ini), kosong = belum ada */
  headEmail?: string;
};

export type PermGroup = { group: string; items: { perm: Permission; label: string; hint?: string }[] };

export type TeamData = {
  today: string; // YYYY-MM-DD
  pageSize: number;
  roles: Role[]; // urutan kolom, dari akses terluas
  /** daftar peran lengkap beserta ketua divisinya */
  roleDefs: (RoleDef & { headName?: string; members: number })[];
  roleInfo: Record<Role, { label: string; description: string }>;
  permissions: Record<Role, Permission[]>; // dari GET /api/dashboard/config (backend)
  catalog: PermGroup[];
  members: Member[];
};
