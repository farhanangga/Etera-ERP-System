/* Sumber data endpoint GET /api/dashboard/team. Dipindahkan dari halaman frontend
   (team/page.tsx); tipe datanya ada di src/types/dashboard/. */
import type { Member, PermGroup, TeamData } from "../../types/dashboard/team";
import { config } from "./config";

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
   Catatan: hanya untuk prototipe. Perubahan tidak tersimpan (hilang saat
   halaman dimuat ulang), dan perubahan izin belum memengaruhi aplikasi.
   Untuk produksi, simpan lewat API dan terapkan aturan yang sama di server.
   ===================================================================== */

// Setiap izin di tipe `Permission` harus ada di daftar ini supaya muncul di tabel.
const catalog: PermGroup[] = [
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
    group: "Team & settings",
    items: [
      { perm: "team:manage", label: "Manage members", hint: "Invite, change roles, suspend, remove" },
      { perm: "team:roles", label: "Edit role permissions", hint: "Owner only" },
      { perm: "settings:view", label: "View settings" },
    ],
  },
];

// Anggota contoh. Lima akun pertama sama dengan akun demo di halaman Sign In.
const members: Member[] = [
  { id: "m1", name: "Rina Pratama", email: "owner@etera.app", role: "owner", status: "active", lastActive: "2026-11-27T08:41" },
  { id: "m2", name: "Budi Santoso", email: "admin@etera.app", role: "admin", status: "active", lastActive: "2026-11-27T08:05" },
  { id: "m3", name: "Dewi Anggraini", email: "manager@etera.app", role: "manager", status: "active", lastActive: "2026-11-26T17:30" },
  { id: "m4", name: "Dedi Kurniawan", email: "finance@etera.app", role: "finance", status: "active", lastActive: "2026-11-27T07:58" },
  { id: "m5", name: "Sari Wulandari", email: "staff@etera.app", role: "staff", status: "active", lastActive: "2026-11-27T08:30" },
  { id: "m6", name: "Lina Marlina", email: "lina@tokorina.id", role: "staff", status: "active", lastActive: "2026-11-25T16:12" },
  { id: "m7", name: "", email: "agus@tokorina.id", role: "staff", status: "invited", invitedOn: "2026-11-25" },
  { id: "m8", name: "", email: "maya@tokorina.id", role: "manager", status: "invited", invitedOn: "2026-11-20" },
  { id: "m9", name: "Fajar Nugroho", email: "fajar@tokorina.id", role: "staff", status: "suspended", lastActive: "2026-11-14T15:20" },
];

const data: TeamData = {
  today: "2026-11-27", // dianggap "hari ini"
  pageSize: 8,
  roles: ["owner", "admin", "manager", "finance", "staff"],
  roleInfo: config.roleInfo,
  permissions: config.permissions,
  catalog,
  members,
};

export default data;
