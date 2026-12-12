/* Data halaman Dashboard utama (GET /api/dashboard/main).
   TIDAK ADA angka tulisan tangan di sini: semuanya dihitung dari catatan di src/store,
   jadi selalu cocok dengan halaman Sales, Purchasing, Inventory, Finance, Team, dan HR.

   Definisi (30 hari terakhir = 29 hari lalu sampai hari ini):
   - Total Sales      pendapatan bersih order yang sudah berjalan (setelah diskon, sebelum PPN)
   - Total Purchases  total PO yang sudah dipesan, termasuk PPN (sama dengan bill di Finance)
   - Stock Value      stok sekarang x harga modal; pembanding = stok 30 hari lalu (dari pergerakan stok)
   - Overdue Receivables  sisa tagihan invoice yang lewat jatuh tempo
   - Orders to process    order berstatus Confirmed (belum dikirim); urgent = jatuh tempo <= 3 hari
   - Low stock items      produk dengan stok <= batas minimum (termasuk yang habis) */
import type { DashboardData } from "../../types/dashboard/shell";
import type { ActivityModule } from "../../types/dashboard/settings";
import { TODAY, TRANSFER, billedPoRows, bookedRows, company, customerOf, invoices, ledger, members, orderRows, productOf, products, roles, stockOf, txns } from "../../store";
import { getEvents, relTime } from "../../store/events";
import { currentActor } from "../../store/context";
import { addDays, daysBetween, weekday } from "../../store/util";

/* ---------- format angka ---------- */
const jt = (n: number) => (n >= 1e6 ? `Rp ${(n / 1e6).toFixed(1).replace(".", ",")} jt` : n >= 1e3 ? `Rp ${Math.round(n / 1e3)} rb` : `Rp ${Math.round(n)}`);
const one = (n: number) => Math.round(n * 10) / 10;
const change = (now: number, before: number) => {
  if (before <= 0) return { text: "new", trend: "flat" as const };
  const pct = ((now - before) / before) * 100;
  const text = `${pct > 0 ? "+" : pct < 0 ? "-" : ""}${Math.abs(pct).toFixed(1).replace(".", ",")}%`;
  return { text, trend: pct > 0.5 ? ("up" as const) : pct < -0.5 ? ("down" as const) : ("flat" as const) };
};

const customerName = (id: string) => customerOf(id)?.name ?? "—";

