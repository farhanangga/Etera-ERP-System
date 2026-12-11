/* =====================================================================
   PEMBUAT DATA PERUSAHAAN (workspace). Satu workspace = satu perusahaan dengan datanya sendiri:
   produk, pelanggan, order, kas, karyawan, anggota tim, izin, tema, dan seterusnya. Perusahaan
   lain tidak bisa melihat atau mengubahnya.

   Ada tiga jenis:
     demoWorkspace()   "Toko Rina": data contoh lengkap (seed + riwayat), akun owner@etera.app dll.
     kopiSenja()       "Kopi Senja Roastery": perusahaan kedua dengan data sendiri yang lebih kecil,
                       untuk mencoba bahwa data kedua perusahaan benar-benar terpisah.
     blankWorkspace()  perusahaan baru dari Sign Up: kosong (hanya pelanggan "Walk-in" dan pemiliknya).

   File ini hanya membuat objek data (tanpa mengimpor store/index.ts), jadi tidak ada impor
   melingkar. store/index.ts yang menyimpan dan mengaktifkannya.
   ===================================================================== */
import type { Account, Txn } from "../types/dashboard/finance";
import type { Product, Movement } from "../types/dashboard/inventory";
import type { Customer, Order, Payment } from "../types/dashboard/sales";
import type { PurchaseOrder, Receipt, Supplier, SupplierPayment } from "../types/dashboard/purchasing";
import type { Employee, LeaveRequest } from "../types/dashboard/hr";
import type { Member } from "../types/dashboard/team";
import type { CompanySettings, ThemeSelection } from "../types/dashboard/settings";
import type { Permission, Role } from "../types/dashboard/shell";
import seedSales from "./seed/sales";
import seedPur from "./seed/purchasing";
import seedFin from "./seed/finance";
import seedInv from "./seed/inventory";
import { members as seedMembers } from "./seed/members";
import { seedEmployees, seedLeaves } from "../data/dashboard/hr";
import { clonePermissions } from "../data/dashboard/defaultPermissions";
import { generateHistory, HISTORY_START, type People } from "./generate";
import { applyVolume, VOLUME } from "./scale";
import { payrollTotal } from "./payroll";
import { addDays, monthsBetween, rng } from "./util";
import { TODAY } from "./clock";

export type Allocation = { productId: string; warehouseId: string; qty: number };
export type ManualMovement = Movement & { at?: string };
export type ExtraEvent = { at: string; who: string; text: string; module: "inventory" | "sales" | "purchasing" | "finance" | "hr" | "team" | "settings" | "account" };
export type PayrollPaid = Record<string, { date: string; by: string; amount: number }>;

/** Semua data milik satu perusahaan. Koleksi di sini adalah MASTER; yang turunan dihitung rebuild(). */
export type Workspace = {
  id: string;
  company: CompanySettings;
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
  permissions: Record<Role, Permission[]>;
  theme: ThemeSelection;
};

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

const base = (id: string, company: CompanySettings, theme: ThemeSelection): Omit<Workspace, "accounts" | "products" | "customers" | "suppliers" | "orders" | "salesPayments" | "purchaseOrders" | "receipts" | "supplierPayments" | "manualTxns" | "manualMovements" | "employees" | "leaves" | "members"> => ({
  id,
  company,
  payrollPaid: {},
  allocations: new Map(),
  stamps: new Map(),
  extraEvents: [],
  permissions: clonePermissions(),
  theme,
});

/* ---------- 1. Toko Rina: data contoh lengkap ---------- */
export function demoWorkspace(): Workspace {
  applyVolume(); // skala usaha, lihat scale.ts
  const products = seedInv.products;
  const employees = seedEmployees.map((e) => ({ ...e }));
  const leaves = seedLeaves.map((l) => ({ ...l }));
  const supplierProducts = supplierProductsOf(products, seedPur.orders, { Coffee: "s1", Tea: "s2", Sweeteners: "s3", Honey: "s4", Snacks: "s6" }, "s1");
  const company = defaultCompany("Toko Rina", { address: "Jl. Braga No. 21, Bandung, Jawa Barat 40111", phone: "022-1234-5678", email: "hello@tokorina.id" });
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
    ...base("toko-rina", company, { light: "brown-orange", dark: "dark-brown", darkMode: false }),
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
    members: seedMembers.map((m) => ({ ...m })),
  };
}

