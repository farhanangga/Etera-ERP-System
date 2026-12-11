/* Aktivitas dan notifikasi, semuanya diturunkan dari catatan nyata di store/index.ts
   (order, pembayaran, PO, penerimaan barang, stok opname, cuti, undangan tim).
   Data transaksi hanya punya tanggal, jadi jam kejadian dibuat konsisten dari id-nya. */
import type { ActivityEntry, ActivityModule } from "../types/dashboard/settings";
import {
  TODAY,
  bills,
  extraEvents,
  memberStore,
  stamps,
  customerOf,
  employees,
  invoices,
  leaves,
  ledger,
  members,
  orderRows,
  orders,
  poRows,
  products,
  receipts,
  salesPayments,
  stockOf,
  supplierPayments,
  walkInId,
  productOf,
} from "./index";
import { addDays, clock, daysBetween } from "./util";
import { nowIso } from "./clock";

export type Event = ActivityEntry & { at: string };

/** Daftar aktivitas terbaru, dihitung ulang dari catatan yang ada sekarang */
export function getEvents(): Event[] {
  const WINDOW_DAYS = 14;
  const since = addDays(TODAY, -WINDOW_DAYS + 1);
  const mins = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
  const hhmm = (m: number) => `${String(Math.floor(Math.min(m, 23 * 60 + 59) / 60)).padStart(2, "0")}:${String(Math.min(m, 23 * 60 + 59) % 60).padStart(2, "0")}`;

  const raw: Omit<Event, "time" | "id">[] = [];
  const add = (date: string, time: string, who: string, text: string, module: ActivityModule, squeeze = true) => {
    if (date < since) return;
    // kejadian hari ini harus sudah terjadi sebelum "sekarang": jamnya dirapatkan ke 08:00–10:39
    if (date === TODAY && squeeze) time = hhmm(8 * 60 + (mins(time) % 160));
    const at = `${date}T${time}:00+07:00`;
    if (at > nowIso()) return; // belum terjadi
    raw.push({ at, who, text, module });
  };

  const invoiceByOrder = new Map(invoices.map((d) => [d.id.slice(4), d]));
  const billByPo = new Map(bills.map((d) => [d.id.slice(5), d]));
  const orderById = new Map(orders.map((o) => [o.id, o]));

  for (const r of orderRows) {
    const o = r.order;
    if (o.customerId === walkInId) continue; // penjualan harian toko tidak dicatat satu per satu
    const stamped = stamps.get(o.id);
    let base = mins(stamped ?? clock(o.id));
    if (o.date === TODAY && !stamped) base = 8 * 60 + (base % 80); // hari ini: mulai pagi supaya langkah berikutnya masih sebelum "sekarang"
    add(o.date, hhmm(base), o.createdBy, `created order ${o.number}`, "sales", false);
    if (o.status !== "draft" && o.status !== "cancelled") add(o.date, hhmm(stamped ? base : base + 25), o.createdBy, `confirmed order ${o.number}`, "sales", false);
    if (o.status === "shipped" || o.status === "completed") add(o.date, hhmm(stamped ? base : base + 120), o.createdBy, `packed order ${o.number}`, "sales", false);
    if (o.status === "cancelled") add(o.date, hhmm(stamped ? base : base + 40), o.createdBy, `cancelled order ${o.number}`, "sales", false);
  }
  for (const p of salesPayments) {
    const o = orderById.get(p.orderId)!;
    const inv = invoiceByOrder.get(o.id);
    if (inv) add(p.date, stamps.get(p.id) ?? clock(p.id), p.by, `recorded payment for ${inv.number}`, "finance", !stamps.has(p.id));
  }
  for (const r of poRows) {
    const po = r.po;
    add(po.date, stamps.get(po.id) ?? clock(po.id), po.createdBy, `created purchase order ${po.number}`, "purchasing", !stamps.has(po.id));
  }
  for (const rc of receipts) {
    const first = productOf(rc.lines[0]?.productId ?? "")?.name ?? "items";
    add(rc.date, stamps.get(rc.id) ?? clock(rc.id), rc.by, `recorded stock-in for ${first}${rc.lines.length > 1 ? ` and ${rc.lines.length - 1} more` : ""}`, "inventory", !stamps.has(rc.id));
  }
  for (const p of supplierPayments) {
    const bill = billByPo.get(p.poId);
    if (bill) add(p.date, stamps.get(p.id) ?? clock(p.id), p.by, `paid bill ${bill.number}`, "finance", !stamps.has(p.id));
  }
  for (const m of ledger) {
    if (m.type === "adjust") add(m.at.slice(0, 10), m.at.slice(11, 16), m.by, `counted stock for ${m.product}`, "inventory");
  }
  for (const l of leaves) {
    const e = employees.find((x) => x.id === l.employeeId);
    if (l.decidedBy && e) add(l.requestedOn, clock(l.id), l.decidedBy, `${l.status === "approved" ? "approved" : "declined"} a leave request from ${e.name}`, "hr");
  }
  for (const m of members) {
    if (m.status === "invited" && m.invitedOn) add(m.invitedOn, clock(m.id), memberStore.find((x) => x.role === "owner")?.name ?? "Owner", `invited ${m.email}`, "team");
  }

  for (const e of extraEvents) add(e.at.slice(0, 10), e.at.slice(11, 16), e.who, e.text, e.module, false);

  const events: Event[] = raw
    .sort((a, b) => b.at.localeCompare(a.at) || a.text.localeCompare(b.text))
    .map((e, i) => ({ ...e, id: `a${i + 1}`, time: e.at }));

  return events;
}

