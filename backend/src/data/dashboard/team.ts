/* Sumber data endpoint GET /api/dashboard/team. Dipindahkan dari halaman frontend
   (team/page.tsx); tipe datanya ada di src/types/dashboard/. */
import type { PermGroup, TeamData } from "../../types/dashboard/team";
import { config } from "./config";
import { TODAY, members, roles } from "../../store";

/* =====================================================================
   DATA HALAMAN TEAM & ROLES (statis) — atur semuanya di sini.
   Daftar izin tiap peran TIDAK ditulis ulang di sini: dibaca langsung dari
   lib/dashboard-config.ts, sehingga selalu sama dengan yang dipakai sidebar.
   Izin yang dipakai halaman ini:
   - team:manage → boleh membuka halaman, mengundang dan mengelola anggota
   - team:roles  → hanya Owner: mengubah izin tiap peran dan mengelola akun Owner
   Aturan keamanan di halaman: tidak bisa mengubah akun sendiri, Admin tidak
   bisa mengubah atau mengangkat Owner, dan Owner aktif terakhir tidak bisa
   diturunkan, disuspend, atau dihapus.
   Perubahan anggota dan izin disimpan di memori server (store/actions.ts) dan
   langsung dipakai sidebar dan semua halaman lewat GET /api/dashboard/config.
   ===================================================================== */

// Setiap izin di tipe `Permission` harus ada di daftar ini supaya muncul di tabel.
export const catalog: PermGroup[] = [
  {
    group: "Dashboard",
    items: [
      { perm: "dashboard:view", label: "Open the dashboard" },
      { perm: "kpi:business", label: "Business KPIs", hint: "Sales, cash, and receivable totals" },
      { perm: "kpi:staff", label: "Staff KPIs", hint: "Personal task summary, shown to Staff instead of Business KPIs" },
      { perm: "chart:sales", label: "Sales and purchases chart" },
      { perm: "products:top", label: "Top products" },
      { perm: "stock:low", label: "Low stock alerts" },
      { perm: "orders:pending", label: "Pending orders" },
      { perm: "invoices:unpaid", label: "Unpaid invoices" },
      { perm: "activity:view", label: "Activity feed" },
      { perm: "billing:plan", label: "Plan and billing" },
      { perm: "onboarding:view", label: "Onboarding checklist" },
    ],
  },
  {
    group: "Inventory",
    items: [
      { perm: "inventory:view", label: "View products and stock" },
      { perm: "inventory:manage", label: "Add and edit products" },
      { perm: "inventory:adjust", label: "Record stock in, out, and counts" },
      { perm: "inventory:cost", label: "See purchase cost and stock value" },
    ],
  },
  {
    group: "Sales",
    items: [
      { perm: "sales:view", label: "View sales" },
      { perm: "sales:create", label: "Create sales orders", hint: "Without “Manage orders”, new orders stay as drafts" },
      { perm: "sales:manage", label: "Manage orders", hint: "Confirm, ship, complete, and cancel" },
      { perm: "sales:payment", label: "Record customer payments" },
      { perm: "sales:all", label: "See everyone’s orders and customers", hint: "Without this, only orders you created" },
    ],
  },
  {
    group: "Purchasing",
    items: [
      { perm: "purchasing:view", label: "View purchasing" },
      { perm: "purchasing:create", label: "Create purchase orders", hint: "Without “Place orders”, new orders stay as drafts" },
      { perm: "purchasing:manage", label: "Place and cancel orders" },
      { perm: "purchasing:receive", label: "Receive goods" },
      { perm: "purchasing:payment", label: "Pay supplier bills" },
      { perm: "purchasing:all", label: "See everyone’s orders and suppliers" },
    ],
  },
  {
    group: "Finance",
    items: [
      { perm: "finance:view", label: "Open Finance" },
      { perm: "finance:receivables", label: "Invoices and bills", hint: "Record customer payments and pay bills" },
      { perm: "finance:cashflow", label: "Cash & bank", hint: "Account balances and transactions" },
    ],
  },
  {
    group: "HR",
    items: [
      { perm: "hr:view", label: "View employees, attendance, and leave" },
      { perm: "hr:manage", label: "Manage employees and leave" },
      { perm: "hr:payroll", label: "See salaries and run payroll" },
    ],
  },
  { group: "Reports", items: [{ perm: "reports:view", label: "Open Reports" }] },
  {
    group: "Tasks & salary",
    items: [
      { perm: "tasks:view", label: "Open Tasks", hint: "Everyone sees their own tasks. Division heads also see and assign tasks for their division" },
      { perm: "tasks:all", label: "See and assign tasks in every division", hint: "Owner and Admin" },
      { perm: "salary:view", label: "See own salary status", hint: "Whether this month’s salary has been sent" },
    ],
  },
  {
    group: "Team & settings",
    items: [
      { perm: "team:manage", label: "Manage members", hint: "Invite, change roles, suspend, remove" },
      { perm: "team:roles", label: "Edit role permissions", hint: "Owner only" },
      { perm: "settings:view", label: "View settings" },
    ],
  },
];

// Anggota tim dibaca dari src/store (seed: store/seed/members.ts). Nama mengikuti data karyawan (HR)
// bila emailnya sama, jadi tidak pernah berbeda dengan halaman HR.
export default function build(): TeamData {
  return {
    today: TODAY,
    pageSize: 50,
    roles: roles.map((r) => r.id),
    roleDefs: roles.map((r) => ({ ...r, headName: r.headEmail ? members.find((m) => m.email.toLowerCase() === r.headEmail!.toLowerCase())?.name : undefined, members: members.filter((m) => m.role === r.id && m.status !== "invited").length })),
    roleInfo: config.roleInfo,
    permissions: config.permissions,
    catalog,
    members,
  };
}
