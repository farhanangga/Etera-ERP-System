/* Rumus angka yang SAMA dengan yang dipakai di frontend (components/sales/helpers.ts
   dan components/purchasing/helpers.ts), supaya total di backend dan di layar selalu cocok. */
import type { Order, OrderItem } from "../types/dashboard/sales";
import type { PoItem, PurchaseOrder } from "../types/dashboard/purchasing";

export const lineSum = (items: (OrderItem | PoItem)[]) =>
  items.reduce((s, i) => s + i.qty * ("price" in i ? i.price : i.cost), 0);

/** Nilai bersih (setelah diskon, sebelum PPN) */
export const netOf = (o: Order | PurchaseOrder) => lineSum(o.items) - o.discount;
export const taxOf = (o: Order | PurchaseOrder, rate: number) => Math.round(netOf(o) * rate);
/** Total tagihan termasuk PPN */
export const totalOf = (o: Order | PurchaseOrder, rate: number) => netOf(o) + taxOf(o, rate);
export const unitsOf = (o: Order | PurchaseOrder) => o.items.reduce((s, i) => s + i.qty, 0);

/** Order yang sudah "berjalan": dihitung sebagai penjualan dan bisa ditagih */
export const isBooked = (s: Order["status"]) => s === "confirmed" || s === "shipped" || s === "completed";
/** PO yang sudah dipesan: dihitung sebagai pembelian dan menghasilkan tagihan */
export const isOpenBill = (s: PurchaseOrder["status"]) => s === "ordered" || s === "received";
