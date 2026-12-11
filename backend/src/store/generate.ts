/* Riwayat transaksi buatan (Juni 2026 sampai hari ini) supaya halaman Reports, Finance,
   dan Dashboard punya data bulan-bulan sebelumnya. Hasilnya SELALU sama karena memakai
   angka acak deterministik. Catatan tulisan tangan (src/store/seed) tidak diubah:
   riwayat ini hanya mengisi tanggal sebelum catatan seed paling awal, ditambah penjualan
   harian toko (walk-in) sampai hari ini. */
import type { Customer, Order, OrderItem, Payment, PayMethod } from "../types/dashboard/sales";
import type { PurchaseOrder, Receipt, Supplier, SupplierPayment } from "../types/dashboard/purchasing";
import type { Product } from "../types/dashboard/inventory";
import { totalOf, isBooked } from "./calc";
import { addDays, daysBetween, isWeekend, monthBounds, monthsBetween, pad, rng, weekday } from "./util";

export const HISTORY_START = "2026-06-01";

/** Pertumbuhan kasar per bulan (1 = bulan terbaru) */
const TREND: Record<string, number> = { "2026-06": 0.8, "2026-07": 0.88, "2026-08": 0.92, "2026-09": 0.86, "2026-10": 0.97, "2026-11": 1 };
const trendOf = (month: string) => TREND[month] ?? 1;

/** Seberapa sering produk dibeli (rata-rata unit per bulan) */
const POPULARITY: Record<string, number> = { p1: 78, p2: 62, p3: 44, p4: 70, p5: 52, p6: 84, p7: 36, p8: 110, p9: 46, p10: 24, p11: 30, p12: 38, p13: 96, p14: 64, p15: 72 };
/** Bobot pelanggan B2B (selaras dengan porsi pendapatan di Reports) */
const CUSTOMER_WEIGHT: Record<string, number> = { "CV Maju Bersama": 17, "Toko Sinar Jaya": 13, "Resto Nusantara": 11, "Minimarket Berkah": 9, "Kafe Senja": 7, "Bakery Roti Hangat": 5, "Warung Bu Ani": 4 };
const DEFAULT_PEOPLE = { sellers: ["Dewi Anggraini", "Sari Wulandari", "Dewi Anggraini", "Budi Santoso"], cashier: "Lina Marlina", finance: "Dedi Kurniawan", buyer: "Dewi Anggraini", packer: "Sari Wulandari" };
export type People = typeof DEFAULT_PEOPLE;

export type GenInput = {
  /** pengali jumlah barang per order (skala usaha, lihat scale.ts) */
  volume: number;
  today: string;
  taxRate: number;
  products: Product[];
  customers: Customer[];
  suppliers: Supplier[];
  /** produk apa saja yang dibeli dari tiap supplier */
  supplierProducts: Record<string, string[]>;
  seedOrders: Order[];
  seedPos: PurchaseOrder[];
  /** siapa yang tercatat membuat transaksi (default: tim Toko Rina) */
  people?: People;
};

export type GenOutput = {
  orders: Order[];
  payments: Payment[];
  pos: PurchaseOrder[];
  receipts: Receipt[];
  supplierPayments: SupplierPayment[];
};

const numberOf = (n: string) => Number(n.replace(/\D/g, ""));
const nextBusinessDay = (d: string) => (isWeekend(d) ? addDays(d, weekday(d) === 6 ? 2 : 1) : d);

