/* =====================================================================
   SATU SUMBER DATA (single source of truth) untuk semua halaman dashboard, PER PERUSAHAAN.

   Setiap perusahaan (workspace, lihat factories.ts) punya catatan dasarnya sendiri: produk,
   pelanggan, supplier, order, PO, pembayaran, karyawan, anggota tim, dan izin.
   Semua yang lain DITURUNKAN dari catatan itu oleh rebuild():

     order penjualan  -> invoice (Finance), pembayaran -> kas masuk,
                         order terkirim -> stok keluar, penjualan -> Reports & Dashboard
     purchase order   -> bill (Finance), penerimaan -> stok masuk,
                         pembayaran supplier -> kas keluar
     karyawan (HR)    -> nama anggota tim

   Cara kerja banyak perusahaan: setiap request memanggil activate(id) lebih dulu (lihat
   routes/dashboardRoutes.ts). Semua `export let` di bawah lalu menunjuk ke data perusahaan itu,
   jadi kode lain (actions.ts, events.ts, data/dashboard/*) cukup membaca `orders`, `products`, dst.
   tanpa tahu ada banyak perusahaan. Node memproses satu handler sinkron sampai selesai, sehingga
   data dua perusahaan tidak pernah tercampur dalam satu request.
   Untuk produksi: activate(id) menjadi "ambil data perusahaan dari database", dan tiap tabel
   punya kolom company_id.
   ===================================================================== */
import type { Order, Payment, PayStatus } from "../types/dashboard/sales";
import type { PurchaseOrder, Receipt, SupplierPayment, Supplier } from "../types/dashboard/purchasing";
import type { Account, FinDoc, Txn } from "../types/dashboard/finance";
import type { Movement, Product, Warehouse } from "../types/dashboard/inventory";
import type { Customer } from "../types/dashboard/sales";
import type { Member, RoleDef } from "../types/dashboard/team";
import type { Task } from "../types/dashboard/tasks";
import type { Employee, LeaveRequest } from "../types/dashboard/hr";
import type { CompanySettings } from "../types/dashboard/settings";
import type { Permission, Role } from "../types/dashboard/shell";
import seedSales from "./seed/sales";
import { setHrData } from "../data/dashboard/hr";
import { HISTORY_START } from "./generate";
import { isBooked, isOpenBill, netOf, totalOf, unitsOf } from "./calc";
import { addDays, clock, prettyStamp, weekday } from "./util";
import { payrollTotal } from "./payroll";
import { payrollPaid, setPayrollPaid } from "./payrollState";
import { TODAY } from "./clock";
import { companySlug, mainEmail } from "./identity";
import { blankWorkspace, demoWorkspace, kawanGroup, kopiSenja, type Allocation, type ExtraEvent, type ManualMovement, type Workspace } from "./factories";

export { TODAY, payrollPaid };
export type { Allocation, ExtraEvent, ManualMovement, Workspace };

/* ---------- daftar perusahaan ---------- */
const registry = new Map<string, Workspace>();
/** Batas jumlah perusahaan (mengendalikan memori dan penyalahgunaan Sign Up). Atur lewat MAX_WORKSPACES. */
export const MAX_WORKSPACES = Number(process.env.MAX_WORKSPACES) || 10;
for (const w of [demoWorkspace(), kawanGroup(), kopiSenja()]) registry.set(w.id, w);

export const workspaceCount = () => registry.size;
export const companyNameTaken = (name: string) => [...registry.values()].some((w) => w.company.name.trim().toLowerCase() === name.trim().toLowerCase());
/** Nama yang berbeda tetapi menghasilkan slug (dan email) yang sama, mis. "Kawan Group" dan "KawanGroup" */
export const slugTaken = (slug: string) => [...registry.values()].some((w) => w.slug === slug);
export const addWorkspace = (w: Workspace) => void registry.set(w.id, w);
export const workspaceIdTaken = (id: string) => registry.has(id);

/** Cari anggota (dan perusahaannya) dari email. Email unik di seluruh aplikasi. */
export function findMemberAnywhere(email: string): { workspaceId: string; member: Member; companyName: string } | undefined {
  const e = email.trim().toLowerCase();
  for (const w of registry.values()) {
    const member = w.members.find((m) => m.email.toLowerCase() === e);
    if (member) return { workspaceId: w.id, member, companyName: w.company.name };
  }
  return undefined;
}

