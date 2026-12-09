/* =====================================================================
   SATU SUMBER DATA (single source of truth) untuk semua halaman dashboard.

   Catatan dasar ada di src/store/seed/ (produk, pelanggan, supplier, order, PO,
   pembayaran, karyawan, anggota tim). Riwayat bulan-bulan sebelumnya dibuat
   deterministik oleh generate.ts. Semua yang lain DITURUNKAN dari sini:

     order penjualan  -> invoice (Finance), pembayaran -> kas masuk,
                         order terkirim -> stok keluar, penjualan -> Reports & Dashboard
     purchase order   -> bill (Finance), penerimaan -> stok masuk,
                         pembayaran supplier -> kas keluar
     karyawan (HR)    -> nama anggota tim, akun login

   Jadi mengubah satu catatan di sini otomatis mengubah semua halaman yang memakainya.
   ===================================================================== */
import type { Order, Payment, PayStatus } from "../types/dashboard/sales";
import type { PurchaseOrder, Receipt, SupplierPayment } from "../types/dashboard/purchasing";
import type { FinDoc, Txn } from "../types/dashboard/finance";
import type { Movement, Product } from "../types/dashboard/inventory";
import type { Member } from "../types/dashboard/team";
import seedSales from "./seed/sales";
import seedPur from "./seed/purchasing";
import seedFin from "./seed/finance";
import seedInv from "./seed/inventory";
import { members as seedMembers } from "./seed/members";
import { employees as hrEmployees, leaves as hrLeaves } from "../data/dashboard/hr";
import companyData from "../data/dashboard/settingsCompany";
import { generateHistory, HISTORY_START } from "./generate";
import { isBooked, isOpenBill, netOf, totalOf, unitsOf } from "./calc";
import { addDays, clock, monthsBetween, prettyStamp, rng, weekday } from "./util";
import { payrollTotal } from "./payroll";
import { payrollPaid } from "./payrollState";
import { TODAY } from "./clock";
import { VOLUME, applyVolume } from "./scale";

applyVolume(); // skala usaha: lihat scale.ts

export { TODAY };

/* ---------- pengaturan umum ---------- */
export const company = companyData.company; // objek yang sama dengan Settings > Company (diubah di tempat)
export let taxRate = company.taxRate / 100; // PPN, dipakai Sales dan Purchasing (dihitung ulang di rebuild)
export const methods = seedSales.methods;
export const warehouses = seedInv.warehouses;
export const products: Product[] = seedInv.products; // master produk: harga, modal, minimum, stok
export const customers = seedSales.customers;
export const suppliers = seedPur.suppliers;
export const walkInId = customers.find((c) => c.termDays === 0)!.id;
export const employees = hrEmployees;
export const leaves = hrLeaves;

export const productOf = (id: string) => products.find((p) => p.id === id);
export const customerOf = (id: string) => customers.find((c) => c.id === id);
export const supplierOf = (id: string) => suppliers.find((s) => s.id === id);
export const stockOf = (p: Product) => Object.values(p.stock).reduce((s, n) => s + n, 0);
export const digits = (s: string) => s.replace(/\D/g, "");

/** Produk yang dibeli dari tiap supplier: dari PO seed, sisanya menurut kategori */
const supplierProducts: Record<string, string[]> = {};
for (const po of seedPur.orders) for (const i of po.items) (supplierProducts[po.supplierId] ??= []).includes(i.productId) || supplierProducts[po.supplierId]!.push(i.productId);
const byCategory: Record<string, string> = { Coffee: "s1", Tea: "s2", Sweeteners: "s3", Honey: "s4", Snacks: "s6" };
for (const p of products) {
  if (!Object.values(supplierProducts).some((l) => l.includes(p.id))) (supplierProducts[byCategory[p.category] ?? "s1"] ??= []).push(p.id);
}

/* ---------- catatan transaksi (MASTER, bisa diubah lewat store/actions.ts) ---------- */
const gen = generateHistory({ volume: VOLUME, today: TODAY, taxRate, products, customers, suppliers, supplierProducts, seedOrders: seedSales.orders, seedPos: seedPur.orders });
const byDateDesc = <T extends { date: string }>(key: (x: T) => string) => (a: T, b: T) => b.date.localeCompare(a.date) || key(b).localeCompare(key(a));

export const orders: Order[] = [...gen.orders, ...seedSales.orders];
export const salesPayments: Payment[] = [...gen.payments, ...seedSales.payments];
export const purchaseOrders: PurchaseOrder[] = [...gen.pos, ...seedPur.orders];
export const receipts: Receipt[] = [...gen.receipts, ...seedPur.receipts];
export const supplierPayments: SupplierPayment[] = [...gen.supplierPayments, ...seedPur.payments];

/** Jam pencatatan (HH:mm) untuk catatan yang dibuat lewat aplikasi: id -> jam. Dipakai store/events.ts */
export const stamps = new Map<string, string>();

/** Dari gudang mana tiap order dikirim (hanya untuk order yang dikirim lewat aplikasi ini) */
export type Allocation = { productId: string; warehouseId: string; qty: number };
export const allocations = new Map<string, Allocation[]>();

