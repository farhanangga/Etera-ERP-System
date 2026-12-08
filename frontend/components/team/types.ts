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
};

export type PermGroup = { group: string; items: { perm: Permission; label: string; hint?: string }[] };

export type TeamData = {
  today: string; // YYYY-MM-DD
  pageSize: number;
  roles: Role[]; // urutan kolom, dari akses terluas
  roleInfo: Record<Role, { label: string; description: string }>;
  permissions: Record<Role, Permission[]>; // dari GET /api/dashboard/config (backend)
  catalog: PermGroup[];
  members: Member[];
};