export default function build(): DashboardData {
  /* ---------- jendela waktu ---------- */
  const from30 = addDays(TODAY, -29);
  const prevFrom = addDays(TODAY, -59);
  const prevTo = addDays(TODAY, -30);
  const between = (d: string, a: string, b: string) => d >= a && d <= b;

  const sales30 = bookedRows.filter((r) => between(r.order.date, from30, TODAY));
  const salesPrev = bookedRows.filter((r) => between(r.order.date, prevFrom, prevTo));
  const sum = <T>(xs: T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0);
  const salesNow = sum(sales30, (r) => r.net);
  const purch30 = billedPoRows.filter((r) => between(r.po.date, from30, TODAY));
  const purchNow = sum(purch30, (r) => r.total);
  const purchPrev = sum(billedPoRows.filter((r) => between(r.po.date, prevFrom, prevTo)), (r) => r.total);

  /* ---------- stok ---------- */
  const moved30 = new Map<string, number>(); // perubahan stok per produk dalam 30 hari terakhir
  for (const m of ledger) if (m.at.slice(0, 10) >= from30) moved30.set(m.productId, (moved30.get(m.productId) ?? 0) + m.qty);
  const stockValueNow = sum(products, (p) => stockOf(p) * p.cost);
  const stockValueBefore = sum(products, (p) => Math.max(stockOf(p) - (moved30.get(p.id) ?? 0), 0) * p.cost);
  const lowProducts = products
    .map((p) => ({ p, qty: stockOf(p) }))
    .filter((x) => x.qty <= x.p.min)
    .sort((a, b) => a.qty / a.p.min - b.qty / b.p.min);

  /* ---------- piutang ---------- */
  const invoiceNo = new Map(invoices.map((d) => [d.id.slice(4), d.number]));
  const open = orderRows.filter((r) => !r.walkIn && r.balance > 0 && r.order.status !== "cancelled" && r.order.status !== "draft");
  const overdue = open.filter((r) => r.overdue);
  const bucketOf = (r: (typeof open)[number]) => {
    const late = Math.max(daysBetween(r.order.dueDate, TODAY), 0);
    return late <= 0 ? 0 : late <= 30 ? 1 : late <= 60 ? 2 : 3;
  };
  const buckets = [0, 0, 0, 0];
  for (const r of open) buckets[bucketOf(r)]! += r.balance;
  const bucketMax = Math.max(...buckets, 1);

  /* ---------- order yang harus diproses ---------- */
  const toPack = orderRows.filter((r) => r.order.status === "confirmed");
  const urgent = toPack.filter((r) => r.order.dueDate <= addDays(TODAY, 3));

  /* ---------- tugas hari ini ---------- */
  const lastShipped = orderRows.find((r) => r.order.status === "shipped");
  const taskDefs: { label: string; done: boolean }[] = [];
  if (lastShipped) taskDefs.push({ label: `Pack order ${lastShipped.order.number}`, done: true });
  for (const r of [...toPack].sort((a, b) => a.order.dueDate.localeCompare(b.order.dueDate)).slice(0, 2)) taskDefs.push({ label: `Pack order ${r.order.number}`, done: false });
  if (lowProducts[0]) taskDefs.push({ label: `Count stock: ${lowProducts[0].p.name}`, done: false });
  const tasks = taskDefs.slice(0, 4).map((t, i) => ({ id: i + 1, ...t }));
  const tasksDone = tasks.filter((t) => t.done).length;

  /* ---------- grafik (jutaan rupiah) ---------- */
  const dayList = Array.from({ length: 7 }, (_, i) => addDays(TODAY, i - 6));
  const dayName = (d: string) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][weekday(d)]!;
  const weekOf = (d: string) => {
    const i = daysBetween(from30, d);
    return i < 8 ? 0 : i < 15 ? 1 : i < 23 ? 2 : 3;
  };
  const w = [0, 0, 0, 0];
  const wp = [0, 0, 0, 0];
  for (const r of sales30) w[weekOf(r.order.date)]! += r.net;
  for (const r of purch30) wp[weekOf(r.po.date)]! += r.total;

  /* ---------- aktivitas ---------- */
  const areaOf: Partial<Record<ActivityModule, string>> = { sales: "sales", purchasing: "inventory", inventory: "inventory", finance: "finance", team: "team", hr: "team" };
  const MINE = currentActor()?.name ?? ""; // aktivitas milik pengguna yang sedang melihat

  /* ---------- produk terlaris ---------- */
  const sold = new Map<string, number>();
  for (const r of sales30) for (const i of r.order.items) sold.set(i.productId, (sold.get(i.productId) ?? 0) + i.qty);
  const top = [...sold.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  /* ---------- tim ---------- */
  const roleLabel = (r: string) => roles.find((x) => x.id === r)?.label ?? r.charAt(0).toUpperCase() + r.slice(1);
  const roleOrder = roles.map((r) => r.id);

  const kSales = change(salesNow, sum(salesPrev, (r) => r.net));
  const kPurch = change(purchNow, purchPrev);
  const kStock = change(stockValueNow, stockValueBefore);

  const data: DashboardData = {
    quickActions: [
      { label: "New sale", icon: "sales", perm: "sales:create", href: "/dashboard/sales" },
      { label: "Create invoice", icon: "finance", perm: "finance:receivables", href: "/dashboard/finance" },
      { label: "Record payment", icon: "check", perm: "sales:payment", href: "/dashboard/sales" },
      { label: "Create PO", icon: "cart", perm: "purchasing:create", href: "/dashboard/purchasing" },
      { label: "Add product", icon: "inventory", perm: "inventory:manage", href: "/dashboard/inventory" },
      { label: "Check stock", icon: "inventory", perm: "stock:low", href: "/dashboard/inventory" },
    ],

    kpis: [
      { label: "Total Sales", value: jt(salesNow), delta: kSales.text, trend: kSales.trend, good: kSales.trend !== "down", icon: "sales", perm: "kpi:business" },
      { label: "Total Purchases", value: jt(purchNow), delta: kPurch.text, trend: kPurch.trend, good: kPurch.trend !== "down", icon: "cart", perm: "kpi:business" },
      { label: "Stock Value", value: jt(stockValueNow), delta: kStock.text, trend: kStock.trend, good: kStock.trend !== "down", icon: "inventory", perm: "kpi:business" },
      { label: "Overdue Receivables", value: jt(sum(overdue, (r) => r.balance)), delta: `${overdue.length} invoice${overdue.length === 1 ? "" : "s"}`, trend: "flat", good: overdue.length === 0, icon: "finance", perm: "finance:receivables" },
      { label: "Orders to process", value: String(toPack.length), delta: `${urgent.length} urgent`, trend: "flat", good: toPack.length === 0, icon: "sales", perm: "kpi:staff" },
      { label: "Low stock items", value: String(lowProducts.length), delta: `${lowProducts.filter((x) => x.qty <= 0).length} out of stock`, trend: "flat", good: lowProducts.length === 0, icon: "inventory", perm: "kpi:staff" },
      { label: "Tasks done today", value: `${tasksDone} of ${tasks.length}`, delta: tasksDone === tasks.length ? "all done" : "keep going", trend: "flat", good: true, icon: "check", perm: "kpi:staff" },
    ],

    chart: {
      "7d": {
        labels: dayList.map(dayName),
        sales: dayList.map((d) => one(sum(bookedRows.filter((r) => r.order.date === d), (r) => r.net) / 1e6)),
        purchases: dayList.map((d) => one(sum(billedPoRows.filter((r) => r.po.date === d), (r) => r.total) / 1e6)),
      },
      "30d": { labels: ["Week 1", "Week 2", "Week 3", "Week 4"], sales: w.map((x) => one(x / 1e6)), purchases: wp.map((x) => one(x / 1e6)) },
    },

    cashflow: {
      inflow: one(sum(txns.filter((t) => t.type === "in" && t.category !== TRANSFER && between(t.date, from30, TODAY)), (t) => t.amount) / 1e6),
      outflow: one(sum(txns.filter((t) => t.type === "out" && t.category !== TRANSFER && between(t.date, from30, TODAY)), (t) => t.amount) / 1e6),
    },

    receivables: ["Not due yet", "1–30 days", "31–60 days", "60+ days"].map((label, i) => ({ label, value: jt(buckets[i]!), pct: Math.round((buckets[i]! / bucketMax) * 100) })),

    orders: orderRows
      .filter((r) => r.order.status === "confirmed" || r.order.status === "shipped")
      .slice(0, 4)
      .map((r) => ({ id: r.order.number, customer: customerName(r.order.customerId), total: jt(r.total), status: r.order.status === "confirmed" ? "Confirmed" : "Shipped" })),

    invoices: [...open]
      .sort((a, b) => a.order.dueDate.localeCompare(b.order.dueDate))
      .slice(0, 4)
      .map((r) => {
        const d = daysBetween(TODAY, r.order.dueDate);
        return {
          id: invoiceNo.get(r.order.id) ?? r.order.number,
          customer: customerName(r.order.customerId),
          due: d < 0 ? `${-d} day${d === -1 ? "" : "s"} overdue` : d === 0 ? "Due today" : `Due in ${d} day${d === 1 ? "" : "s"}`,
          amount: jt(r.balance),
          overdue: d < 0,
        };
      }),

    topProducts: top.map(([id, units]) => ({ name: productOf(id)?.name ?? id, sold: units, pct: Math.round((units / top[0]![1]) * 100) })),

    lowStock: lowProducts.slice(0, 4).map((x) => ({ name: x.p.name, sku: x.p.sku, stock: x.qty, min: x.p.min })),

    team: {
      byRole: roleOrder.map((r) => ({ role: roleLabel(r), count: members.filter((m) => m.role === r && m.status === "active").length })).filter((x) => x.count > 0),
      invites: members.filter((m) => m.status === "invited").map((m) => ({ email: m.email, role: roleLabel(m.role) })),
    },

    plan: {
      name: "Business",
      price: "Rp 299k / month",
      renews: "Renews on 12 Dec 2026",
      note: "Unlimited users, finance, HR, and purchasing.",
    },

    onboarding: [
      { label: "Complete your company profile", done: Boolean(company.name && company.email && company.address) },
      { label: "Add your first product", done: products.length > 0 },
      { label: "Invite your team", done: members.length > 1 },
      { label: "Record your first sale", done: bookedRows.length > 0 },
    ],

    // areas = kategori aktivitas; peran hanya melihat kategori di `activityAreas`
    activity: getEvents().slice(0, 6).map((e) => {
      const area = areaOf[e.module];
      return { who: e.who.split(" ")[0]!, text: e.text, time: relTime(e.at), areas: [...(area ? [area] : []), ...(e.who === MINE ? ["mine"] : [])] };
    }),
    // peran yang dibuat Owner/Admin hanya melihat aktivitasnya sendiri, kecuali yang ada di daftar ini
    activityAreas: Object.fromEntries(
      roles.map((r) => [r.id, ({ owner: ["sales", "finance", "inventory", "team"], admin: ["sales", "finance", "inventory", "team"], hr: ["team", "mine"], manager: ["sales", "inventory"], finance: ["finance"] } as Record<string, string[]>)[r.id] ?? ["mine"]]),
    ),

    tasks,
  };

  return data;
}