/* ---------- label waktu relatif terhadap "sekarang" ---------- */
export function relTime(at: string) {
  const diff = Math.max(0, Math.round((Date.parse(nowIso()) - Date.parse(at)) / 60000));
  if (diff < 60) return `${Math.max(diff, 1)} min ago`;
  if (diff < 24 * 60 && at.slice(0, 10) === TODAY) return `${Math.floor(diff / 60)} hour${Math.floor(diff / 60) === 1 ? "" : "s"} ago`;
  const d = daysBetween(at.slice(0, 10), TODAY);
  return d <= 1 ? "Yesterday" : `${d} days ago`;
}

/* ---------- notifikasi (lonceng) ---------- */
export function buildNotifications(): { text: string; time: string }[] {
  const out: { text: string; at: string; time?: string }[] = [];
  const invoiceByOrder = new Map(invoices.map((d) => [d.id.slice(4), d]));

  // invoice paling lama lewat jatuh tempo
  const overdue = orderRows
    .filter((r) => r.overdue && !r.walkIn)
    .sort((a, b) => a.order.dueDate.localeCompare(b.order.dueDate))[0];
  if (overdue) {
    const inv = invoiceByOrder.get(overdue.order.id)!;
    out.push({ text: `Invoice ${inv.number} is ${daysBetween(overdue.order.dueDate, TODAY)} days overdue`, at: `${TODAY}T10:35:00+07:00` });
  }

  // stok paling kritis (stok / minimum terendah)
  const low = products
    .map((p) => ({ p, qty: stockOf(p) }))
    .filter((x) => x.qty <= x.p.min)
    .sort((a, b) => a.qty / a.p.min - b.qty / b.p.min)[0];
  if (low) out.push({ text: `${low.p.name} is ${low.qty <= 0 ? "out of stock" : "below minimum stock"}`, at: `${TODAY}T09:45:00+07:00` });

  // order pelanggan terbaru
  const latest = getEvents().find((e) => e.text.startsWith("created order SO-"));
  if (latest) {
    const no = latest.text.replace("created order ", "");
    const o = orders.find((x) => x.number === no);
    out.push({ text: `New order ${no} from ${customerOf(o?.customerId ?? "")?.name ?? "a customer"}`, at: latest.at });
  }
  return out.slice(0, 3).map((n) => ({ text: n.text, time: relTime(n.at) }));
}
