/* =====================================================================
   PEMBUAT DATA PERUSAHAAN (workspace). Satu workspace = satu perusahaan dengan datanya sendiri:
   produk, pelanggan, order, kas, karyawan, anggota tim, izin, dan seterusnya. Perusahaan
   lain tidak bisa melihat atau mengubahnya.

   Tiga perusahaan contoh dengan data yang sengaja sangat berbeda (usaha, produk, pelanggan, supplier,
   karyawan, gaji, kategori, gudang):
     demoWorkspace()   "Toko Rina"            kopi & teh, 12 karyawan, omzet besar, data seed + riwayat
     kopiSenja()       "Kopi Senja Roastery"  roastery kecil, 4 karyawan
     kawanGroup()      "Kawan Group"          distributor bahan bangunan, 8 karyawan, produk dan satuan sendiri
   Perusahaan baru dari Sign Up dibuat oleh blankWorkspace(): kosong.

   Akun: akun utama <slug>@<slug>.etera (Owner), karyawan <nama><idKaryawan>@<slug>.etera (lihat identity.ts).
   Semua akun demo memakai password "Etera123".

   File ini hanya membuat objek data (tanpa mengimpor store/index.ts), jadi tidak ada impor
   melingkar. store/index.ts yang menyimpan dan mengaktifkannya.
   ===================================================================== */
import type { Account, Txn } from "../types/dashboard/finance";
import type { Product, Movement, Warehouse } from "../types/dashboard/inventory";
import type { Customer, Order, Payment } from "../types/dashboard/sales";
import type { PurchaseOrder, Receipt, Supplier, SupplierPayment } from "../types/dashboard/purchasing";
import type { EmpStatus, Employee, LeaveRequest } from "../types/dashboard/hr";
import type { Member } from "../types/dashboard/team";
import type { CompanySettings } from "../types/dashboard/settings";
import type { Permission, Role } from "../types/dashboard/shell";
import seedSales from "./seed/sales";
import seedPur from "./seed/purchasing";
import seedFin from "./seed/finance";
import seedInv from "./seed/inventory";
import { seedEmployees, seedLeaves } from "./seed/hr";
import { clonePermissions } from "../data/dashboard/defaultPermissions";
import { generateHistory, HISTORY_START, type People } from "./generate";
import { applyVolume, VOLUME } from "./scale";
import { payrollOf, payrollTotal } from "./payroll";
import { addDays, monthsBetween, rng } from "./util";
import { TODAY } from "./clock";
import { employeeEmail, employeeId, mainEmail } from "./identity";
import { passwords } from "./credentials";
import type { Task } from "../types/dashboard/tasks";
import type { RoleDef } from "../types/dashboard/team";
import type { PayrollPaid } from "./payrollState";
import { baseRoles } from "./roles";
import { withDemoData } from "./demoSeed";

export type Allocation = { productId: string; warehouseId: string; qty: number };
export type ManualMovement = Movement & { at?: string };
export type ExtraEvent = { at: string; who: string; text: string; module: "inventory" | "sales" | "purchasing" | "finance" | "hr" | "team" | "settings" | "account" };
export type { PayrollPaid } from "./payrollState";

/** Semua data milik satu perusahaan. Koleksi di sini adalah MASTER; yang turunan dihitung rebuild(). */
export type Workspace = {
  id: string;
  /** nama perusahaan tanpa spasi, dipakai di email akun: <slug>@<slug>.etera */
  slug: string;
  company: CompanySettings;
  categories: string[];
  units: string[];
  warehouses: Warehouse[];
  accounts: Account[];
  products: Product[];
  customers: Customer[];
  suppliers: Supplier[];
  orders: Order[];
  salesPayments: Payment[];
  purchaseOrders: PurchaseOrder[];
  receipts: Receipt[];
  supplierPayments: SupplierPayment[];
  manualTxns: Txn[];
  manualMovements: ManualMovement[];
  payrollPaid: PayrollPaid;
  allocations: Map<string, Allocation[]>;
  stamps: Map<string, string>;
  extraEvents: ExtraEvent[];
  employees: Employee[];
  leaves: LeaveRequest[];
  members: Member[];
  /** peran (divisi) beserta ketua divisinya */
  roles: RoleDef[];
  tasks: Task[];
  permissions: Record<Role, Permission[]>;
};