export function generateHistory(input: GenInput): GenOutput {
  const { volume, today, taxRate, products, customers, suppliers, supplierProducts, seedOrders, seedPos } = input;
  const people = input.people ?? DEFAULT_PEOPLE;
  const r = rng(20261127);
  const walkIn = customers.find((c) => c.termDays === 0)!;
  const b2b = customers.filter((c) => c.id !== walkIn.id);

  const pickProducts = (count: number) => {
    const pool = [...products];
    const out: Product[] = [];
    for (let i = 0; i < count && pool.length; i++) {
      const p = r.weighted(pool, (x) => POPULARITY[x.id] ?? 40);
      out.push(p);
      pool.splice(pool.indexOf(p), 1);
    }
    return out;
  };

  /* ---------- order B2B sebelum catatan seed pertama ---------- */
  const firstSeedOrder = seedOrders.reduce((a, o) => (o.date < a ? o.date : a), today);
  const b2bEnd = addDays(firstSeedOrder, -1);
  const b2bDrafts: Omit<Order, "id" | "number" | "dueDate">[] = [];
  for (const month of monthsBetween(HISTORY_START.slice(0, 7), b2bEnd.slice(0, 7))) {
    const { start, end } = monthBounds(month);
    const from = start < HISTORY_START ? HISTORY_START : start;
    const to = end > b2bEnd ? b2bEnd : end;
    const span = daysBetween(from, to) + 1;
    const n = Math.max(1, Math.round(11 * trendOf(month) * (span / 30)));
    for (let k = 0; k < n; k++) {
      const date = nextBusinessDay(addDays(from, Math.floor(((k + 0.5) * span) / n)));
      const items: OrderItem[] = pickProducts(r.int(2, 3)).map((p) => ({ productId: p.id, qty: r.pick([5, 5, 10, 10, 15, 20]) * volume, price: p.price }));
      const customer = r.weighted(b2b, (c) => CUSTOMER_WEIGHT[c.name] ?? 5);
      b2bDrafts.push({
        customerId: customer.id,
        date: date > b2bEnd ? b2bEnd : date,
        status: "completed",
        items,
        discount: r.next() < 0.08 ? r.pick([50000, 100000]) * volume : 0,
        note: "",
        createdBy: r.pick(people.sellers),
      });
    }
  }
  b2bDrafts.sort((a, b) => a.date.localeCompare(b.date));
  const firstNo = (seedOrders.length ? Math.min(...seedOrders.map((o) => numberOf(o.number))) : 1000) - b2bDrafts.length;
  const orders: Order[] = [];
  const payments: Payment[] = [];
  b2bDrafts.forEach((d, i) => {
    const no = firstNo + i;
    const customer = customers.find((c) => c.id === d.customerId)!;
    const o: Order = { ...d, id: `o${pad(no, 4)}`, number: `SO-${pad(no, 4)}`, dueDate: addDays(d.date, customer.termDays) };
    orders.push(o);
    const total = totalOf(o, taxRate);
    const roll = r.next();
    const mayStayOpen = o.date >= "2026-08-15"; // piutang macet hanya untuk order yang tidak terlalu lama
    if (mayStayOpen && roll < 0.08) return; // tidak pernah dibayar -> piutang lewat jatuh tempo
    const method: PayMethod = r.weighted<PayMethod>(["transfer", "cash", "qris"], (m) => (m === "transfer" ? 70 : m === "cash" ? 20 : 10));
    let payDate = addDays(o.dueDate, -r.int(0, 3));
    if (payDate > today) payDate = today;
    if (payDate < o.date) payDate = o.date;
    payments.push({
      id: `pay-${o.id}`,
      orderId: o.id,
      date: payDate,
      amount: mayStayOpen && roll < 0.15 ? Math.round((total * 0.5) / 1000) * 1000 : total,
      method,
      ref: method === "transfer" ? `TRF-${9000 + i}` : method === "qris" ? `QRIS-${9000 + i}` : "",
      by: method === "transfer" ? people.finance : people.packer,
    });
  });

  /* ---------- penjualan harian toko (walk-in), dibayar langsung ---------- */
  let seq = 0;
  for (let d = HISTORY_START; d <= today; d = addDays(d, 1)) {
    const t = trendOf(d.slice(0, 7));
    const lines = weekday(d) === 0 ? r.int(2, 3) : r.int(3, 5);
    const items: OrderItem[] = pickProducts(lines).map((p) => ({ productId: p.id, qty: Math.max(1, Math.round(r.int(2, 6) * t)) * volume, price: p.price }));
    seq++;
    const o: Order = {
      id: `r${1000 + seq}`,
      number: `POS-${1000 + seq}`,
      customerId: walkIn.id,
      date: d,
      dueDate: d,
      status: "completed",
      items,
      discount: 0,
      note: "Daily walk-in sales",
      createdBy: people.cashier,
    };
    orders.push(o);
    const method: PayMethod = r.weighted<PayMethod>(["cash", "qris", "card"], (m) => (m === "cash" ? 45 : m === "qris" ? 40 : 15));
    const ymd = d.replace(/-/g, "").slice(2);
    payments.push({
      id: `pay-${o.id}`,
      orderId: o.id,
      date: d,
      amount: totalOf(o, taxRate),
      method,
      ref: method === "qris" ? `QRIS-${ymd}` : method === "card" ? `EDC-${ymd}` : "",
      by: people.cashier,
    });
  }

  /* ---------- pembelian bulanan ke tiap supplier (restock sebesar yang terjual) ---------- */
  const sold: Record<string, Record<string, number>> = {}; // bulan -> produk -> unit
  for (const o of [...orders, ...seedOrders]) {
    if (!isBooked(o.status)) continue;
    const m = (sold[o.date.slice(0, 7)] ??= {});
    for (const i of o.items) m[i.productId] = (m[i.productId] ?? 0) + i.qty;
  }
  const firstSeedPo = seedPos.reduce((a, o) => (o.date < a ? o.date : a), today);
  const poDrafts: Omit<PurchaseOrder, "id" | "number">[] = [];
  for (const month of monthsBetween(HISTORY_START.slice(0, 7), addDays(firstSeedPo, -1).slice(0, 7))) {
    suppliers.forEach((s, i) => {
      const date = nextBusinessDay(`${month}-${pad(2 + 3 * i)}`);
      if (date >= firstSeedPo) return;
      const items = (supplierProducts[s.id] ?? []).map((pid) => {
        const p = products.find((x) => x.id === pid)!;
        return { productId: pid, qty: Math.max(10, Math.floor((sold[month]?.[pid] ?? 0) / 5) * 5), cost: p.cost };
      });
      if (!items.length) return;
      poDrafts.push({
        supplierId: s.id,
        date,
        expectedDate: addDays(date, s.leadDays),
        dueDate: addDays(date, s.termDays),
        status: "received",
        items,
        discount: 0,
        note: "Monthly restock",
        createdBy: people.buyer,
      });
    });
  }
  poDrafts.sort((a, b) => a.date.localeCompare(b.date));
  const firstPoNo = (seedPos.length ? Math.min(...seedPos.map((o) => numberOf(o.number))) : 2000) - poDrafts.length;
  const pos: PurchaseOrder[] = [];
  const receipts: Receipt[] = [];
  const supplierPayments: SupplierPayment[] = [];
  poDrafts.forEach((d, i) => {
    const no = firstPoNo + i;
    const po: PurchaseOrder = { ...d, id: `po${no}`, number: `PO-${no}` };
    pos.push(po);
    receipts.push({ id: `rc-${po.id}`, poId: po.id, date: po.expectedDate, warehouseId: "main", by: people.buyer, lines: po.items.map((x) => ({ productId: x.productId, qty: x.qty })) });
    if (po.dueDate <= today) {
      supplierPayments.push({ id: `pp-${po.id}`, poId: po.id, date: po.dueDate, amount: totalOf(po, taxRate), method: "transfer", ref: `TRF-${8000 + i}`, by: people.finance });
    }
  });

  return { orders, payments, pos, receipts, supplierPayments };
}