/* ---------- 2. Kopi Senja Roastery: perusahaan kedua, data sendiri ---------- */
export function kopiSenja(): Workspace {
  const volume = 3;
  const people: People = { sellers: ["Ayu Lestari", "Bima Aditya", "Ayu Lestari"], cashier: "Citra Maharani", finance: "Ayu Lestari", buyer: "Bima Aditya", packer: "Citra Maharani" };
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
  const employees: Employee[] = [
    { id: "e1", name: "Ayu Lestari", position: "Owner", department: "Management", status: "active", phone: "0812-7000-0001", email: "owner@kopisenja.id", joined: "2023-02-01", baseSalary: 9000000, allowance: 1000000 },
    { id: "e2", name: "Bima Aditya", position: "Roastery Manager", department: "Operations", status: "active", phone: "0812-7000-0002", email: "manager@kopisenja.id", joined: "2023-06-12", baseSalary: 6500000, allowance: 700000 },
    { id: "e3", name: "Citra Maharani", position: "Barista & Cashier", department: "Store", status: "active", phone: "0813-7000-0003", email: "staff@kopisenja.id", joined: "2024-01-08", baseSalary: 5000000, allowance: 500000 },
  ];
  const leaves: LeaveRequest[] = [{ id: "l1", employeeId: "e3", type: "annual", from: "2026-12-14", to: "2026-12-15", reason: "Family trip", status: "pending", requestedOn: TODAY }];
  const company = defaultCompany("Kopi Senja Roastery", { address: "Jl. Dago Atas No. 8, Bandung", phone: "022-7000-1122", email: "hello@kopisenja.id", industry: "Food & Beverage", invoicePrefix: "KS" });
  const gen = generateHistory({ volume, today: TODAY, taxRate: company.taxRate / 100, products, customers, suppliers, supplierProducts, seedOrders: [], seedPos: [], people });
  const history = monthlyExpenses({
    months: monthsBetween(HISTORY_START.slice(0, 7), TODAY.slice(0, 7)),
    until: TODAY,
    owner: people.finance,
    ops: people.buyer,
    rent: 4500000,
    salaryOf: (m) => payrollTotal(m, employees, leaves).net,
    seed: 7731,
  }).filter((t) => !(t.category === "Salaries" && t.date.startsWith(TODAY.slice(0, 7)))); // gaji bulan ini dibayar lewat HR
  const members: Member[] = [
    { id: "m1", name: "Ayu Lestari", email: "owner@kopisenja.id", role: "owner", status: "active", lastActive: `${TODAY}T08:20` },
    { id: "m2", name: "Bima Aditya", email: "manager@kopisenja.id", role: "manager", status: "active", lastActive: `${TODAY}T08:02` },
    { id: "m3", name: "Citra Maharani", email: "staff@kopisenja.id", role: "staff", status: "active", lastActive: `${addDays(TODAY, -1)}T16:40` },
  ];
  return {
    ...base("kopi-senja", company, { light: "ocean", dark: "dark-ocean", darkMode: false }),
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

/* ---------- 3. Perusahaan baru dari Sign Up: kosong ---------- */
export function blankWorkspace(o: { id: string; companyName: string; ownerName: string; ownerEmail: string; industry?: string }): Workspace {
  const company = defaultCompany(o.companyName, { ...(o.industry ? { industry: o.industry } : {}) });
  return {
    ...base(o.id, company, { light: "brown-orange", dark: "dark-brown", darkMode: false }),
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
    employees: [{ id: "e1", name: o.ownerName, position: "Owner", department: "Management", status: "active", phone: "", email: o.ownerEmail, joined: TODAY, baseSalary: 0, allowance: 0 }],
    leaves: [],
    members: [{ id: "m1", name: o.ownerName, email: o.ownerEmail, role: "owner", status: "active", lastActive: `${TODAY}T10:45` }],
  };
}