/* ---------- data perusahaan yang sedang aktif ---------- */
export const methods = seedSales.methods;
export let warehouses: Warehouse[] = [];
export let categories: string[] = [];
export let units: string[] = [];
export let activeWorkspaceId = "";
export let slug = ""; // nama perusahaan tanpa spasi (untuk email akun)
export let company!: CompanySettings; // objek yang sama dengan Settings > Company (diubah di tempat)
export let taxRate = 0.11; // PPN, dipakai Sales dan Purchasing (dihitung ulang di rebuild)
export let accounts: Account[] = [];
export let products: Product[] = []; // master produk: harga, modal, minimum, stok
export let customers: Customer[] = [];
export let suppliers: Supplier[] = [];
export let walkInId = "";
export let employees: Employee[] = [];
export let leaves: LeaveRequest[] = [];
export let orders: Order[] = [];
export let salesPayments: Payment[] = [];
export let purchaseOrders: PurchaseOrder[] = [];
export let receipts: Receipt[] = [];
export let supplierPayments: SupplierPayment[] = [];
/** Transaksi kas yang dicatat tangan (biaya bulanan + yang dicatat di halaman Finance) */
export let manualTxns: Txn[] = [];
/** Pergerakan stok manual (penyesuaian, stok awal, transfer). Yang dari PO/order diturunkan otomatis. */
export let manualMovements: ManualMovement[] = [];
/** Dari gudang mana tiap order dikirim (hanya untuk order yang dikirim lewat aplikasi ini) */
export let allocations = new Map<string, Allocation[]>();
/** Jam pencatatan (HH:mm) untuk catatan yang dibuat lewat aplikasi: id -> jam. Dipakai store/events.ts */
export let stamps = new Map<string, string>();
/** Aktivitas yang tidak punya catatan sendiri (peran, pengaturan, akun). Dipakai store/events.ts */
export let extraEvents: ExtraEvent[] = [];
/** Anggota tim (master). Nama disamakan dengan data karyawan di rebuild() */
export let memberStore: Member[] = [];

/** Tiga akses yang SELALU dimiliki setiap akun, tidak bisa dicabut */
export const MANDATORY_PERMS: Permission[] = ["dashboard:view", "tasks:view", "salary:view"];

/** Izin yang berlaku untuk satu akun: Owner/Admin selalu penuh; akun lain memakai akses yang dipilih
    Owner/Admin saat membuatnya (member.access), atau izin perannya bila belum dipilih. */
export function effectivePerms(email: string, role: Role): Permission[] {
  if (role === "owner" || role === "admin") return permissions[role] ?? [];
  const m = memberStore.find((x) => x.email.toLowerCase() === email.toLowerCase());
  return [...new Set([...MANDATORY_PERMS, ...(m?.access ?? permissions[role] ?? [])])];
}
export let permissions!: Record<Role, Permission[]>;
/** Peran (divisi) beserta ketua divisinya */
export let roles: RoleDef[] = [];
/** Task yang diberikan Owner/Admin/ketua divisi ke staf */
export let tasks: Task[] = [];

export const productOf = (id: string) => products.find((p) => p.id === id);
export const customerOf = (id: string) => customers.find((c) => c.id === id);
export const supplierOf = (id: string) => suppliers.find((s) => s.id === id);
export const stockOf = (p: Product) => Object.values(p.stock).reduce((s, n) => s + n, 0);
export const digits = (s: string) => s.replace(/\D/g, "");

/** Jadikan perusahaan ini yang aktif. false = tidak ada perusahaan dengan id itu. */
export function activate(id: string): boolean {
  const w = registry.get(id);
  if (!w) return false;
  if (activeWorkspaceId === id) return true;
  activeWorkspaceId = id;
  slug = w.slug;
  company = w.company;
  warehouses = w.warehouses;
  categories = w.categories;
  units = w.units;
  accounts = w.accounts;
  products = w.products;
  customers = w.customers;
  suppliers = w.suppliers;
  walkInId = w.customers.find((c) => c.termDays === 0)?.id ?? "";
  employees = w.employees;
  leaves = w.leaves;
  setHrData(w.employees, w.leaves);
  setPayrollPaid(w.payrollPaid);
  orders = w.orders;
  salesPayments = w.salesPayments;
  purchaseOrders = w.purchaseOrders;
  receipts = w.receipts;
  supplierPayments = w.supplierPayments;
  manualTxns = w.manualTxns;
  manualMovements = w.manualMovements;
  allocations = w.allocations;
  stamps = w.stamps;
  extraEvents = w.extraEvents;
  memberStore = w.members;
  permissions = w.permissions;
  roles = w.roles;
  tasks = w.tasks;
  rebuild();
  return true;
}