/** Penggajian yang sudah dibayar: { "2026-11": { date, by, amount } } (disimpan di payrollState.ts) */
export { payrollPaid };

/** Pergerakan stok manual (penyesuaian, stok awal, transfer). Yang dari PO/order diturunkan otomatis. */
export type ManualMovement = Movement & { at?: string };
export const manualMovements: ManualMovement[] = seedInv.movements.filter((m) => !/^(PO|SO)-/.test(m.ref));

/** Aktivitas yang tidak punya catatan sendiri (peran, pengaturan, akun). Dipakai store/events.ts */
export type ExtraEvent = { at: string; who: string; text: string; module: "inventory" | "sales" | "purchasing" | "finance" | "hr" | "team" | "settings" | "account" };
export const extraEvents: ExtraEvent[] = [];

/** Anggota tim (master). Nama disamakan dengan data karyawan di rebuild() */
const memberRecords: Member[] = seedMembers.map((m) => ({ ...m }));
export const memberStore = memberRecords;

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthLabel = (month: string) => `${MONTH_NAMES[Number(month.slice(5)) - 1]!} ${month.slice(0, 4)}`;

/* ---------- biaya bulanan tanpa dokumen ----------
   Gaji bulan berjalan TIDAK diambil dari seed: dicatat saat payroll di halaman HR ditandai lunas,
   jumlahnya sama dengan total payroll di HR. Bulan-bulan sebelumnya memakai data contoh. */
const seedManual = seedFin.txns.filter((t) => !t.docId && t.type === "out" && !(t.category === "Salaries" && t.date.startsWith(TODAY.slice(0, 7))));
const firstManualMonth = seedManual.reduce((a, t) => (t.date.slice(0, 7) < a ? t.date.slice(0, 7) : a), TODAY.slice(0, 7));
const expenseRand = rng(4417);
const monthlyExpenses: Txn[] = monthsBetween(HISTORY_START.slice(0, 7), addDays(`${firstManualMonth}-01`, -1).slice(0, 7)).flatMap((m) => {
  const name = MONTH_NAMES[Number(m.slice(5)) - 1]!;
  return [
    { id: `mx-${m}-rent`, date: `${m}-03`, accountId: "a2", type: "out" as const, amount: 12000000, category: "Rent", note: `${name} store rent`, by: "Rina Pratama" },
    { id: `mx-${m}-util`, date: `${m}-07`, accountId: "a3", type: "out" as const, amount: 1350000 + expenseRand.int(0, 25) * 10000, category: "Utilities", note: "Electricity and internet", by: "Dedi Kurniawan" },
    { id: `mx-${m}-trans`, date: `${m}-14`, accountId: "a1", type: "out" as const, amount: 550000 + expenseRand.int(0, 20) * 10000, category: "Transport", note: "Delivery fuel", by: "Dedi Kurniawan" },
    { id: `mx-${m}-sal`, date: `${m}-25`, accountId: "a2", type: "out" as const, amount: payrollTotal(m).net, category: "Salaries", note: `Staff salaries, ${name}`, by: "Rina Pratama" },
    { id: `mx-${m}-pack`, date: `${m}-27`, accountId: "a1", type: "out" as const, amount: 280000 + expenseRand.int(0, 16) * 10000, category: "Packaging", note: "Packaging supplies", by: "Dedi Kurniawan" },
  ];
});
/** Transaksi kas yang dicatat tangan (biaya bulanan contoh + yang dicatat di halaman Finance) */
export const manualTxns: Txn[] = [...monthlyExpenses, ...seedManual];

export const accounts = seedFin.accounts;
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
      const base = { date: friday, category: TRANSFER, note: SWEEP_NOTE[id]!, by: "Dedi Kurniawan", amount: net };
      out.push({ ...base, id: `tx-sweep-${friday}-${id}-out`, accountId: id, type: "out" }, { ...base, id: `tx-sweep-${friday}-${id}-in`, accountId: "a2", type: "in" });
    }
  }
  return out;
}

export function rebuild() {
  taxRate = company.taxRate / 100;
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
    ...Object.entries(payrollPaid).map(([month, p]): Txn => ({ id: `tx-payroll-${month}`, date: p.date, accountId: "a2", type: "out", amount: p.amount, category: "Salaries", note: `Staff salaries, ${MONTH_NAMES[Number(month.slice(5)) - 1]}`, by: p.by })),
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
      for (const a of parts) all.push({ id: `mv-${o.id}-${i.productId}-${a.warehouseId}`, at: `${o.date}T${t}`, date: prettyStamp(o.date, t), productId: i.productId, product: productOf(i.productId)?.name ?? i.productId, type: "out", qty: -a.qty, warehouseId: a.warehouseId, ref: o.number, by: walk ? o.createdBy : "Sari Wulandari" });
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
  members = memberRecords.map((m) => {
    const e = employees.find((x) => x.email.toLowerCase() === m.email.toLowerCase());
    return e && m.status !== "invited" ? { ...m, name: e.name } : m;
  });
}

/** Total payroll bersih bulan ini (sama dengan yang dihitung halaman HR) */
export const payrollNet = (month: string) => payrollTotal(month).net;

rebuild();
