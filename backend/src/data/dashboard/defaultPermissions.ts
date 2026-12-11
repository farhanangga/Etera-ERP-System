import type { Permission, Role } from "../../types/dashboard/shell";

/* Izin bawaan tiap peran. Setiap perusahaan baru memulai dari salinan ini, lalu Owner bisa
   mengubahnya sendiri di Team & Roles (disimpan per perusahaan). */
export const defaultPermissions: Record<Role, Permission[]> = {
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
  };

/** Salinan baru (supaya perubahan satu perusahaan tidak mengubah perusahaan lain) */
export const clonePermissions = (): Record<Role, Permission[]> => ({
  owner: [...defaultPermissions.owner],
  admin: [...defaultPermissions.admin],
  manager: [...defaultPermissions.manager],
  finance: [...defaultPermissions.finance],
  staff: [...defaultPermissions.staff],
});