/** Buat perusahaan baru (Sign Up) dan daftarkan. Akun utamanya: <slug>@<slug>.etera */
export function createCompany(o: { companyName: string; ownerName: string; industry?: string }): { id: string; email: string } {
  const slug = companySlug(o.companyName);
  addWorkspace(blankWorkspace({ id: slug, slug, ...o }));
  return { id: slug, email: mainEmail(slug) };
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthLabel = (month: string) => `${MONTH_NAMES[Number(month.slice(5)) - 1]!} ${month.slice(0, 4)}`;

const byDateDesc = <T extends { date: string }>(key: (x: T) => string) => (a: T, b: T) => b.date.localeCompare(a.date) || key(b).localeCompare(key(a));

/** Pembayaran masuk ke rekening/kas sesuai metodenya (bila tidak memilih rekening sendiri) */
export const accountByMethod = { cash: "a1", transfer: "a2", card: "a3", qris: "a4" } as const;
export const methodByAccount: Record<string, "cash" | "transfer" | "card" | "qris"> = { a1: "cash", a2: "transfer", a3: "card", a4: "qris" };

/* =====================================================================
   DATA TURUNAN. Semua `export let` di bawah dihitung ulang oleh rebuild() setiap kali
   ada catatan yang berubah, jadi semua halaman selalu membaca angka yang sama.
   ===================================================================== */
const sumBy = <T>(list: T[], key: (x: T) => string, val: (x: T) => number) => {
  const m = new Map<string, number>();
  for (const x of list) m.set(key(x), (m.get(key(x)) ?? 0) + val(x));
  return m;
};
const payStatus = (total: number, paid: number): PayStatus => (paid <= 0 ? "unpaid" : paid >= total ? "paid" : "partial");

export type OrderRow = { order: Order; net: number; total: number; paid: number; balance: number; pay: PayStatus; overdue: boolean; units: number; walkIn: boolean };
export type PoRow = { po: PurchaseOrder; net: number; total: number; paid: number; balance: number; pay: PayStatus; overdue: boolean };
export type Ledger = Movement & { at: string }; // `at` = ISO untuk pengurutan

export let orderRows: OrderRow[] = [];
export let bookedRows: OrderRow[] = [];
export let poRows: PoRow[] = [];
export let billedPoRows: PoRow[] = [];
export let invoices: FinDoc[] = [];
export let bills: FinDoc[] = [];
export let txns: Txn[] = [];
export let ledger: Ledger[] = [];
/** Yang ditampilkan di halaman Inventory: 60 hari terakhir */
export let recentMovements: Movement[] = [];
export let members: Member[] = [];

const MON: Record<string, string> = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };
const stampToIso = (s: string) => {
  const m = s.match(/^(\d+) (\w+) (\d+), (\d+):(\d+)$/);
  return m ? `${m[3]}-${MON[m[2]!]}-${m[1]!.padStart(2, "0")}T${m[4]!.padStart(2, "0")}:${m[5]}` : `${TODAY}T00:00`;
};

/* ---------- setoran mingguan ----------
   Uang tunai, QRIS, dan kartu yang masuk ke kas toko / dompet / rekening Mandiri disetor ke BCA
   tiap Jumat (selisih masuk - keluar minggu itu, bila positif). Tercatat sebagai pasangan transaksi
   kategori "Transfer" (keluar dari satu akun, masuk ke BCA). Kategori ini TIDAK dihitung sebagai
   uang masuk/keluar di Dashboard dan Finance, karena hanya memindahkan uang antar akun. */
