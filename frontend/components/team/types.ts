import type { Permission, Role } from "@/components/dashboard/types";

export type MemberStatus = "active" | "invited" | "suspended";

export type Member = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: MemberStatus;
  lastActive?: string; // YYYY-MM-DDTHH:mm, kosong bila belum pernah masuk
  invitedOn?: string; // YYYY-MM-DD, hanya untuk status "invited"
  photo?: string;
};

/** Peran = kelompok/divisi. Nama jabatan karyawan bebas, tetapi peran yang sama mengelompokkan mereka. */
export type RoleDef = {
  id: string;
  label: string;
  description: string;
  builtin: boolean;
  headEmail?: string;
  headName?: string;
  members: number;
};

export type PermGroup = { group: string; items: { perm: Permission; label: string; hint?: string }[] };

export type TeamData = {
  today: string; // YYYY-MM-DD
  pageSize: number;
  roles: Role[]; // urutan kolom, dari akses terluas
  roleDefs: RoleDef[];
  roleInfo: Record<Role, { label: string; description: string }>;
  permissions: Record<Role, Permission[]>; // dari GET /api/dashboard/config (backend)
  catalog: PermGroup[];
  members: Member[];
};