/** Password semua akun demo */
export const DEMO_PASSWORD = "Etera123";

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const defaultCompany = (name: string, extra: Partial<CompanySettings> = {}): CompanySettings => ({
  name,
  address: "",
  phone: "",
  email: "",
  taxId: "",
  timezone: "Asia/Jakarta",
  taxRate: 11,
  invoicePrefix: "INV",
  currency: "IDR",
  ...extra,
});

const WALK_IN: Customer = { id: "c1", name: "Walk-in customer", phone: "", city: "", termDays: 0 };

/** Karyawan + akun yang dibuat bersamaan. `main` = akun utama perusahaan (Owner). */
type PersonSeed = { key: string; name: string; position: string; department: string; role: Role; joined: string; baseSalary: number; allowance: number; phone: string; status?: EmpStatus; main?: boolean };

/** Beri tiap orang ID (DDMMYY + urutan bergabung) dan email, lalu buat akun tim yang sesuai. */
function makePeople(slug: string, list: PersonSeed[]) {
  const sorted = [...list].sort((a, b) => a.joined.localeCompare(b.joined));
  const idOf = new Map<string, string>(); // key -> ID karyawan
  const employees: Employee[] = [];
  const members: Member[] = [];
  sorted.forEach((p, i) => {
    const id = employeeId(p.joined, i + 1);
    const email = p.main ? mainEmail(slug) : employeeEmail(p.name, id, slug);
    idOf.set(p.key, id);
    employees.push({ id, name: p.name, position: p.position, department: p.department, status: p.status ?? "active", phone: p.phone, email, joined: p.joined, baseSalary: p.baseSalary, allowance: p.allowance });
    members.push({ id: `m${i + 1}`, name: p.name, email, role: p.role, status: p.status === "inactive" ? "suspended" : "active", lastActive: `${addDays(TODAY, -(i % 3))}T0${8 + (i % 2)}:${String(10 + i * 3).padStart(2, "0")}` });
    passwords[email] = DEMO_PASSWORD;
  });
  return { employees, members, idOf };
}


/** Biaya bulanan tanpa dokumen (sewa, listrik, transport, gaji, kemasan). */
function monthlyExpenses(o: { months: string[]; until: string; owner: string; ops: string; rent: number; salaryOf: (month: string) => number; seed: number }): Txn[] {
  const rand = rng(o.seed);
  const out: Txn[] = [];
  for (const m of o.months) {
    const name = MONTH_NAMES[Number(m.slice(5)) - 1]!;
    const items: Txn[] = [
      { id: `mx-${m}-rent`, date: `${m}-03`, accountId: "a2", type: "out", amount: o.rent, category: "Rent", note: `${name} store rent`, by: o.owner },
      { id: `mx-${m}-util`, date: `${m}-07`, accountId: "a3", type: "out", amount: 1350000 + rand.int(0, 25) * 10000, category: "Utilities", note: "Electricity and internet", by: o.ops },
      { id: `mx-${m}-trans`, date: `${m}-14`, accountId: "a1", type: "out", amount: 550000 + rand.int(0, 20) * 10000, category: "Transport", note: "Delivery fuel", by: o.ops },
      { id: `mx-${m}-sal`, date: `${m}-25`, accountId: "a2", type: "out", amount: o.salaryOf(m), category: "Salaries", note: `Staff salaries, ${name}`, by: o.owner },
      { id: `mx-${m}-pack`, date: `${m}-27`, accountId: "a1", type: "out", amount: 280000 + rand.int(0, 16) * 10000, category: "Packaging", note: "Packaging supplies", by: o.ops },
    ];
    out.push(...items.filter((t) => t.date <= o.until));
  }
  return out;
}

/** Produk yang dibeli dari tiap supplier: dari PO seed, sisanya menurut kategori */
function supplierProductsOf(products: Product[], pos: PurchaseOrder[], byCategory: Record<string, string>, fallback: string) {
  const map: Record<string, string[]> = {};
  for (const po of pos) for (const i of po.items) (map[po.supplierId] ??= []).includes(i.productId) || map[po.supplierId]!.push(i.productId);
  for (const p of products) if (!Object.values(map).some((l) => l.includes(p.id))) (map[byCategory[p.category] ?? fallback] ??= []).push(p.id);
  return map;
}

const base = (id: string, slug: string, company: CompanySettings, lists: Pick<Workspace, "categories" | "units" | "warehouses">): Omit<Workspace, "accounts" | "products" | "customers" | "suppliers" | "orders" | "salesPayments" | "purchaseOrders" | "receipts" | "supplierPayments" | "manualTxns" | "manualMovements" | "employees" | "leaves" | "members"> => ({
  id,
  slug,
  company,
  ...lists,
  payrollPaid: {} as PayrollPaid,
  roles: baseRoles(),
  tasks: [] as Task[],
  allocations: new Map(),
  stamps: new Map(),
  extraEvents: [],
  permissions: clonePermissions(),
});