export const TRANSFER = "Transfer";
const SWEEP_NOTE: Record<string, string> = { a1: "Cash deposit to BCA", a3: "Card settlement to BCA", a4: "QRIS settlement to BCA" };
function weeklySweeps(list: Txn[]): Txn[] {
  const out: Txn[] = [];
  let friday = HISTORY_START;
  while (weekday(friday) !== 5) friday = addDays(friday, 1);
  for (; friday <= TODAY; friday = addDays(friday, 7)) {
    const from = addDays(friday, -6);
    for (const id of Object.keys(SWEEP_NOTE)) {
      const week = list.filter((t) => t.accountId === id && t.date >= from && t.date <= friday);
      const net = week.reduce((s, t) => s + (t.type === "in" ? t.amount : -t.amount), 0);
      if (net <= 0) continue;
      const base = { date: friday, category: TRANSFER, note: SWEEP_NOTE[id]!, by: memberStore.find((m) => m.role === "owner")?.name ?? "Owner", amount: net };
      out.push({ ...base, id: `tx-sweep-${friday}-${id}-out`, accountId: id, type: "out" }, { ...base, id: `tx-sweep-${friday}-${id}-in`, accountId: "a2", type: "in" });
    }
  }
  return out;
}

/** Ketua divisi harus anggota aktif dari peran itu. Bila dia dinonaktifkan, dihapus, atau pindah peran, jabatan ketuanya dilepas. */
function sanitizeHeads() {
  for (const r of roles) {
    if (!r.headEmail) continue;
    const m = memberStore.find((x) => x.email.toLowerCase() === r.headEmail!.toLowerCase());
    if (!m || m.status !== "active" || m.role !== r.id || r.id === "owner" || r.id === "admin") delete r.headEmail;
  }
}

