/* =====================================================================
   SEMUA PERUBAHAN DATA (tulis) ada di sini. Tiap fungsi:
     1. memeriksa masukan (aturan yang sama dengan modal di frontend, diulang di server),
     2. mengubah catatan di store/index.ts, lalu
     3. memanggil rebuild() supaya semua halaman (Sales, Purchasing, Inventory, Finance,
        Reports, Dashboard, Team, HR) langsung membaca angka yang sama.
   Hasilnya { ok: true, data } atau { ok: false, status, message }.

   Pemeriksaan izin dilakukan di routes/dashboardRoutes.ts (sebelum fungsi di sini dipanggil).
   Untuk produksi: ganti isi tiap fungsi dengan query database di dalam transaksi; bentuk
   masukan dan hasilnya tidak perlu berubah.
   ===================================================================== */
import type { Customer, Order, OrderStatus, PayMethod, Payment } from "../types/dashboard/sales";
import type { PoStatus, PurchaseOrder, Receipt, Supplier, SupplierPayment } from "../types/dashboard/purchasing";
import type { Txn } from "../types/dashboard/finance";
import type { MovementType, Product } from "../types/dashboard/inventory";
import type { Employee, EmpStatus, LeaveRequest, LeaveType } from "../types/dashboard/hr";
import type { Member, MemberStatus, RoleDef } from "../types/dashboard/team";
import type { Task, TaskStatus } from "../types/dashboard/tasks";
import type { Permission, Role } from "../types/dashboard/shell";
import { catalog } from "../data/dashboard/team";
import { syncAdmin } from "../data/dashboard/defaultPermissions";
import { THEMES } from "../data/dashboard/settingsTheme";
import seedFin from "./seed/finance";
import { isBooked, isOpenBill } from "./calc";
import { nowIso, nowTime } from "./clock";
import { payrollOf } from "./payroll";
import { roleIdOf } from "./roles";
import type { PayProof } from "./payrollState";
import { assignableFor, canManageTask, canSeeTask, canUpdateProgress } from "./taskAccess";
import { addDays, prettyStamp, weekdaysBetween } from "./util";
import { passwords } from "./credentials";
import { forgetThemeOf, setThemeOf } from "./accountTheme";
import { employeeEmail, employeeId, nextSequence, tempPassword } from "./identity";
import {
  TODAY,
  accounts,
  allocations,
  categories,
  units,
  company,
  customerOf,
  customers,
  employees,
  extraEvents,
  findMemberAnywhere,
  slug,
  leaves,
  manualMovements,
  manualTxns,
  memberStore,
  MANDATORY_PERMS,
  effectivePerms,
  members,
  methodByAccount,
  methods,
  monthLabel,
  orderRows,
  orders,
  payrollPaid,
  permissions,
  poRows,
  productOf,
  products,
  purchaseOrders,
  receipts,
  rebuild,
  roles,
  salesPayments,
  stamps,
  stockOf,
  supplierOf,
  suppliers,
  supplierPayments,
  tasks,
  warehouses,
  type Allocation,
  type ExtraEvent,
} from "./index";

/* ---------- bentuk hasil ---------- */
export type Actor = { name: string; email: string; role: Role };
export type Result<T = unknown> = { ok: true; data: T } | { ok: false; status: number; message: string };
const ok = <T>(data: T): Result<T> => ({ ok: true, data });
const fail = (status: number, message: string): Result<never> => ({ ok: false, status, message });

/** Apakah peran pelaku punya izin ini (daftar izin bisa diubah di Team & Roles) */
export const can = (actor: Actor, perm: Permission) => effectivePerms(actor.email, actor.role).includes(perm);