/* ---------- 1. Toko Rina: kopi & teh, data contoh lengkap ---------- */
const TOKO_ROLES: Record<string, Role> = {
  "Rina Pratama": "owner",
  "Budi Santoso": "admin",
  "Dewi Anggraini": "manager",
  "Dedi Kurniawan": "finance",
  // dua divisi contoh yang dibuat Owner/Admin: jabatan beda-beda, peran (divisi) sama
  "Maya Puspita": "sales",
  "Yoga Pratama": "sales",
  "Sari Wulandari": "warehouse",
  "Agus Setiawan": "warehouse",
  "Rizky Ramadhan": "warehouse",
  "Fajar Nugroho": "warehouse",
};

/** Divisi contoh Toko Rina: dua peran baru (izin awalnya salinan Staff) dan ketua tiap divisi */
function tokoRoles(members: Member[], perms: Record<Role, Permission[]>): RoleDef[] {
  const email = (name: string) => members.find((m) => m.name === name)?.email;
  const roles = baseRoles();
  const head = (id: string, name: string) => {
    const r = roles.find((x) => x.id === id);
    if (r) r.headEmail = email(name);
  };
  roles.push(
    { id: "sales", label: "Sales", description: "Win customers and keep orders coming in.", builtin: false },
    { id: "warehouse", label: "Warehouse", description: "Receive, store, and ship goods.", builtin: false },
  );
  perms.sales = [...(perms.staff ?? []), "sales:payment", "sales:all"];
  perms.warehouse = [...(perms.staff ?? []), "purchasing:view", "purchasing:receive"];
  head("manager", "Dewi Anggraini");
  head("finance", "Dedi Kurniawan");
  head("staff", "Lina Marlina");
  head("sales", "Maya Puspita");
  head("warehouse", "Sari Wulandari");
  return roles;
}

/** Task contoh: tiap ketua divisi memberi tugas ke stafnya, Owner/Admin ke ketua divisi */
function tokoTasks(employees: Employee[], members: Member[]): Task[] {
  const m = (name: string) => members.find((x) => x.name === name)!;
  const mk = (n: number, to: string, by: string, title: string, description: string, priority: Task["priority"], dueIn: number, progress: number, note?: string): Task => {
    const status: Task["status"] = progress >= 100 ? "done" : progress > 0 ? "in_progress" : "todo";
    const created = addDays(TODAY, -Math.min(10, Math.max(3, 14 - dueIn)));
    return {
      id: `tk-seed-${n}`,
      title,
      description,
      assigneeEmail: m(to).email,
      assignedByEmail: m(by).email,
      assignedByName: by,
      priority,
      due: addDays(TODAY, dueIn),
      status,
      progress,
      createdOn: created,
      updatedOn: progress > 0 ? addDays(TODAY, -1) : created,
      ...(status === "done" ? { completedOn: addDays(TODAY, -1) } : {}),
      updates: progress > 0 ? [{ at: `${addDays(TODAY, -1)}T16:20:00+07:00`, by: to, text: note ?? "Update from the team.", progress, status }] : [],
    };
  };
  void employees;
  return [
    mk(1, "Maya Puspita", "Budi Santoso", "Close the December wholesale deals", "Follow up the 6 open quotations and confirm the orders before the year-end freeze.", "high", 5, 60, "4 of 6 quotations confirmed, waiting on two."),
    mk(2, "Yoga Pratama", "Maya Puspita", "Call 15 lapsed customers", "Customers with no order in 90 days. Offer the new tea bundle.", "normal", 4, 40, "6 calls done, 3 orders promised."),
    mk(3, "Maya Puspita", "Maya Puspita", "Update the price list for 2027", "Share the draft with Finance for review.", "normal", 12, 0),
    mk(4, "Yoga Pratama", "Maya Puspita", "Visit the three cafe accounts in Dago", "Check shelf stock and take reorders.", "low", -2, 30, "Visited one cafe, two left."),
    mk(5, "Agus Setiawan", "Sari Wulandari", "Stock count: coffee shelf A–C", "Count and record in Inventory › Stock count.", "high", 2, 75, "Shelf A and B done."),
    mk(6, "Rizky Ramadhan", "Sari Wulandari", "Deliver the Kawan Cafe order", "Order SO-1042, sign the delivery note.", "high", -1, 100, "Delivered and signed."),
    mk(7, "Agus Setiawan", "Sari Wulandari", "Tidy the receiving area", "Re-label the pallets before the next delivery.", "low", 7, 0),
    mk(8, "Sari Wulandari", "Rina Pratama", "Reorder plan for the holiday season", "Work out reorder quantities for the top 10 products.", "high", 6, 20, "Pulled last year’s numbers."),
    mk(9, "Lina Marlina", "Budi Santoso", "Prepare the store for the end-of-year sale", "Display, price tags, and the new QRIS sign.", "normal", 9, 10),
    mk(10, "Nia Kurniasih", "Lina Marlina", "Refresh the drinks menu board", "Add the two seasonal drinks.", "normal", 3, 50, "Draft ready, needs approval."),
    mk(11, "Dedi Kurniawan", "Rina Pratama", "Reconcile bank statements for November", "Match the bank statement with the Finance transactions.", "high", 4, 45, "Matched the first two weeks."),
    mk(12, "Dewi Anggraini", "Rina Pratama", "Supplier price review", "Compare the three coffee suppliers on price and lead time.", "normal", 10, 15),
  ];
}