export function rebuild() {
  taxRate = company.taxRate / 100;
  sanitizeHeads();
  orders.sort(byDateDesc((o) => o.number));
  salesPayments.sort(byDateDesc((p) => p.id));
  purchaseOrders.sort(byDateDesc((o) => o.number));
  receipts.sort(byDateDesc((r) => r.id));
  supplierPayments.sort(byDateDesc((p) => p.id));

  /* angka per order dan PO */
  const paidByOrder = sumBy(salesPayments, (p) => p.orderId, (p) => p.amount);
  const paidByPo = sumBy(supplierPayments, (p) => p.poId, (p) => p.amount);

  orderRows = orders.map((order) => {
    const total = totalOf(order, taxRate);
    const paid = paidByOrder.get(order.id) ?? 0;
    const balance = Math.max(total - paid, 0);
    return { order, net: netOf(order), total, paid, balance, pay: payStatus(total, paid), overdue: isBooked(order.status) && balance > 0 && order.dueDate < TODAY, units: unitsOf(order), walkIn: order.customerId === walkInId };
  });
  bookedRows = orderRows.filter((r) => isBooked(r.order.status));

  poRows = purchaseOrders.map((po) => {
    const total = totalOf(po, taxRate);
    const paid = paidByPo.get(po.id) ?? 0;
    const balance = Math.max(total - paid, 0);
    return { po, net: netOf(po), total, paid, balance, pay: payStatus(total, paid), overdue: isOpenBill(po.status) && balance > 0 && po.dueDate < TODAY };
  });
  billedPoRows = poRows.filter((r) => isOpenBill(r.po.status));

  /* Finance: invoice hanya untuk penjualan ke pelanggan tetap; penjualan walk-in dibayar di tempat */
  invoices = bookedRows
    .filter((r) => !r.walkIn)
    .map((r) => ({ id: `inv-${r.order.id}`, kind: "invoice" as const, number: `${company.invoicePrefix}-${digits(r.order.number)}`, ref: r.order.number, party: customerOf(r.order.customerId)?.name ?? "—", date: r.order.date, dueDate: r.order.dueDate, total: r.total }));
  bills = billedPoRows.map((r) => ({ id: `bill-${r.po.id}`, kind: "bill" as const, number: `BILL-${digits(r.po.number)}`, ref: r.po.number, party: supplierOf(r.po.supplierId)?.name ?? "—", date: r.po.date, dueDate: r.po.dueDate, total: r.total }));
  const invoiceByOrder = new Map(invoices.map((d) => [d.id.slice(4), d]));
  const billByPo = new Map(bills.map((d) => [d.id.slice(5), d]));
  const orderById = new Map(orders.map((o) => [o.id, o]));

  txns = [
    ...salesPayments.map((p): Txn => {
      const order = orderById.get(p.orderId)!;
      const inv = invoiceByOrder.get(order.id);
      return {
        id: `tx-in-${p.id}`,
        date: p.date,
        accountId: p.accountId ?? accountByMethod[p.method],
        type: "in",
        amount: p.amount,
        category: inv ? "Customer payment" : p.method === "qris" ? "QRIS settlement" : "Walk-in sales",
        note: `${inv?.number ?? order.number}${p.ref ? ` · ${p.ref}` : ""}`,
        ...(inv ? { docId: inv.id } : {}),
        by: p.by,
      };
    }),
    ...supplierPayments.map((p): Txn => {
      const bill = billByPo.get(p.poId);
      return { id: `tx-out-${p.id}`, date: p.date, accountId: p.accountId ?? accountByMethod[p.method], type: "out", amount: p.amount, category: "Supplier payment", note: `${bill?.number ?? p.poId}${p.ref ? ` · ${p.ref}` : ""}`, ...(bill ? { docId: bill.id } : {}), by: p.by };
    }),
    // gaji: tiap karyawan yang dibayar menjadi satu transaksi uang keluar "Salaries" di rekening yang dipilih
    ...Object.entries(payrollPaid).flatMap(([month, byEmployee]) =>
      Object.entries(byEmployee).filter(([, p]) => p.ledger !== false).map(([empId, p]): Txn => ({
        id: `tx-payroll-${month}-${empId}`,
        date: p.date,
        accountId: p.accountId,
        type: "out",
        amount: p.amount,
        category: "Salaries",
        note: `Salary ${employees.find((e) => e.id === empId)?.name ?? empId}, ${MONTH_NAMES[Number(month.slice(5)) - 1]}`,
        by: p.by,
      })),
    ),
    ...manualTxns,
  ];
  txns = [...txns, ...weeklySweeps(txns)].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  /* Inventory: pergerakan stok diturunkan dari penerimaan dan order */
  const poById = new Map(purchaseOrders.map((p) => [p.id, p]));
  const all: Ledger[] = [];
  for (const r of receipts) {
    const po = poById.get(r.poId);
    const t = clock(r.id);
    for (const l of r.lines) all.push({ id: `mv-${r.id}-${l.productId}`, at: `${r.date}T${t}`, date: prettyStamp(r.date, t), productId: l.productId, product: productOf(l.productId)?.name ?? l.productId, type: "in", qty: l.qty, warehouseId: r.warehouseId, ref: `${po?.number ?? r.poId} · ${supplierOf(po?.supplierId ?? "")?.name ?? "supplier"}`, by: r.by });
  }
  for (const o of orders) {
    if (o.status !== "shipped" && o.status !== "completed") continue;
    const t = clock(o.id);
    const walk = o.customerId === walkInId;
    const alloc = allocations.get(o.id);
    for (const i of o.items) {
      const parts = alloc?.filter((a) => a.productId === i.productId) ?? [{ productId: i.productId, warehouseId: walk ? "store" : "main", qty: i.qty }];
      for (const a of parts) all.push({ id: `mv-${o.id}-${i.productId}-${a.warehouseId}`, at: `${o.date}T${t}`, date: prettyStamp(o.date, t), productId: i.productId, product: productOf(i.productId)?.name ?? i.productId, type: "out", qty: -a.qty, warehouseId: a.warehouseId, ref: o.number, by: o.createdBy });
    }
  }
  for (const m of manualMovements) {
    const at = m.at ?? stampToIso(m.date);
    all.push({ ...m, at });
    // transfer antar gudang selalu punya dua sisi: keluar dari gudang asal
    if (/^Transfer from (\w+)/i.test(m.ref)) all.push({ ...m, id: `${m.id}-out`, type: "out", qty: -m.qty, warehouseId: "main", ref: `Transfer to ${m.warehouseId}`, at });
  }
  all.sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id));
  ledger = all;
  recentMovements = all.filter((m) => m.at.slice(0, 10) >= addDays(TODAY, -60)).map(({ at: _at, ...m }) => m);

  /* Team: nama anggota mengikuti data karyawan (HR) bila emailnya sama */
  members = memberStore.map((m) => {
    const e = employees.find((x) => x.email.toLowerCase() === m.email.toLowerCase());
    return e && m.status !== "invited" ? { ...m, name: e.name } : m;
  });
}

/** Total payroll bersih bulan ini (sama dengan yang dihitung halaman HR) */
export const payrollNet = (month: string) => payrollTotal(month).net;