/* ---------- alat bantu ---------- */
let seq = 0;
const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${(seq++).toString(36)}`;
const stamp = (id: string) => stamps.set(id, nowTime());
const log = (who: string, text: string, module: ExtraEvent["module"]) => extraEvents.push({ at: nowIso(), who, text, module });

const isDate = (s: unknown): s is string => {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};
const isMoney = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1e12;
const isQty = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n > 0 && n <= 1e7;
const text = (s: unknown, max: number) => (typeof s === "string" ? s.trim().slice(0, max) : "");
const rp = (n: number) => `Rp ${new Intl.NumberFormat("id-ID").format(Math.round(n))}`;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const nextNumber = (prefix: string, floor: number, list: { number: string }[]) =>
  `${prefix}-${Math.max(floor, ...list.map((o) => parseInt(o.number.replace(/\D/g, ""), 10) || 0)) + 1}`;

/** Gabungkan baris dengan produk yang sama, tolak produk/jumlah/harga yang tidak valid */
function cleanItems<K extends "price" | "cost">(raw: unknown, priceKey: K): Result<({ productId: string; qty: number } & Record<K, number>)[]> {
  if (!Array.isArray(raw) || raw.length === 0) return fail(400, "Add at least one product.");
  const out: ({ productId: string; qty: number } & Record<K, number>)[] = [];
  for (const r of raw as Record<string, unknown>[]) {
    const productId = text(r?.productId, 40);
    const p = productOf(productId);
    if (!p) return fail(400, "One of the products no longer exists.");
    if (!isQty(r.qty)) return fail(400, `Enter a whole quantity above 0 for ${p.name}.`);
    const price = r[priceKey];
    if (!isMoney(price)) return fail(400, `Enter a valid price for ${p.name}.`);
    if (out.some((x) => x.productId === productId)) return fail(400, `${p.name} is listed twice. Combine the quantities into one line.`);
    out.push({ productId, qty: r.qty, [priceKey]: price } as { productId: string; qty: number } & Record<K, number>);
  }
  return ok(out);
}

/* =====================================================================
   SALES
   ===================================================================== */
export function createOrder(actor: Actor, b: Record<string, unknown>): Result<Order> {
  const customer = customerOf(text(b.customerId, 40));
  if (!customer) return fail(400, "Choose a customer.");
  if (!isDate(b.date)) return fail(400, "Pick the order date.");
  const items = cleanItems(b.items, "price");
  if (!items.ok) return items;
  const discount = b.discount === undefined ? 0 : b.discount;
  const subtotal = items.data.reduce((s, i) => s + i.qty * i.price, 0);
  if (!isMoney(discount) || discount > subtotal) return fail(400, "The discount can’t be more than the order total.");

  // tanpa izin "kelola order", order baru selalu berstatus draft
  const confirm = b.confirm === true && can(actor, "sales:manage");
  const order: Order = {
    id: newId("o"),
    number: nextNumber("SO", 1000, orders),
    customerId: customer.id,
    date: b.date,
    dueDate: addDays(b.date, customer.termDays),
    status: confirm ? "confirmed" : "draft",
    items: items.data,
    discount,
    note: text(b.note, 300),
    createdBy: actor.name,
  };
  orders.unshift(order);
  stamp(order.id);
  rebuild();
  return ok(order);
}

/** Ambil stok untuk order yang dikirim: gudang utama dulu, sisanya dari gudang lain */
function takeStock(order: Order): Result<Allocation[]> {
  const walk = customerOf(order.customerId)?.termDays === 0;
  const preferred = walk ? "store" : "main";
  const order_ = [preferred, ...warehouses.map((w) => w.id).filter((id) => id !== preferred)];
  const plan: Allocation[] = [];
  for (const i of order.items) {
    const p = productOf(i.productId);
    if (!p) return fail(409, "A product on this order no longer exists.");
    if (stockOf(p) < i.qty) return fail(409, `Not enough stock for ${p.name}: ${stockOf(p)} in stock, ${i.qty} needed. Receive stock first.`);
    let need = i.qty;
    for (const w of order_) {
      const take = Math.min(need, p.stock[w] ?? 0);
      if (take > 0) plan.push({ productId: p.id, warehouseId: w, qty: take });
      need -= take;
      if (need === 0) break;
    }
  }
  for (const a of plan) {
    const p = productOf(a.productId)!;
    p.stock[a.warehouseId] = (p.stock[a.warehouseId] ?? 0) - a.qty;
  }
  return ok(plan);
}

function returnStock(order: Order) {
  const walk = customerOf(order.customerId)?.termDays === 0;
  const plan = allocations.get(order.id) ?? order.items.map((i) => ({ productId: i.productId, warehouseId: walk ? "store" : "main", qty: i.qty }));
  for (const a of plan) {
    const p = productOf(a.productId);
    if (p) p.stock[a.warehouseId] = (p.stock[a.warehouseId] ?? 0) + a.qty;
  }
  allocations.delete(order.id);
}

const orderFlow: Partial<Record<OrderStatus, OrderStatus>> = { draft: "confirmed", confirmed: "shipped", shipped: "completed" };

export function setOrderStatus(actor: Actor, id: string, to: unknown): Result<Order> {
  const order = orders.find((o) => o.id === id);
  if (!order) return fail(404, "Order not found.");
  const row = orderRows.find((r) => r.order.id === id)!;

  if (to === "cancelled") {
    if (order.status === "completed" || order.status === "cancelled") return fail(409, `A ${order.status} order can’t be cancelled.`);
    if (row.paid > 0) return fail(409, `${order.number} already has payments (${rp(row.paid)}). It can’t be cancelled.`);
    if (order.status === "shipped") returnStock(order);
    order.status = "cancelled";
  } else if (typeof to === "string" && orderFlow[order.status] === to) {
    if (to === "shipped") {
      const taken = takeStock(order);
      if (!taken.ok) return taken;
      allocations.set(order.id, taken.data);
    }
    order.status = to as OrderStatus;
  } else {
    return fail(409, `${order.number} can’t go from ${order.status} to ${String(to)}.`);
  }
  rebuild();
  return ok(order);
}

export type PayInput = { date?: unknown; amount?: unknown; method?: unknown; accountId?: unknown; ref?: unknown };

/** Terima pembayaran: dipakai Sales (pilih metode) dan Finance (pilih rekening) */
export function recordOrderPayment(actor: Actor, orderId: string, b: PayInput): Result<Payment> {
  const row = orderRows.find((r) => r.order.id === orderId);
  if (!row) return fail(404, "Order not found.");
  if (!isBooked(row.order.status)) return fail(409, "Only confirmed orders can be paid.");
  if (!isDate(b.date)) return fail(400, "Pick the payment date.");
  if (typeof b.amount !== "number" || !Number.isFinite(b.amount) || b.amount <= 0) return fail(400, "Enter an amount above 0.");
  if (b.amount > row.balance) return fail(400, `The amount can’t be more than the balance (${rp(row.balance)}).`);

  let method: PayMethod;
  let accountId: string | undefined;
  if (b.accountId !== undefined) {
    accountId = text(b.accountId, 20);
    if (!accounts.some((a) => a.id === accountId)) return fail(400, "Choose an account.");
    method = methodByAccount[accountId] ?? "transfer";
  } else if (methods.some((m) => m.value === b.method)) {
    method = b.method as PayMethod;
  } else return fail(400, "Choose a payment method.");

  const pay: Payment = { id: newId("pay"), orderId, date: b.date, amount: Math.round(b.amount), method, ref: text(b.ref, 60), by: actor.name, ...(accountId ? { accountId } : {}) };
  salesPayments.unshift(pay);
  stamp(pay.id);
  rebuild();
  return ok(pay);
}

/** Tambah pelanggan. Tempo minimal 1 hari: tempo 0 dipakai khusus untuk pelanggan "Walk-in". */
export function createCustomer(actor: Actor, b: Record<string, unknown>): Result<Customer> {
  const name = text(b.name, 80);
  if (!name) return fail(400, "Enter the customer’s name.");
  if (customers.some((c) => c.name.toLowerCase() === name.toLowerCase())) return fail(409, `${name} is already in your customers.`);
  const phone = text(b.phone, 30);
  if (phone && !/^\+?[\d\s()-]{6,20}$/.test(phone)) return fail(400, "Enter a valid phone number.");
  if (typeof b.termDays !== "number" || !Number.isInteger(b.termDays) || b.termDays < 1 || b.termDays > 180) return fail(400, "Payment terms must be between 1 and 180 days.");
  const n = Math.max(0, ...customers.map((c) => parseInt(c.id.replace(/\D/g, ""), 10) || 0)) + 1;
  const customer: Customer = { id: `c${n}`, name, phone, city: text(b.city, 60), termDays: b.termDays };
  customers.push(customer);
  log(actor.name, `added customer ${name}`, "sales");
  rebuild();
  return ok(customer);
}

/* =====================================================================
   PURCHASING
   ===================================================================== */
export function createPurchaseOrder(actor: Actor, b: Record<string, unknown>): Result<PurchaseOrder> {
  const supplier = supplierOf(text(b.supplierId, 40));
  if (!supplier) return fail(400, "Choose a supplier.");
  if (!isDate(b.date)) return fail(400, "Pick the order date.");
  if (!isDate(b.expectedDate) || b.expectedDate < b.date) return fail(400, "The expected date can’t be before the order date.");
  const items = cleanItems(b.items, "cost");
  if (!items.ok) return items;
  const discount = b.discount === undefined ? 0 : b.discount;
  const subtotal = items.data.reduce((s, i) => s + i.qty * i.cost, 0);
  if (!isMoney(discount) || discount > subtotal) return fail(400, "The discount can’t be more than the order total.");

  const place = b.place === true && can(actor, "purchasing:manage");
  const po: PurchaseOrder = {
    id: newId("po"),
    number: nextNumber("PO", 2000, purchaseOrders),
    supplierId: supplier.id,
    date: b.date,
    expectedDate: b.expectedDate,
    dueDate: addDays(b.date, supplier.termDays),
    status: place ? "ordered" : "draft",
    items: items.data,
    discount,
    note: text(b.note, 300),
    createdBy: actor.name,
  };
  purchaseOrders.unshift(po);
  stamp(po.id);
  rebuild();
  return ok(po);
}

/** Tambah supplier. Tempo 0 = bayar langsung. */
export function createSupplier(actor: Actor, b: Record<string, unknown>): Result<Supplier> {
  const name = text(b.name, 80);
  if (!name) return fail(400, "Enter the supplier’s name.");
  if (suppliers.some((s) => s.name.toLowerCase() === name.toLowerCase())) return fail(409, `${name} is already in your suppliers.`);
  const phone = text(b.phone, 30);
  if (phone && !/^\+?[\d\s()-]{6,20}$/.test(phone)) return fail(400, "Enter a valid phone number.");
  if (typeof b.termDays !== "number" || !Number.isInteger(b.termDays) || b.termDays < 0 || b.termDays > 180) return fail(400, "Payment terms must be between 0 and 180 days.");
  const lead = b.leadDays === undefined ? 3 : b.leadDays;
  if (typeof lead !== "number" || !Number.isInteger(lead) || lead < 0 || lead > 90) return fail(400, "Delivery time must be between 0 and 90 days.");
  const n = Math.max(0, ...suppliers.map((s) => parseInt(s.id.replace(/\D/g, ""), 10) || 0)) + 1;
  const supplier: Supplier = { id: `s${n}`, name, phone, city: text(b.city, 60), termDays: b.termDays, leadDays: lead };
  suppliers.push(supplier);
  log(actor.name, `added supplier ${name}`, "purchasing");
  rebuild();
  return ok(supplier);
}

const receivedOf = (poId: string) => {
  const m = new Map<string, number>();
  for (const r of receipts) if (r.poId === poId) for (const l of r.lines) m.set(l.productId, (m.get(l.productId) ?? 0) + l.qty);
  return m;
};

export function setPurchaseStatus(actor: Actor, id: string, to: unknown): Result<PurchaseOrder> {
  const po = purchaseOrders.find((o) => o.id === id);
  if (!po) return fail(404, "Purchase order not found.");
  const row = poRows.find((r) => r.po.id === id)!;
  if (to === "ordered") {
    if (po.status !== "draft") return fail(409, `${po.number} is already ${po.status}.`);
    po.status = "ordered";
  } else if (to === "cancelled") {
    if (po.status !== "draft" && po.status !== "ordered") return fail(409, `A ${po.status} order can’t be cancelled.`);
    if (receivedOf(id).size > 0) return fail(409, `${po.number} already has goods received. It can’t be cancelled.`);
    if (row.paid > 0) return fail(409, `${po.number} already has payments (${rp(row.paid)}). It can’t be cancelled.`);
    po.status = "cancelled";
  } else return fail(409, `${po.number} can’t go from ${po.status} to ${String(to)}.`);
  rebuild();
  return ok(po);
}

export function receiveGoods(actor: Actor, poId: string, b: Record<string, unknown>): Result<{ receipt: Receipt; complete: boolean }> {
  const po = purchaseOrders.find((o) => o.id === poId);
  if (!po) return fail(404, "Purchase order not found.");
  if (po.status !== "ordered") return fail(409, po.status === "received" ? `${po.number} is already fully received.` : `${po.number} must be placed before goods can be received.`);
  if (!isDate(b.date)) return fail(400, "Pick the receiving date.");
  const wh = warehouses.find((w) => w.id === text(b.warehouseId, 40));
  if (!wh) return fail(400, "Choose a warehouse.");

  const got = receivedOf(poId);
  const lines: { productId: string; qty: number }[] = [];
  for (const l of (Array.isArray(b.lines) ? b.lines : []) as Record<string, unknown>[]) {
    if (l?.qty === 0) continue;
    const item = po.items.find((i) => i.productId === l?.productId);
    if (!item) return fail(400, "A product isn’t on this order.");
    if (!isQty(l.qty)) return fail(400, "Enter whole quantities.");
    const left = item.qty - (got.get(item.productId) ?? 0);
    if (l.qty > left) return fail(400, `${productOf(item.productId)?.name ?? "Item"}: only ${left} left to receive.`);
    if (lines.some((x) => x.productId === item.productId)) return fail(400, "A product is listed twice.");
    lines.push({ productId: item.productId, qty: l.qty });
  }
  if (lines.length === 0) return fail(400, "Enter the quantity received for at least one product.");

  const receipt: Receipt = { id: newId("r"), poId, date: b.date, warehouseId: wh.id, by: actor.name, lines };
  receipts.unshift(receipt);
  stamp(receipt.id);
  for (const l of lines) {
    const p = productOf(l.productId)!;
    p.stock[wh.id] = (p.stock[wh.id] ?? 0) + l.qty; // stok masuk
    got.set(l.productId, (got.get(l.productId) ?? 0) + l.qty);
  }
  const complete = po.items.every((i) => (got.get(i.productId) ?? 0) >= i.qty);
  if (complete) po.status = "received";
  rebuild();
  return ok({ receipt, complete });
}

export function recordPoPayment(actor: Actor, poId: string, b: PayInput): Result<SupplierPayment> {
  const row = poRows.find((r) => r.po.id === poId);
  if (!row) return fail(404, "Purchase order not found.");
  if (!isOpenBill(row.po.status)) return fail(409, "Only placed purchase orders can be paid.");
  if (!isDate(b.date)) return fail(400, "Pick the payment date.");
  if (typeof b.amount !== "number" || !Number.isFinite(b.amount) || b.amount <= 0) return fail(400, "Enter an amount above 0.");
  if (b.amount > row.balance) return fail(400, `The amount can’t be more than the balance (${rp(row.balance)}).`);

  let method: PayMethod;
  let accountId: string | undefined;
  if (b.accountId !== undefined) {
    accountId = text(b.accountId, 20);
    if (!accounts.some((a) => a.id === accountId)) return fail(400, "Choose an account.");
    method = methodByAccount[accountId] ?? "transfer";
  } else if (methods.some((m) => m.value === b.method)) {
    method = b.method as PayMethod;
  } else return fail(400, "Choose a payment method.");

  const pay: SupplierPayment = { id: newId("pay"), poId, date: b.date, amount: Math.round(b.amount), method, ref: text(b.ref, 60), by: actor.name, ...(accountId ? { accountId } : {}) };
  supplierPayments.unshift(pay);
  stamp(pay.id);
  rebuild();
  return ok(pay);
}

/* =====================================================================
   FINANCE
   ===================================================================== */
/** Catat pembayaran invoice (uang masuk) atau bill (uang keluar) dari halaman Finance */
export function recordDocPayment(actor: Actor, b: Record<string, unknown>): Result<unknown> {
  const docId = text(b.docId, 80);
  const input: PayInput = { date: b.date, amount: b.amount, accountId: b.accountId, ref: b.ref };
  if (docId.startsWith("inv-")) return recordOrderPayment(actor, docId.slice(4), input);
  if (docId.startsWith("bill-")) return recordPoPayment(actor, docId.slice(5), input);
  return fail(404, "Invoice or bill not found.");
}

export function addTransaction(actor: Actor, b: Record<string, unknown>) {
  if (b.type !== "in" && b.type !== "out") return fail(400, "Choose money in or money out.");
  if (!accounts.some((a) => a.id === b.accountId)) return fail(400, "Choose an account.");
  if (!isDate(b.date)) return fail(400, "Pick the date.");
  if (typeof b.amount !== "number" || !Number.isFinite(b.amount) || b.amount <= 0) return fail(400, "Enter an amount above 0.");
  const category = text(b.category, 60);
  if (!seedFin.categories[b.type].includes(category)) return fail(400, "Choose a category.");
  const txn: Txn = { id: newId("t"), date: b.date, accountId: b.accountId as string, type: b.type, amount: Math.round(b.amount), category, note: text(b.note, 200), by: actor.name };
  manualTxns.unshift(txn);
  stamp(txn.id);
  log(actor.name, `recorded ${b.type === "in" ? "money in" : "money out"} of ${rp(txn.amount)} (${category})`, "finance");
  rebuild();
  return ok(txn);
}

/* =====================================================================
   INVENTORY
   ===================================================================== */
function cleanProduct(b: Record<string, unknown>, selfId?: string): Result<Omit<Product, "id" | "stock">> {
  const name = text(b.name, 80);
  const sku = text(b.sku, 30).toUpperCase();
  if (!name) return fail(400, "Enter the product name.");
  if (!sku) return fail(400, "Enter a SKU.");
  if (products.some((p) => p.id !== selfId && p.sku.toLowerCase() === sku.toLowerCase())) return fail(409, `The SKU ${sku} is already used by another product.`);
  if (!categories.includes(text(b.category, 40))) return fail(400, "Choose a category.");
  if (!units.includes(text(b.unit, 20))) return fail(400, "Choose a unit.");
  if (!isMoney(b.cost) || !isMoney(b.price)) return fail(400, "Cost and price can’t be negative.");
  if (typeof b.min !== "number" || !Number.isInteger(b.min) || b.min < 0) return fail(400, "The minimum stock must be a whole number, 0 or more.");
  return ok({ name, sku, category: text(b.category, 40), unit: text(b.unit, 20), cost: b.cost, price: b.price, min: b.min, active: b.active !== false });
}

export function createProduct(actor: Actor, b: Record<string, unknown>): Result<Product> {
  const c = cleanProduct(b);
  if (!c.ok) return c;
  const opening = b.opening === undefined ? 0 : b.opening;
  if (typeof opening !== "number" || !Number.isInteger(opening) || opening < 0) return fail(400, "The opening stock must be a whole number, 0 or more.");
  const main = warehouses[0]!.id;
  const n = Math.max(0, ...products.map((p) => parseInt(p.id.replace(/\D/g, ""), 10) || 0)) + 1;
  const product: Product = { id: `p${n}`, ...c.data, stock: { [main]: opening } };
  products.unshift(product);
  if (opening > 0) {
    const t = nowTime();
    manualMovements.unshift({ id: newId("m"), at: `${TODAY}T${t}`, date: prettyStamp(TODAY, t), productId: product.id, product: product.name, type: "in", qty: opening, warehouseId: main, ref: "Opening stock", by: actor.name });
    stamp(`mv-${product.id}`);
  }
  log(actor.name, `added product ${product.name}`, "inventory");
  rebuild();
  return ok(product);
}

export function updateProduct(actor: Actor, id: string, b: Record<string, unknown>): Result<Product> {
  const product = products.find((p) => p.id === id);
  if (!product) return fail(404, "Product not found.");
  const c = cleanProduct(b, id);
  if (!c.ok) return c;
  Object.assign(product, c.data); // stok tidak diubah dari sini (pakai penyesuaian stok)
  rebuild();
  return ok(product);
}

export function adjustStock(actor: Actor, b: Record<string, unknown>) {
  const p = productOf(text(b.productId, 40));
  if (!p) return fail(404, "Product not found.");
  const wh = warehouses.find((w) => w.id === b.warehouseId);
  if (!wh) return fail(400, "Choose a warehouse.");
  const type = b.type as MovementType;
  if (type !== "in" && type !== "out" && type !== "adjust") return fail(400, "Choose stock in, stock out, or a count.");
  const qty = b.qty;
  if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 0 || qty > 1e7 || (type !== "adjust" && qty === 0)) return fail(400, type === "adjust" ? "Enter the counted quantity (0 or more)." : "Enter a whole quantity above 0.");

  const before = p.stock[wh.id] ?? 0;
  const after = type === "in" ? before + qty : type === "out" ? before - qty : qty;
  if (after < 0) return fail(409, `Only ${before} ${p.unit} of ${p.name} in ${wh.name}. You can’t take out ${qty}.`);
  p.stock[wh.id] = after;

  const t = nowTime();
  const movement = { id: newId("m"), at: `${TODAY}T${t}`, date: prettyStamp(TODAY, t), productId: p.id, product: p.name, type, qty: after - before, warehouseId: wh.id, ref: text(b.note, 120) || (type === "adjust" ? "Stock count" : "Manual entry"), by: actor.name };
  manualMovements.unshift(movement);
  rebuild();
  return ok({ product: p, movement });
}

/* =====================================================================
   HR
   ===================================================================== */
/** Akses halaman untuk satu akun. Dashboard, Tasks, dan My Salary selalu ikut. Sama dengan izin peran = tidak disimpan. */
function cleanAccess(v: unknown, roleId: string): Result<Permission[] | undefined> {
  if (v === undefined || v === null) return ok(undefined);
  if (!Array.isArray(v)) return fail(400, "Send the access list as a list of permissions.");
  const known = new Set<string>(catalog.flatMap((g) => g.items.map((i) => i.perm as string)));
  if (v.some((p) => typeof p !== "string" || !known.has(p))) return fail(400, "One of the selected access options isn’t valid.");
  // izin tingkat pemilik tidak bisa diberikan per akun (hanya lewat peran Owner/Admin)
  const OWNER_ONLY = new Set<string>(["team:roles", "team:manage", "tasks:all"]);
  const chosen = [...new Set([...MANDATORY_PERMS, ...(v as Permission[]).filter((p) => !OWNER_ONLY.has(p))])];
  const base = new Set([...MANDATORY_PERMS, ...(permissions[roleId] ?? []).filter((p) => !OWNER_ONLY.has(p))]);
  return ok(chosen.length === base.size && chosen.every((p) => base.has(p)) ? undefined : chosen);
}

/** Foto profil: gambar kecil sebagai data URL (sudah diperkecil di browser). null = hapus foto. */
function cleanPhoto(v: unknown): Result<string | null | undefined> {
  if (v === undefined) return ok(undefined);
  if (v === null || v === "") return ok(null);
  if (typeof v !== "string" || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) return fail(400, "Choose a JPG, PNG, or WebP image for the photo.");
  if (v.length > 150_000) return fail(400, "That photo is too large. Choose a smaller image.");
  return ok(v);
}

/** Bukti pembayaran: gambar atau PDF, maksimal sekitar 2 MB */
function cleanProof(v: unknown): Result<PayProof | undefined> {
  if (v === undefined || v === null) return ok(undefined);
  const p = v as Record<string, unknown>;
  if (typeof p !== "object" || typeof p.data !== "string" || !/^data:(image\/(jpeg|png|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(p.data)) return fail(400, "The proof of payment must be an image (JPG, PNG, WebP) or a PDF.");
  if (p.data.length > 2_900_000) return fail(400, "The proof file is too large (max 2 MB).");
  return ok({ name: text(p.name, 80) || "proof", type: p.data.slice(5, p.data.indexOf(";")), data: p.data });
}

const passwordProblem = (pw: unknown) =>
  typeof pw !== "string" || pw.length < 8 || pw.length > 100 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw) ? "The password needs at least 8 characters, with a letter and a number." : undefined;

/** Masukan data karyawan (tanpa email dan departemen: email akun dibuat otomatis dari nama dan ID karyawan,
    departemen mengikuti peran/divisi akunnya) */
function cleanEmployee(actor: Actor, b: Record<string, unknown>, current?: Employee): Result<Omit<Employee, "id" | "email" | "role" | "department">> {
  const name = text(b.name, 80);
  const position = text(b.position, 80);
  if (!name) return fail(400, "Enter the employee’s name.");
  if (!position) return fail(400, "Enter a job title.");
  if (!isDate(b.joined)) return fail(400, "Pick the join date.");
  const status = (b.status ?? "active") as EmpStatus;
  if (status !== "active" && status !== "inactive") return fail(400, "Choose a status.");
  const phone = text(b.phone, 30);
  if (phone && !/^\+?[\d\s()-]{6,20}$/.test(phone)) return fail(400, "Enter a valid phone number.");

  // gaji hanya boleh diubah oleh yang punya izin payroll; selain itu nilai lama dipertahankan
  let baseSalary = current?.baseSalary ?? 0;
  let allowance = current?.allowance ?? 0;
  if (can(actor, "hr:payroll")) {
    if (!isMoney(b.baseSalary) || !isMoney(b.allowance)) return fail(400, "Salary and allowance can’t be negative.");
    baseSalary = b.baseSalary;
    allowance = b.allowance;
  }
  return ok({ name, position, status, phone, joined: b.joined, baseSalary, allowance });
}

/** Tambah karyawan SEKALIGUS membuat akun login-nya.
    ID karyawan = DDMMYY tanggal bergabung + nomor urut; email = <nama depan><ID>@<perusahaan>.etera.
    PASSWORD DITENTUKAN oleh Owner/Admin yang menambahkan (minimal 8 karakter, ada huruf dan angka).
    Setelah itu pemilik akun bisa menggantinya sendiri di Profile; email tidak bisa diubah. */
export function createEmployee(actor: Actor, b: Record<string, unknown>): Result<{ employee: Employee; account: { email: string; password: string; role: Role } }> {
  if (!can(actor, "team:manage")) return fail(403, "You need the “manage team” permission to create an account for a new employee.");
  const roleId = text(b.role, 30);
  const def = roles.find((r) => r.id === roleId);
  if (!def) return fail(400, "Choose the role for this employee’s account.");
  if (roleId === "owner" && actor.role !== "owner") return fail(403, "Only an Owner can give someone the Owner role.");
  const problem = passwordProblem(b.password);
  if (problem) return fail(400, problem);
  const c = cleanEmployee(actor, b);
  if (!c.ok) return c;
  const access = roleId === "owner" || roleId === "admin" ? ok(undefined) : cleanAccess(b.access, roleId);
  if (!access.ok) return access;
  const photo = cleanPhoto(b.photo);
  if (!photo.ok) return photo;

  const id = employeeId(c.data.joined, nextSequence(employees.map((e) => e.id)));
  const email = employeeEmail(c.data.name, id, slug);
  if (findMemberAnywhere(email) || employees.some((e) => e.email === email)) return fail(409, "An account with this email already exists.");

  const emp: Employee = { id, email, department: def.label, ...c.data };
  employees.unshift(emp);
  const n = Math.max(0, ...memberStore.map((m) => parseInt(m.id.replace(/\D/g, ""), 10) || 0)) + 1;
  const member: Member = { id: `m${n}`, name: emp.name, email, role: roleId, status: emp.status === "active" ? "active" : "suspended", ...(access.data ? { access: access.data } : {}), ...(photo.data ? { photo: photo.data } : {}) };
  memberStore.push(member);
  const password = b.password as string;
  passwords[email] = password;
  log(actor.name, `added employee ${emp.name} with a ${def.label} account`, "hr");
  rebuild();
  return ok({ employee: emp, account: { email, password, role: roleId } });
}

export function updateEmployee(actor: Actor, id: string, b: Record<string, unknown>): Result<Employee> {
  const emp = employees.find((e) => e.id === id);
  if (!emp) return fail(404, "Employee not found.");
  const c = cleanEmployee(actor, b, emp);
  if (!c.ok) return c;
  const member = memberStore.find((m) => m.email.toLowerCase() === emp.email.toLowerCase());
  const photo = cleanPhoto(b.photo);
  if (!photo.ok) return photo;
  // role dan akses halaman hanya boleh diubah yang punya izin "manage team", dan tidak untuk akun sendiri
  const changesAccount = !!member && can(actor, "team:manage") && (b.role !== undefined || b.access !== undefined);
  if (changesAccount && isSelf(actor, member!)) return fail(403, "You can’t change your own role or access. Ask another Owner or Admin.");
  const newRole = changesAccount && b.role !== undefined ? text(b.role, 30) : member?.role;
  const access = changesAccount && b.access !== undefined && newRole !== "owner" && newRole !== "admin" ? cleanAccess(b.access, newRole ?? "staff") : ok(undefined);
  if (!access.ok) return access;
  if (changesAccount && member && newRole && newRole !== member.role) {
    const r = changeMember(actor, member.id, { role: newRole });
    if (!r.ok) return r;
  }
  if (changesAccount && member && b.access !== undefined) {
    if (access.data) member.access = access.data;
    else delete member.access; // ikut izin peran
    log(actor.name, `changed the page access of ${member.name || member.email}`, "team");
  }
  if (member && photo.data !== undefined) {
    if (photo.data === null) delete member.photo;
    else member.photo = photo.data;
  }
  // karyawan nonaktif = akunnya ikut dinonaktifkan (tidak bisa login); aktif lagi = akun aktif lagi
  if (member && c.data.status !== emp.status) {
    if (isSelf(actor, member)) return fail(403, "You can’t deactivate your own account.");
    if (c.data.status === "inactive") {
      const why = blockedFor(actor, member);
      if (why) return fail(403, why);
    }
    member.status = c.data.status === "active" ? "active" : "suspended";
    log(actor.name, `${member.status === "active" ? "reactivated" : "deactivated"} the account of ${member.name || member.email}`, "team");
  }
  Object.assign(emp, c.data); // email, ID, dan departemen tidak berubah dari sini
  rebuild();
  return ok(emp);
}

/** Atur ulang password akun karyawan (mis. lupa password). Owner/Admin menentukan password barunya;
    bila tidak diisi, dibuatkan password sementara. Ditampilkan sekali. */
export function resetEmployeePassword(actor: Actor, id: string, b: Record<string, unknown> = {}): Result<{ email: string; password: string }> {
  if (!can(actor, "team:manage")) return fail(403, "You need the “manage team” permission to reset a password.");
  const emp = employees.find((e) => e.id === id);
  const member = emp && memberStore.find((m) => m.email.toLowerCase() === emp.email.toLowerCase());
  if (!emp || !member) return fail(404, "This employee has no account.");
  const why = blockedFor(actor, member);
  if (why) return fail(403, why.startsWith("This is your own") ? "Use Profile → Password to change your own password." : why);
  let password: string;
  if (b.password === undefined || b.password === "") password = tempPassword();
  else {
    const problem = passwordProblem(b.password);
    if (problem) return fail(400, problem);
    password = b.password as string;
  }
  passwords[member.email.toLowerCase()] = password;
  log(actor.name, `reset the password of ${emp.name}`, "team");
  return ok({ email: member.email, password });
}

export function requestLeave(actor: Actor, b: Record<string, unknown>): Result<LeaveRequest> {
  const emp = employees.find((e) => e.id === b.employeeId);
  if (!emp) return fail(400, "Choose an employee.");
  if (emp.status !== "active") return fail(409, `${emp.name} is inactive.`);
  const type = b.type as LeaveType;
  if (!["annual", "sick", "unpaid", "other"].includes(type)) return fail(400, "Choose a leave type.");
  if (!isDate(b.from) || !isDate(b.to)) return fail(400, "Pick the first and last day of leave.");
  if (b.to < b.from) return fail(400, "The last day can’t be before the first day.");
  const days = weekdaysBetween(b.from, b.to);
  if (days === 0) return fail(400, "These dates fall on a weekend. Pick working days.");

  const overlap = leaves.find((l) => l.employeeId === emp.id && l.status !== "rejected" && l.from <= (b.to as string) && l.to >= (b.from as string));
  if (overlap) return fail(409, `${emp.name} already has a ${overlap.status} leave request that overlaps these dates.`);
  if (type === "annual") {
    const year = TODAY.slice(0, 4);
    const used = leaves.filter((l) => l.employeeId === emp.id && l.type === "annual" && l.status === "approved" && l.from.startsWith(year)).reduce((s, l) => s + weekdaysBetween(l.from, l.to), 0);
    const left = Math.max(12 - used, 0);
    if (days > left) return fail(409, `Only ${left} annual leave day${left === 1 ? "" : "s"} left this year.`);
  }
  const leave: LeaveRequest = { id: newId("l"), employeeId: emp.id, type, from: b.from, to: b.to, reason: text(b.reason, 200), status: "pending", requestedOn: TODAY };
  leaves.unshift(leave);
  stamp(leave.id);
  rebuild();
  return ok(leave);
}

export function decideLeave(actor: Actor, id: string, status: unknown): Result<LeaveRequest> {
  const leave = leaves.find((l) => l.id === id);
  if (!leave) return fail(404, "Leave request not found.");
  if (status !== "approved" && status !== "rejected") return fail(400, "Choose approve or reject.");
  if (leave.status !== "pending") return fail(409, `This request was already ${leave.status}.`);
  leave.status = status;
  leave.decidedBy = actor.name;
  rebuild();
  return ok(leave);
}

/** Bayar gaji bulan ini untuk satu, beberapa, atau semua karyawan ("all").
    Tiap gaji yang dibayar otomatis menjadi uang keluar "Salaries" di Finance (rekening yang dipilih), dan
    karyawan itu langsung melihat status "Paid" di halaman My Salary. */
export function payEmployees(actor: Actor, b: Record<string, unknown>): Result<{ month: string; count: number; amount: number }> {
  const month = TODAY.slice(0, 7);
  const accountId = text(b.accountId, 20);
  if (!accounts.some((a) => a.id === accountId)) return fail(400, "Choose the account the salary is paid from.");

  const proof = cleanProof(b.proof);
  if (!proof.ok) return proof;
  const reference = text(b.reference, 60);
  const note = text(b.note, 200);
  const ids: string[] = b.employeeIds === "all" ? employees.filter((e) => e.status === "active").map((e) => e.id) : Array.isArray(b.employeeIds) ? [...new Set((b.employeeIds as unknown[]).filter((x): x is string => typeof x === "string"))] : [];
  if (ids.length === 0) return fail(400, "Choose who to pay.");

  const done = payrollPaid[month] ?? {};
  const todo: { emp: Employee; net: number }[] = [];
  for (const id of ids) {
    const emp = employees.find((e) => e.id === id);
    if (!emp) return fail(404, "Employee not found.");
    if (emp.status !== "active") return fail(409, `${emp.name} is inactive.`);
    if (done[id]) {
      if (ids.length === 1) return fail(409, `${emp.name}’s ${monthLabel(month)} salary is already paid.`);
      continue;
    }
    const { net } = payrollOf(emp, month);
    if (net <= 0) {
      if (ids.length === 1) return fail(409, `${emp.name} has no salary to pay. Set it in the employee’s details first.`);
      continue;
    }
    todo.push({ emp, net });
  }
  if (todo.length === 0) return fail(409, "Everyone selected is already paid, or has no salary to pay.");

  const bucket = (payrollPaid[month] ??= {});
  for (const { emp, net } of todo) bucket[emp.id] = { date: TODAY, by: actor.name, amount: net, accountId, reference, note, ...(proof.data ? { proof: proof.data } : {}) };
  const amount = todo.reduce((s, x) => s + x.net, 0);
  log(actor.name, todo.length === 1 ? `paid ${todo[0]!.emp.name}’s ${monthLabel(month)} salary (${rp(amount)})` : `paid ${todo.length} salaries for ${monthLabel(month)} (${rp(amount)})`, "hr");
  rebuild();
  return ok({ month, count: todo.length, amount });
}

/* =====================================================================
   TEAM & ROLES
   Peran = divisi. Bawaan: Owner, Admin, HR, Manager, Finance, Staff. Owner/Admin membuat peran baru,
   menunjuk ketua divisinya, dan menonaktifkan akun. Admin punya akses yang sama dengan Owner.
   ===================================================================== */
const isSelf = (actor: Actor, m: Member) => m.email.toLowerCase() === actor.email.toLowerCase();
const roleLabelOf = (id: string) => roles.find((r) => r.id === id)?.label ?? id;

/** Aturan siapa boleh mengubah siapa (sama dengan TeamView) */
function blockedFor(actor: Actor, m: Member): string | undefined {
  if (isSelf(actor, m)) return "This is your own account. Ask another Owner or Admin to change it.";
  if (m.role === "owner" && actor.role !== "owner") return "Only an Owner can change another Owner.";
  const activeOwners = memberStore.filter((x) => x.role === "owner" && x.status === "active");
  if (m.role === "owner" && m.status === "active" && activeOwners.length <= 1) return "This is the only active Owner. Make someone else an Owner first.";
  return undefined;
}

export function changeMember(actor: Actor, id: string, b: Record<string, unknown>): Result<Member> {
  const m = memberStore.find((x) => x.id === id);
  if (!m) return fail(404, "Member not found.");
  const why = blockedFor(actor, m);
  if (why) return fail(403, why);

  if (b.role !== undefined) {
    const roleId = text(b.role, 30);
    if (!roles.some((r) => r.id === roleId)) return fail(400, "Choose a role.");
    if (roleId === "owner" && actor.role !== "owner") return fail(403, "Only an Owner can make someone an Owner.");
    if (roleId !== m.role) {
      m.role = roleId; // jabatan ketua divisi lama dilepas otomatis oleh rebuild()
      const emp = employees.find((e) => e.email.toLowerCase() === m.email.toLowerCase());
      if (emp) emp.department = roleLabelOf(roleId);
      log(actor.name, `changed the role of ${m.name || m.email} to ${roleLabelOf(roleId)}`, "team");
    }
  }
  if (b.status !== undefined) {
    const status = b.status as MemberStatus;
    if (status !== "active" && status !== "suspended") return fail(400, "Choose active or deactivated.");
    if (m.status === "invited") return fail(409, "An invited member can’t be deactivated. Cancel the invite instead.");
    m.status = status;
    const emp = employees.find((e) => e.email.toLowerCase() === m.email.toLowerCase());
    if (emp) emp.status = status === "active" ? "active" : "inactive"; // akun dan data karyawan selalu sejalan
    log(actor.name, `${status === "suspended" ? "deactivated" : "reactivated"} the account of ${m.name || m.email}`, "team");
  }
  rebuild();
  return ok(m);
}

/** Hapus akun dari tim. Karyawannya tetap ada di HR tetapi menjadi nonaktif dan tidak bisa login. */
export function removeMember(actor: Actor, id: string): Result<{ id: string }> {
  const i = memberStore.findIndex((x) => x.id === id);
  if (i < 0) return fail(404, "Member not found.");
  const m = memberStore[i]!;
  const why = blockedFor(actor, m);
  if (why) return fail(403, why);
  memberStore.splice(i, 1);
  delete passwords[m.email.toLowerCase()];
  forgetThemeOf(m.email);
  const emp = employees.find((e) => e.email.toLowerCase() === m.email.toLowerCase());
  if (emp) emp.status = "inactive";
  log(actor.name, `removed the account of ${m.name || m.email}`, "team");
  rebuild();
  return ok({ id });
}

export function savePermissions(actor: Actor, b: Record<string, unknown>) {
  const input = b.permissions as Record<string, unknown> | undefined;
  if (!input || typeof input !== "object") return fail(400, "Send the permissions for every role.");
  const known = new Set<string>([...catalog.flatMap((g) => g.items.map((i) => i.perm as string)), ...roles.flatMap((r) => (permissions[r.id] ?? []) as string[])]);
  const next: Record<Role, Permission[]> = {};
  for (const r of roles) {
    if (r.id === "owner" || r.id === "admin") continue; // Owner dan Admin selalu punya akses penuh
    const list = input[r.id];
    if (!Array.isArray(list) || list.some((p) => typeof p !== "string" || !known.has(p))) return fail(400, `The permissions for ${r.label} are not valid.`);
    next[r.id] = [...new Set(list as Permission[])];
  }
  for (const [id, list] of Object.entries(next)) permissions[id] = list;
  syncAdmin(permissions); // Admin = Owner
  log(actor.name, "updated role permissions", "team");
  rebuild();
  return ok({ permissions });
}

/** Buat peran (divisi) baru. Izin awalnya salinan peran lain (mis. Staff) dan bisa diubah di tabel izin.
    Ketua divisi boleh langsung dipilih: dia dipindahkan ke peran baru ini. */
export function createRole(actor: Actor, b: Record<string, unknown>): Result<RoleDef> {
  const label = text(b.label, 30).replace(/\s+/g, " ");
  if (label.length < 2) return fail(400, "Enter a name for the role.");
  const id = roleIdOf(label);
  if (id.length < 2) return fail(400, "The role name needs at least 2 letters or numbers.");
  if (roles.some((r) => r.id === id || r.label.toLowerCase() === label.toLowerCase())) return fail(409, `A role named “${label}” already exists.`);
  const copyFrom = text(b.copyFrom, 30) || "staff";
  if (copyFrom === "owner" || copyFrom === "admin" || !roles.some((r) => r.id === copyFrom)) return fail(400, "Choose which role’s permissions the new role starts from.");

  let head: Member | undefined;
  const headEmail = text(b.headEmail, 120);
  if (headEmail) {
    head = memberStore.find((m) => m.email.toLowerCase() === headEmail.toLowerCase());
    if (!head || head.status !== "active") return fail(400, "Choose an active employee as the division head.");
    if (head.role === "owner" || head.role === "admin") return fail(409, "Owner and Admin accounts already have full access, so they can’t lead a division.");
  }

  const def: RoleDef = { id, label, description: text(b.description, 160) || `${label} division.`, builtin: false };
  roles.push(def);
  permissions[id] = [...(permissions[copyFrom] ?? [])];
  if (head) {
    head.role = id;
    def.headEmail = head.email;
    const emp = employees.find((e) => e.email.toLowerCase() === head!.email.toLowerCase());
    if (emp) emp.department = label;
  }
  log(actor.name, `created the role ${label}${head ? ` with ${head.name || head.email} as head` : ""}`, "team");
  rebuild();
  return ok(def);
}

/** Ubah nama/deskripsi peran dan tunjuk (atau lepas) ketua divisinya. Ketua harus anggota aktif peran itu. */
export function updateRole(actor: Actor, id: string, b: Record<string, unknown>): Result<RoleDef> {
  const def = roles.find((r) => r.id === id);
  if (!def) return fail(404, "Role not found.");

  if (b.label !== undefined && text(b.label, 30).replace(/\s+/g, " ") !== def.label) {
    if (def.builtin) return fail(409, `The built-in ${def.label} role can’t be renamed.`);
    const label = text(b.label, 30).replace(/\s+/g, " ");
    if (label.length < 2) return fail(400, "Enter a name for the role.");
    if (roles.some((r) => r.id !== id && r.label.toLowerCase() === label.toLowerCase())) return fail(409, `A role named “${label}” already exists.`);
    for (const m of memberStore.filter((x) => x.role === id)) {
      const emp = employees.find((e) => e.email.toLowerCase() === m.email.toLowerCase());
      if (emp && emp.department === def.label) emp.department = label;
    }
    def.label = label;
  }
  if (b.description !== undefined) def.description = text(b.description, 160) || def.description;

  if (b.headEmail !== undefined) {
    const headEmail = typeof b.headEmail === "string" ? b.headEmail.trim() : "";
    if (!headEmail) delete def.headEmail;
    else {
      if (id === "owner" || id === "admin") return fail(409, "Owner and Admin have full access and don’t have a division head.");
      const m = memberStore.find((x) => x.email.toLowerCase() === headEmail.toLowerCase());
      if (!m || m.status !== "active") return fail(400, "Choose an active member as the division head.");
      if (m.role !== id) return fail(409, `${m.name || m.email} isn’t in the ${def.label} role. Change their role first.`);
      def.headEmail = m.email;
    }
  }
  log(actor.name, `updated the role ${def.label}${def.headEmail ? ` (head: ${memberStore.find((m) => m.email === def.headEmail)?.name ?? def.headEmail})` : ""}`, "team");
  rebuild();
  return ok(def);
}

/** Hapus peran yang dibuat sendiri, asal tidak ada anggotanya. Peran bawaan tidak bisa dihapus. */
export function deleteRole(actor: Actor, id: string): Result<{ id: string }> {
  const def = roles.find((r) => r.id === id);
  if (!def) return fail(404, "Role not found.");
  if (def.builtin) return fail(409, `The built-in ${def.label} role can’t be deleted.`);
  const inRole = memberStore.filter((m) => m.role === id).length;
  if (inRole > 0) return fail(409, `${inRole} member${inRole === 1 ? " is" : "s are"} still in ${def.label}. Move them to another role first.`);
  roles.splice(roles.indexOf(def), 1);
  delete permissions[id];
  log(actor.name, `deleted the role ${def.label}`, "team");
  rebuild();
  return ok({ id });
}

/* =====================================================================
   TASKS (aturan akses: store/taskAccess.ts)
   Owner/Admin memberi task ke siapa saja; ketua divisi memberi task ke staf divisinya. Penerima
   memperbarui progresnya sendiri; atasan melihat progres itu di halaman Tasks.
   ===================================================================== */
const PRIORITIES = ["low", "normal", "high"] as const;

/** Samakan status dan progres: 100% = selesai, ada progres = sedang dikerjakan */
function settle(status: TaskStatus, progress: number): { status: TaskStatus; progress: number } {
  if (status === "done" || progress >= 100) return { status: "done", progress: 100 };
  if (progress > 0) return { status: "in_progress", progress };
  return { status: status === "in_progress" ? "in_progress" : "todo", progress: 0 };
}

export function createTask(actor: Actor, b: Record<string, unknown>): Result<Task> {
  const assignee = assignableFor(actor).find((m) => m.email.toLowerCase() === text(b.assigneeEmail, 120).toLowerCase());
  if (!assignee) return fail(403, assignableFor(actor).length === 0 ? "Only the Owner, Admin, or a division head can give tasks." : "You can only give tasks to people in your division.");
  const title = text(b.title, 120);
  if (title.length < 2) return fail(400, "Enter a task title.");
  if (!isDate(b.due)) return fail(400, "Pick the due date.");
  if (b.due < TODAY) return fail(400, "The due date can’t be in the past.");
  const priority = (b.priority ?? "normal") as Task["priority"];
  if (!PRIORITIES.includes(priority)) return fail(400, "Choose a priority.");
  const task: Task = {
    id: newId("tk"),
    title,
    description: text(b.description, 1000),
    assigneeEmail: assignee.email,
    assignedByEmail: actor.email,
    assignedByName: actor.name,
    priority,
    due: b.due,
    status: "todo",
    progress: 0,
    createdOn: TODAY,
    updatedOn: TODAY,
    updates: [],
  };
  tasks.unshift(task);
  log(actor.name, `gave the task “${title}” to ${assignee.name || assignee.email}`, "team");
  rebuild();
  return ok(task);
}

export function updateTask(actor: Actor, id: string, b: Record<string, unknown>): Result<Task> {
  const t = tasks.find((x) => x.id === id);
  if (!t || !canSeeTask(actor, t)) return fail(404, "Task not found.");
  const manage = canManageTask(actor, t);
  const touchesContent = ["title", "description", "priority", "due", "assigneeEmail"].some((k) => b[k] !== undefined);
  if (touchesContent && !manage) return fail(403, "Only the person who gave this task, their division head, or an Owner/Admin can edit its details.");

  const next = { ...t };
  if (manage) {
    if (b.title !== undefined) {
      const title = text(b.title, 120);
      if (title.length < 2) return fail(400, "Enter a task title.");
      next.title = title;
    }
    if (b.description !== undefined) next.description = text(b.description, 1000);
    if (b.priority !== undefined) {
      if (!PRIORITIES.includes(b.priority as Task["priority"])) return fail(400, "Choose a priority.");
      next.priority = b.priority as Task["priority"];
    }
    if (b.due !== undefined) {
      if (!isDate(b.due)) return fail(400, "Pick the due date.");
      next.due = b.due;
    }
    if (b.assigneeEmail !== undefined && text(b.assigneeEmail, 120).toLowerCase() !== t.assigneeEmail.toLowerCase()) {
      const to = assignableFor(actor).find((m) => m.email.toLowerCase() === text(b.assigneeEmail, 120).toLowerCase());
      if (!to) return fail(403, "You can only give tasks to people in your division.");
      next.assigneeEmail = to.email;
    }
  }

  const touchesProgress = b.progress !== undefined || b.status !== undefined;
  const note = text(b.note, 300);
  if (touchesProgress || note) {
    if (!canUpdateProgress(actor, t)) return fail(403, "You can’t update this task.");
    let progress = t.progress;
    if (b.progress !== undefined) {
      if (typeof b.progress !== "number" || !Number.isFinite(b.progress) || b.progress < 0 || b.progress > 100) return fail(400, "Progress must be between 0 and 100.");
      progress = Math.round(b.progress);
    }
    let status: TaskStatus = t.status;
    if (b.status !== undefined) {
      if (b.status !== "todo" && b.status !== "in_progress" && b.status !== "done") return fail(400, "Choose a status.");
      status = b.status;
      if (b.progress === undefined) progress = status === "done" ? 100 : status === "todo" ? 0 : Math.min(Math.max(progress, 0), 99);
    }
    const s = settle(status, progress);
    next.status = s.status;
    next.progress = s.progress;
    if (s.status !== t.status || s.progress !== t.progress || note) {
      next.updates = [{ at: nowIso(), by: actor.name, text: note || (s.status === "done" ? "Marked as done." : `Progress ${s.progress}%.`), progress: s.progress, status: s.status }, ...t.updates].slice(0, 30);
    }
    if (s.status === "done" && t.status !== "done") next.completedOn = TODAY;
    if (s.status !== "done") delete next.completedOn;
  }
  next.updatedOn = TODAY;
  Object.assign(t, next);
  if (next.status === "done" && touchesProgress) log(actor.name, `completed the task “${t.title}”`, "team");
  rebuild();
  return ok(t);
}

export function deleteTask(actor: Actor, id: string): Result<{ id: string }> {
  const t = tasks.find((x) => x.id === id);
  if (!t || !canSeeTask(actor, t)) return fail(404, "Task not found.");
  if (!canManageTask(actor, t)) return fail(403, "Only the person who gave this task, their division head, or an Owner/Admin can delete it.");
  tasks.splice(tasks.indexOf(t), 1);
  log(actor.name, `deleted the task “${t.title}”`, "team");
  rebuild();
  return ok({ id });
}

/* =====================================================================
   SETTINGS
   ===================================================================== */
export function saveCompany(actor: Actor, b: Record<string, unknown>) {
  const name = text(b.name, 100);
  const email = text(b.email, 120);
  const taxRate = b.taxRate;
  const prefix = text(b.invoicePrefix, 10).toUpperCase();
  if (!name) return fail(400, "Enter the business name.");
  if (email && !EMAIL_RE.test(email)) return fail(400, "Enter a valid business email.");
  if (typeof taxRate !== "number" || !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) return fail(400, "Tax rate must be between 0 and 100.");
  if (!/^[A-Z0-9-]{1,10}$/.test(prefix)) return fail(400, "Enter an invoice prefix, e.g. INV.");
  const tz = text(b.timezone, 40);
  if (!["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"].includes(tz)) return fail(400, "Choose a time zone.");
  Object.assign(company, { name, address: text(b.address, 200), phone: text(b.phone, 30), email, taxId: text(b.taxId, 40), timezone: tz, taxRate, invoicePrefix: prefix });
  log(actor.name, "updated company details", "settings");
  rebuild();
  return ok({ company });
}

/* =====================================================================
   AKUN SENDIRI (Profile, Notifications)
   ===================================================================== */
export type UserPrefs = {
  phone: string;
  title: string;
  language: string;
  timezone: string;
  notify: Record<string, boolean>;
  notifications: Record<string, { inApp: boolean; email: boolean }>;
};
const userPrefs = new Map<string, Partial<UserPrefs>>();
const keyOf = (email: string) => email.toLowerCase();

export function getMe(actor: Actor) {
  const e = employees.find((x) => x.email.toLowerCase() === keyOf(actor.email));
  const saved = userPrefs.get(keyOf(actor.email)) ?? {};
  const mem = memberStore.find((m) => m.email.toLowerCase() === keyOf(actor.email));
  return {
    name: members.find((m) => m.email.toLowerCase() === keyOf(actor.email))?.name ?? actor.name,
    email: actor.email,
    photo: mem?.photo ?? null,
    roleLabel: roles.find((r) => r.id === actor.role)?.label ?? actor.role,
    department: e?.department ?? "",
    employeeId: e?.id ?? "",
    joined: e?.joined ?? "",
    phone: saved.phone ?? e?.phone ?? "",
    title: saved.title ?? e?.position ?? "",
    language: saved.language,
    timezone: saved.timezone,
    notify: saved.notify,
    notifications: saved.notifications,
  };
}

export function saveProfile(actor: Actor, b: Record<string, unknown>) {
  const name = text(b.name, 80);
  const phone = text(b.phone, 30);
  if (!name) return fail(400, "Enter your name.");
  if (phone && !/^\+?[\d\s()-]{8,18}$/.test(phone)) return fail(400, "Enter a valid phone number, for example 0812-3456-7890.");
  const k = keyOf(actor.email);
  // nama yang sama dipakai di HR dan Team, jadi diubah di keduanya
  const emp = employees.find((x) => x.email.toLowerCase() === k);
  if (emp) emp.name = name;
  const m = memberStore.find((x) => x.email.toLowerCase() === k);
  if (m) m.name = name;
  const photo = cleanPhoto(b.photo);
  if (!photo.ok) return photo;
  if (m && photo.data !== undefined) {
    if (photo.data === null) delete m.photo;
    else m.photo = photo.data;
  }
  userPrefs.set(k, { ...userPrefs.get(k), phone, title: text(b.title, 80) });
  log(name, "updated their profile", "account");
  rebuild();
  return ok(getMe({ ...actor, name }));
}

export function savePreferences(actor: Actor, b: Record<string, unknown>) {
  const language = text(b.language, 5);
  const timezone = text(b.timezone, 40);
  if (!["en", "id"].includes(language)) return fail(400, "Choose a language.");
  if (!["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"].includes(timezone)) return fail(400, "Choose a time zone.");
  const notify: Record<string, boolean> = {};
  for (const [k, v] of Object.entries((b.notify ?? {}) as Record<string, unknown>)) if (typeof v === "boolean") notify[k] = v;
  userPrefs.set(keyOf(actor.email), { ...userPrefs.get(keyOf(actor.email)), language, timezone, notify });
  return ok(getMe(actor));
}

export function saveTheme(actor: Actor, b: Record<string, unknown>) {
  const chosen = [...THEMES.light, ...THEMES.dark].find((t) => t.id === b.id);
  if (!chosen) return fail(400, "Choose a valid theme.");
  setThemeOf(actor.email, chosen.id); // hanya akun ini; akun lain tidak berubah
  return ok({ selected: chosen.id });
}

export function saveNotificationPrefs(actor: Actor, b: Record<string, unknown>) {
  const prefs: Record<string, { inApp: boolean; email: boolean }> = {};
  for (const [k, v] of Object.entries((b.prefs ?? {}) as Record<string, { inApp?: unknown; email?: unknown }>)) {
    if (typeof v?.inApp === "boolean" && typeof v?.email === "boolean") prefs[k] = { inApp: v.inApp, email: v.email };
  }
  userPrefs.set(keyOf(actor.email), { ...userPrefs.get(keyOf(actor.email)), notifications: prefs });
  return ok(getMe(actor));
}

export function changePassword(actor: Actor, b: Record<string, unknown>) {
  const current = typeof b.current === "string" ? b.current : "";
  const next = typeof b.next === "string" ? b.next : "";
  const k = keyOf(actor.email);
  if (passwords[k] === undefined) return fail(403, "This account has no password to change.");
  if (current !== passwords[k]) return fail(400, "Your current password is not correct.");
  if (next.length < 8 || next.length > 100 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) return fail(400, "The new password needs at least 8 characters, with a letter and a number.");
  if (next === current) return fail(400, "The new password must be different from the current one.");
  passwords[k] = next;
  log(actor.name, "changed their password", "account");
  return ok({ changed: true });
}