export const demoWorkspace = (): Workspace => withDemoData(demoWorkspaceRaw());
function demoWorkspaceRaw(): Workspace {
  applyVolume(); // skala usaha, lihat scale.ts
  const slug = "tokorina";
  const products = seedInv.products;
  const people = makePeople(
    slug,
    seedEmployees.map((e) => ({ key: e.id, name: e.name, position: e.position, department: e.department, role: TOKO_ROLES[e.name] ?? "staff", joined: e.joined, baseSalary: e.baseSalary, allowance: e.allowance, phone: e.phone, status: e.status, ...(e.name === "Rina Pratama" ? { main: true } : {}) })),
  );
  const { employees, members, idOf } = people;
  const permissions = clonePermissions();
  const demoOrg = { roles: tokoRoles(members, permissions), tasks: tokoTasks(employees, members), permissions };
  const leaves = seedLeaves.map((l) => ({ ...l, employeeId: idOf.get(l.employeeId)! }));
  const supplierProducts = supplierProductsOf(products, seedPur.orders, { Coffee: "s1", Tea: "s2", Sweeteners: "s3", Honey: "s4", Snacks: "s6" }, "s1");
  const company = defaultCompany("Toko Rina", { address: "Jl. Braga No. 21, Bandung, Jawa Barat 40111", phone: "022-1234-5678", email: "hello@tokorina.id", industry: "Food & Beverage" });
  const gen = generateHistory({ volume: VOLUME, today: TODAY, taxRate: company.taxRate / 100, products, customers: seedSales.customers, suppliers: seedPur.suppliers, supplierProducts, seedOrders: seedSales.orders, seedPos: seedPur.orders });

  // Gaji bulan berjalan TIDAK diambil dari seed: dicatat saat payroll di halaman HR ditandai lunas.
  const seedManual = seedFin.txns.filter((t) => !t.docId && t.type === "out" && !(t.category === "Salaries" && t.date.startsWith(TODAY.slice(0, 7))));
  const firstManualMonth = seedManual.reduce((a, t) => (t.date.slice(0, 7) < a ? t.date.slice(0, 7) : a), TODAY.slice(0, 7));
  const history = monthlyExpenses({
    months: monthsBetween(HISTORY_START.slice(0, 7), addDays(`${firstManualMonth}-01`, -1).slice(0, 7)),
    until: TODAY,
    owner: "Rina Pratama",
    ops: "Dedi Kurniawan",
    rent: 12000000,
    salaryOf: (m) => payrollTotal(m, employees, leaves).net,
    seed: 4417,
  });

  return {
    ...base("toko-rina", slug, company, { categories: seedInv.categories, units: seedInv.units, warehouses: seedInv.warehouses }),
    accounts: seedFin.accounts.map((a) => ({ ...a })),
    products,
    customers: seedSales.customers,
    suppliers: seedPur.suppliers,
    orders: [...gen.orders, ...seedSales.orders],
    salesPayments: [...gen.payments, ...seedSales.payments],
    purchaseOrders: [...gen.pos, ...seedPur.orders],
    receipts: [...gen.receipts, ...seedPur.receipts],
    supplierPayments: [...gen.supplierPayments, ...seedPur.payments],
    manualTxns: [...history, ...seedManual],
    manualMovements: seedInv.movements.filter((m) => !/^(PO|SO)-/.test(m.ref)),
    employees,
    leaves,
    members,
    ...demoOrg,
    // gaji bulan ini: pimpinan sudah dibayar, sisanya belum (contoh status "terkirim / belum")
    payrollPaid: {
      [TODAY.slice(0, 7)]: Object.fromEntries(
        employees
          .filter((e) => ["Rina Pratama", "Budi Santoso", "Dewi Anggraini", "Dedi Kurniawan"].includes(e.name))
          .map((e) => [e.id, { date: addDays(TODAY, -2), by: "Rina Pratama", amount: payrollOf(e, TODAY.slice(0, 7), leaves).net, accountId: "a2" }]),
      ),
    } as PayrollPaid,
  };
}

