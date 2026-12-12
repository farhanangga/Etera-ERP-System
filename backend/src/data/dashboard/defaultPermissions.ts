import type { Permission, Role } from "../../types/dashboard/shell";

/* Izin bawaan tiap peran. Setiap perusahaan baru memulai dari salinan ini, lalu Owner/Admin bisa
   mengubahnya sendiri di Team & Roles (disimpan per perusahaan).

   - Admin SELALU sama dengan Owner (lihat syncAdmin di bawah). Tabel izin tidak bisa mengubah keduanya.
   - Peran baru yang dibuat Owner/Admin memulai dari salinan izin salah satu peran (mis. Staff).
   - "tasks:view" dan "salary:view" ada di semua peran: tiap orang melihat task dan status gajinya sendiri. */
const OWNER: Permission[] = [
  "dashboard:view", "inventory:view", "inventory:manage", "inventory:adjust", "inventory:cost",
  "sales:view", "sales:create", "sales:manage", "sales:payment", "sales:all",
  "purchasing:view", "purchasing:create", "purchasing:manage", "purchasing:receive", "purchasing:payment", "purchasing:all",
  "finance:view", "hr:view", "hr:manage", "hr:payroll", "reports:view", "team:manage", "team:roles", "settings:view", "settings:company",
  "tasks:view", "tasks:all", "salary:view",
  "kpi:business", "chart:sales", "finance:receivables", "finance:cashflow", "products:top", "stock:low",
  "orders:pending", "invoices:unpaid", "activity:view", "billing:plan", "onboarding:view",
];

export const defaultPermissions: Record<Role, Permission[]> = {
  owner: OWNER,
  admin: OWNER,
  hr: ["dashboard:view", "hr:view", "hr:manage", "reports:view", "settings:view", "tasks:view", "salary:view", "kpi:staff", "activity:view"],
  manager: [
    "dashboard:view", "inventory:view", "inventory:manage", "inventory:adjust", "inventory:cost",
    "sales:view", "sales:create", "sales:manage", "sales:all", "purchasing:view", "purchasing:create", "purchasing:manage", "purchasing:receive", "purchasing:all", "reports:view", "settings:view",
    "tasks:view", "salary:view",
    "kpi:business", "chart:sales", "products:top", "stock:low", "orders:pending", "activity:view",
  ],
  finance: [
    "dashboard:view", "sales:view", "sales:payment", "sales:all", "hr:view", "hr:payroll", "purchasing:view", "purchasing:payment", "purchasing:all", "finance:view", "reports:view", "settings:view",
    "tasks:view", "salary:view",
    "kpi:business", "chart:sales", "finance:receivables", "finance:cashflow", "invoices:unpaid", "activity:view",
  ],
  staff: [
    "dashboard:view", "inventory:view", "inventory:adjust", "sales:view", "sales:create", "settings:view",
    "tasks:view", "salary:view",
    "kpi:staff", "products:top", "stock:low", "orders:pending", "activity:view",
  ],
};

/** Salinan baru (supaya perubahan satu perusahaan tidak mengubah perusahaan lain) */
export const clonePermissions = (): Record<Role, Permission[]> =>
  Object.fromEntries(Object.entries(defaultPermissions).map(([role, list]) => [role, [...list]]));

/** Admin selalu punya izin yang sama dengan Owner */
export function syncAdmin(p: Record<Role, Permission[]>) {
  p.admin = [...(p.owner ?? OWNER)];
}