/* ---------- 2. Kopi Senja Roastery: roastery kecil ---------- */
export const kopiSenja = (): Workspace => withDemoData(kopiSenjaRaw());
function kopiSenjaRaw(): Workspace {
  const slug = "kopisenja";
  const volume = 3;
  const sellers = ["Ayu Lestari", "Bima Aditya", "Ayu Lestari"];
  const people: People = { sellers, cashier: "Citra Maharani", finance: "Dian Permata", buyer: "Bima Aditya", packer: "Citra Maharani" };
  const mk = (id: string, sku: string, name: string, category: string, unit: string, cost: number, price: number, min: number, main: number, store: number): Product => ({
    id, sku, name, category, unit, cost, price, min: min * volume, stock: { main: main * volume, store: store * volume }, active: true,
  });
  const products = [
    mk("p1", "ES-250", "Espresso Blend 250g", "Coffee", "pack", 52000, 79000, 30, 90, 30),
    mk("p2", "HB-250", "House Blend 250g", "Coffee", "pack", 44000, 65000, 30, 80, 25),
    mk("p3", "GY-200", "Single Origin Gayo 200g", "Coffee", "pack", 68000, 98000, 20, 40, 12),
    mk("p4", "CB-500", "Cold Brew 500ml", "Coffee", "bottle", 24000, 39000, 20, 12, 6),
    mk("p5", "OC-BX", "Oat Cookie Box", "Snacks", "box", 21000, 34000, 25, 55, 20),
    mk("p6", "CP-250", "Cocoa Powder 250g", "Sweeteners", "pack", 30000, 45000, 15, 8, 3),
  ];
  const customers: Customer[] = [
    WALK_IN,
    { id: "c2", name: "Kafe Lereng", phone: "0812-7000-2201", city: "Bandung", termDays: 14 },
    { id: "c3", name: "Roti Pagi Bakery", phone: "0813-7000-2202", city: "Cimahi", termDays: 7 },
    { id: "c4", name: "Hotel Dago Asri", phone: "022-555-0303", city: "Bandung", termDays: 30 },
  ];
  const suppliers: Supplier[] = [
    { id: "s1", name: "Petani Kopi Gunung Puntang", phone: "0822-7000-3301", city: "Bandung", termDays: 14, leadDays: 4 },
    { id: "s2", name: "UD Bahan Roti Lembang", phone: "022-555-0404", city: "Lembang", termDays: 7, leadDays: 2 },
  ];
  const supplierProducts = { s1: ["p1", "p2", "p3", "p4"], s2: ["p5", "p6"] };
  const { employees, members, idOf } = makePeople(slug, [
    { key: "ayu", name: "Ayu Lestari", position: "Owner", department: "Management", role: "owner", joined: "2023-02-01", baseSalary: 9000000, allowance: 1000000, phone: "0812-7000-0001", main: true },
    { key: "bima", name: "Bima Aditya", position: "Roastery Manager", department: "Operations", role: "manager", joined: "2023-06-12", baseSalary: 6500000, allowance: 700000, phone: "0812-7000-0002" },
    { key: "citra", name: "Citra Maharani", position: "Barista & Cashier", department: "Store", role: "staff", joined: "2024-01-08", baseSalary: 5000000, allowance: 500000, phone: "0813-7000-0003" },
    { key: "dian", name: "Dian Permata", position: "Finance & Admin (part-time)", department: "Finance", role: "finance", joined: "2024-08-19", baseSalary: 3500000, allowance: 300000, phone: "0813-7000-0004" },
  ]);
  const leaves: LeaveRequest[] = [{ id: "l1", employeeId: idOf.get("citra")!, type: "annual", from: "2026-12-14", to: "2026-12-15", reason: "Family trip", status: "pending", requestedOn: TODAY }];
  const company = defaultCompany("Kopi Senja Roastery", { address: "Jl. Dago Atas No. 8, Bandung", phone: "022-7000-1122", email: "hello@kopisenja.id", industry: "Food & Beverage", invoicePrefix: "KS" });
  const gen = generateHistory({ volume, today: TODAY, taxRate: company.taxRate / 100, products, customers, suppliers, supplierProducts, seedOrders: [], seedPos: [], people });
  const history = monthlyExpenses({
    months: monthsBetween(HISTORY_START.slice(0, 7), TODAY.slice(0, 7)),
    until: TODAY,
    owner: "Dian Permata",
    ops: "Bima Aditya",
    rent: 4500000,
    salaryOf: (m) => payrollTotal(m, employees, leaves).net,
    seed: 7731,
  }).filter((t) => !(t.category === "Salaries" && t.date.startsWith(TODAY.slice(0, 7)))); // gaji bulan ini dibayar lewat HR
  return {
    ...base("kopi-senja", slug, company, {
      categories: ["Coffee", "Snacks", "Sweeteners", "Merchandise", "General"],
      units: ["pack", "bottle", "box", "pcs", "kg"],
      warehouses: [
        { id: "main", name: "Roastery", city: "Bandung" },
        { id: "store", name: "Cafe Counter", city: "Bandung" },
        { id: "east", name: "Cold Storage", city: "Bandung" },
      ],
    }),
    accounts: [
      { id: "a1", name: "Cash on hand", type: "cash", opening: 2000000 },
      { id: "a2", name: "BCA ••• 8120", type: "bank", opening: 90000000 },
      { id: "a3", name: "BRI ••• 3377", type: "bank", opening: 8000000 },
      { id: "a4", name: "QRIS wallet", type: "ewallet", opening: 500000 },
    ],
    products,
    customers,
    suppliers,
    orders: gen.orders,
    salesPayments: gen.payments,
    purchaseOrders: gen.pos,
    receipts: gen.receipts,
    supplierPayments: gen.supplierPayments,
    manualTxns: history,
    manualMovements: [],
    employees,
    leaves,
    members,
  };
}

/* ---------- 3. Kawan Group: distributor bahan bangunan ---------- */
export const kawanGroup = (): Workspace => withDemoData(kawanGroupRaw());
function kawanGroupRaw(): Workspace {
  const slug = "kawangroup";
  const volume = 7;
  const people: People = { sellers: ["Wahyu Nugraha", "Bambang Hartono", "Wahyu Nugraha"], cashier: "Ratna Dewi", finance: "Teguh Prasetyo", buyer: "Susanti Wijaya", packer: "Agung Saputra" };
  const mk = (id: string, sku: string, name: string, category: string, unit: string, cost: number, price: number, min: number, main: number, store: number, east: number): Product => ({
    id, sku, name, category, unit, cost, price, min: min * volume, stock: { main: main * volume, store: store * volume, east: east * volume }, active: true,
  });
  const products = [
    mk("p1", "CS-TR50", "Semen Tiga Roda 50kg", "Cement & Sand", "sak", 62000, 71000, 200, 900, 150, 400),
    mk("p2", "CS-GR40", "Semen Gresik 40kg", "Cement & Sand", "sak", 54000, 62000, 150, 600, 100, 250),
    mk("p3", "CS-PS25", "Pasir Cor 25kg", "Cement & Sand", "sak", 14000, 19000, 300, 1200, 200, 600),
    mk("p4", "PT-DX5", "Cat Tembok Dulux 5kg", "Paint", "kaleng", 185000, 235000, 40, 120, 30, 60),
    mk("p5", "PT-AV1", "Cat Kayu & Besi Avian 1kg", "Paint", "kaleng", 52000, 72000, 60, 180, 40, 90),
    mk("p6", "PT-KS3", "Kuas Cat 3 inch", "Paint", "pcs", 6000, 11000, 100, 300, 120, 150),
    mk("p7", "TL-PK1", "Palu Konde 1kg", "Tools", "pcs", 38000, 58000, 30, 80, 25, 40),
    mk("p8", "TL-GB1", "Gergaji Besi", "Tools", "pcs", 24000, 39000, 30, 70, 30, 35),
    mk("p9", "PF-PV3", "Pipa PVC 3 inch Rucika", "Pipes & Fittings", "batang", 78000, 105000, 80, 260, 40, 120),
    mk("p10", "PF-LP1", "Lem Pipa PVC 100g", "Pipes & Fittings", "pcs", 9000, 15000, 100, 350, 150, 100),
    mk("p11", "EL-NY15", "Kabel NYM 2x1.5mm (50m)", "Electrical", "roll", 330000, 420000, 25, 70, 10, 30),
    mk("p12", "EL-SK1", "Saklar Engkel Broco", "Electrical", "pcs", 14000, 24000, 100, 400, 200, 150),
    mk("p13", "EL-LD12", "Lampu LED 12W Philips", "Electrical", "pcs", 28000, 46000, 120, 500, 220, 200),
    mk("p14", "GN-PB2", "Paku Beton 2 inch (1kg)", "General", "dus", 160000, 210000, 20, 60, 10, 30),
  ];
  const customers: Customer[] = [
    WALK_IN,
    { id: "c2", name: "CV Bangun Sentosa", phone: "021-5550-1101", city: "Tangerang", termDays: 30 },
    { id: "c3", name: "PT Graha Mandiri Konstruksi", phone: "021-5550-1102", city: "Jakarta Barat", termDays: 45 },
    { id: "c4", name: "Toko Bangunan Makmur Jaya", phone: "021-8800-2203", city: "Bekasi", termDays: 21 },
    { id: "c5", name: "Kontraktor Pak Hendri", phone: "0812-9900-3304", city: "Serpong", termDays: 14 },
    { id: "c6", name: "Developer Griya Asri Residence", phone: "021-5398-4405", city: "BSD", termDays: 60 },
    { id: "c7", name: "Bengkel Las Maju Terus", phone: "0857-1200-5506", city: "Tangerang", termDays: 7 },
  ];
  const suppliers: Supplier[] = [
    { id: "s1", name: "PT Semen Nusantara Distribusi", phone: "021-4600-1001", city: "Cibinong", termDays: 30, leadDays: 3 },
    { id: "s2", name: "Pabrik Cat Prima Jaya", phone: "021-4600-1002", city: "Cikarang", termDays: 30, leadDays: 5 },
    { id: "s3", name: "Grosir Perkakas Surya", phone: "021-6300-1003", city: "Jakarta Kota", termDays: 14, leadDays: 2 },
    { id: "s4", name: "UD Pipa & Listrik Abadi", phone: "021-6300-1004", city: "Jakarta Kota", termDays: 21, leadDays: 3 },
  ];
  const supplierProducts = { s1: ["p1", "p2", "p3"], s2: ["p4", "p5", "p6"], s3: ["p7", "p8", "p14"], s4: ["p9", "p10", "p11", "p12", "p13"] };
  const { employees, members, idOf } = makePeople(slug, [
    { key: "hendra", name: "Hendra Kawan", position: "Owner & Director", department: "Management", role: "owner", joined: "2019-05-02", baseSalary: 18000000, allowance: 3000000, phone: "0811-3000-0001", main: true },
    { key: "susanti", name: "Susanti Wijaya", position: "Operations Admin", department: "Operations", role: "admin", joined: "2020-02-17", baseSalary: 11000000, allowance: 1500000, phone: "0811-3000-0002" },
    { key: "bambang", name: "Bambang Hartono", position: "Sales Manager", department: "Sales", role: "manager", joined: "2020-09-07", baseSalary: 10000000, allowance: 1500000, phone: "0812-3000-0003" },
    { key: "teguh", name: "Teguh Prasetyo", position: "Finance & Tax", department: "Finance", role: "finance", joined: "2021-03-01", baseSalary: 9000000, allowance: 1000000, phone: "0812-3000-0004" },
    { key: "wahyu", name: "Wahyu Nugraha", position: "Sales Executive", department: "Sales", role: "staff", joined: "2022-06-13", baseSalary: 6500000, allowance: 1000000, phone: "0813-3000-0005" },
    { key: "agung", name: "Agung Saputra", position: "Warehouse Lead", department: "Warehouse", role: "staff", joined: "2022-10-24", baseSalary: 5800000, allowance: 800000, phone: "0813-3000-0006" },
    { key: "joko", name: "Joko Santoso", position: "Delivery Driver", department: "Operations", role: "staff", joined: "2023-07-10", baseSalary: 5000000, allowance: 900000, phone: "0821-3000-0007" },
    { key: "ratna", name: "Ratna Dewi", position: "Cashier", department: "Store", role: "staff", joined: "2024-01-15", baseSalary: 5000000, allowance: 600000, phone: "0821-3000-0008" },
  ]);
  const leaves: LeaveRequest[] = [
    { id: "l1", employeeId: idOf.get("agung")!, type: "annual", from: "2026-12-28", to: "2026-12-31", reason: "Year-end holiday", status: "pending", requestedOn: addDays(TODAY, -2) },
    { id: "l2", employeeId: idOf.get("ratna")!, type: "sick", from: "2026-11-23", to: "2026-11-24", reason: "Fever", status: "approved", requestedOn: "2026-11-23", decidedBy: "Susanti Wijaya" },
    { id: "l3", employeeId: idOf.get("wahyu")!, type: "unpaid", from: "2026-11-16", to: "2026-11-16", reason: "Family matter", status: "approved", requestedOn: "2026-11-12", decidedBy: "Hendra Kawan" },
  ];
  const company = defaultCompany("Kawan Group", { address: "Jl. Gatot Subroto Km 4 No. 17, Tangerang, Banten 15117", phone: "021-5550-0000", email: "info@kawangroup.co.id", taxId: "01.234.567.8-415.000", industry: "Distribution", invoicePrefix: "KG" });
  const gen = generateHistory({ volume, today: TODAY, taxRate: company.taxRate / 100, products, customers, suppliers, supplierProducts, seedOrders: [], seedPos: [], people });
  const history = monthlyExpenses({
    months: monthsBetween(HISTORY_START.slice(0, 7), TODAY.slice(0, 7)),
    until: TODAY,
    owner: "Teguh Prasetyo",
    ops: "Susanti Wijaya",
    rent: 18000000,
    salaryOf: (m) => payrollTotal(m, employees, leaves).net,
    seed: 9102,
  }).filter((t) => !(t.category === "Salaries" && t.date.startsWith(TODAY.slice(0, 7))));
  return {
    ...base("kawan-group", slug, company, {
      categories: ["Cement & Sand", "Paint", "Tools", "Pipes & Fittings", "Electrical", "General"],
      units: ["sak", "kaleng", "pcs", "batang", "roll", "dus"],
      warehouses: [
        { id: "main", name: "Gudang Utama", city: "Tangerang" },
        { id: "store", name: "Toko Depan", city: "Tangerang" },
        { id: "east", name: "Gudang Cadangan", city: "Cikupa" },
      ],
    }),
    accounts: [
      { id: "a1", name: "Kas Toko", type: "cash", opening: 15000000 },
      { id: "a2", name: "BCA ••• 5521", type: "bank", opening: 450000000 },
      { id: "a3", name: "Mandiri ••• 8803", type: "bank", opening: 80000000 },
      { id: "a4", name: "QRIS BCA", type: "ewallet", opening: 3000000 },
    ],
    products,
    customers,
    suppliers,
    orders: gen.orders,
    salesPayments: gen.payments,
    purchaseOrders: gen.pos,
    receipts: gen.receipts,
    supplierPayments: gen.supplierPayments,
    manualTxns: history,
    manualMovements: [],
    employees,
    leaves,
    members,
  };
}

/* ---------- 4. Perusahaan baru dari Sign Up: kosong ---------- */
export function blankWorkspace(o: { id: string; slug: string; companyName: string; ownerName: string; industry?: string }): Workspace {
  const company = defaultCompany(o.companyName, { ...(o.industry ? { industry: o.industry } : {}) });
  const { employees, members } = makePeople(o.slug, [{ key: "owner", name: o.ownerName, position: "Owner", department: "Management", role: "owner", joined: TODAY, baseSalary: 0, allowance: 0, phone: "", main: true }]);
  return {
    ...base(o.id, o.slug, company, {
      categories: ["General", "Raw Materials", "Finished Goods", "Packaging", "Other"],
      units: ["pcs", "pack", "box", "kg", "liter"],
      warehouses: [
        { id: "main", name: "Main Warehouse", city: "" },
        { id: "store", name: "Store Front", city: "" },
        { id: "east", name: "Secondary Storage", city: "" },
      ],
    }),
    accounts: [
      { id: "a1", name: "Cash on hand", type: "cash", opening: 0 },
      { id: "a2", name: "Main bank account", type: "bank", opening: 0 },
      { id: "a3", name: "Second bank account", type: "bank", opening: 0 },
      { id: "a4", name: "QRIS wallet", type: "ewallet", opening: 0 },
    ],
    products: [],
    customers: [{ ...WALK_IN }],
    suppliers: [],
    orders: [],
    salesPayments: [],
    purchaseOrders: [],
    receipts: [],
    supplierPayments: [],
    manualTxns: [],
    manualMovements: [],
    employees,
    leaves: [],
    members,
  };
}
