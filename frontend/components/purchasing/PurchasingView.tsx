"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/dashboard/app-context";
import { useApi } from "@/lib/client-api";
import PartyModal, { type PartyPayload } from "@/components/ui/PartyModal";
import Chip from "@/components/ui/Chip";
import { Icon, type IconName } from "@/components/ui/Icon";
import { MobileActions, MobileChips, MobileField, MobileFields, MobileHead, MobileItem, MobileList } from "@/components/ui/MobileList";
import { btnGhost, btnPrimary } from "@/components/ui/Modal";
import Reveal from "@/components/ui/Reveal";
import { addDays, calcPo, fmtDate, idr, isOpenBill, payMeta, poMeta, receivedMap } from "./helpers";
import NewPurchaseModal, { type NewPoPayload } from "./NewPurchaseModal";
import { Empty, Kpi, Pager, SearchBox, Select } from "./parts";
import PaymentModal, { type PaymentPayload } from "./PaymentModal";
import PurchaseModal from "./PurchaseModal";
import ReceiveModal, { type ReceivePayload } from "./ReceiveModal";
import type { PayStatus, PoCalc, PoStatus, PurchaseOrder, PurchasingData, Receipt, SupplierPayment } from "./types";

type Tab = "orders" | "suppliers" | "payments";
type PayFilter = "all" | PayStatus | "overdue";
type Sort = "new" | "old" | "total";

/** Kolom pengiriman: progres barang diterima + perkiraan tiba */
function Delivery({ c }: { c: PoCalc }) {
  const { order } = c;
  if (order.status !== "ordered" && order.status !== "received") return <span className="text-[color:var(--muted)]">—</span>;
  const pct = c.units ? Math.round((c.receivedUnits / c.units) * 100) : 0;
  return (
    <div className="grid w-36 gap-1">
      <span className="flex items-center justify-between gap-2 text-xs font-semibold">
        <span className="tabular-nums">
          {c.receivedUnits} / {c.units} units
        </span>
        {c.late && <Chip tone="red">Late</Chip>}
      </span>
      <span className="h-1.5 overflow-hidden rounded-full bg-[color:var(--ink)]/10">
        <span className={`block h-full rounded-full ${pct === 100 ? "bg-[color:var(--brand)]" : "bg-[color:var(--accent)]"} text-[color:var(--on-accent)]`} style={{ width: `${pct}%` }} />
      </span>
      {order.status === "ordered" && <span className="text-xs text-[color:var(--muted)]">Expected {fmtDate(order.expectedDate)}</span>}
    </div>
  );
}

export default function PurchasingView({ data }: { data: PurchasingData }) {
  const { user, can, role, roleInfo } = useApp();

  // data berasal dari server; setiap perubahan disimpan lewat API lalu halaman diambil ulang
  const orders: PurchaseOrder[] = data.orders;
  const receipts: Receipt[] = data.receipts;
  const payments: SupplierPayment[] = data.payments;
  const { send, busy } = useApi();
  const [tab, setTab] = useState<Tab>("orders");

  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState<"all" | PoStatus>("all");
  const [payF, setPayF] = useState<PayFilter>("all");
  const [sort, setSort] = useState<Sort>("new");
  const [page, setPage] = useState(1);
  const [sq, setSq] = useState("");
  const [spage, setSpage] = useState(1);
  const [pq, setPq] = useState("");
  const [ppage, setPpage] = useState(1);

  const [newPo, setNewPo] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [receiveId, setReceiveId] = useState<string | null>(null);
  const [payModal, setPayModal] = useState<{ open: boolean; poId?: string }>({ open: false });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const canView = can("purchasing:view");
  const canCreate = can("purchasing:create");
  const canManage = can("purchasing:manage");
  const canReceive = can("purchasing:receive");
  const canPay = can("purchasing:payment");
  const canAll = can("purchasing:all");

  const supplierOf = (id: string) => data.suppliers.find((s) => s.id === id);

  // peran tanpa "purchasing:all" hanya melihat PO buatannya sendiri
  const mine = useMemo(() => (canAll ? orders : orders.filter((o) => o.createdBy === user.name)), [orders, canAll, user.name]);
  const calcs = useMemo<PoCalc[]>(
    () => mine.map((o) => calcPo(o, payments, receipts, data.taxRate, data.today)),
    [mine, payments, receipts, data.taxRate, data.today],
  );

  /* ---------- KPI ---------- */
  const month = data.today.slice(0, 7);
  const monthLabel = new Date(`${data.today}T00:00:00`).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
  const open = calcs.filter((c) => isOpenBill(c.order.status));
  const openMonth = open.filter((c) => c.order.date.startsWith(month));
  const spend = openMonth.reduce((s, c) => s + c.total, 0);
  const awaiting = calcs.filter((c) => c.order.status === "ordered" && c.delivery !== "full");
  const lateCount = awaiting.filter((c) => c.late).length;
  const visibleIds = new Set(calcs.map((c) => c.order.id));
  const unitsIn = receipts
    .filter((r) => visibleIds.has(r.poId) && r.date.startsWith(month))
    .reduce((s, r) => s + r.lines.reduce((a, l) => a + l.qty, 0), 0);
  const outstanding = open.reduce((s, c) => s + c.balance, 0);
  const overdueList = open.filter((c) => c.overdue);
  const overdueAmt = overdueList.reduce((s, c) => s + c.balance, 0);

  const kpis: { icon: IconName; label: string; value: string; note: string }[] = [
    { icon: "cart", label: canAll ? `Purchases · ${monthLabel}` : `My purchases · ${monthLabel}`, value: idr(spend), note: `${openMonth.length} order${openMonth.length === 1 ? "" : "s"} this month` },
    { icon: "clock", label: "Awaiting delivery", value: String(awaiting.length), note: lateCount > 0 ? `${lateCount} past the expected date` : "All on schedule" },
    { icon: "inventory", label: "Units received", value: unitsIn.toLocaleString("id-ID"), note: `${monthLabel}, added to stock` },
    ...(canAll || canPay
      ? [
          { icon: "finance" as IconName, label: "Payable", value: idr(outstanding), note: "Unpaid balance on supplier bills" },
          { icon: "alert" as IconName, label: "Overdue", value: idr(overdueAmt), note: `${overdueList.length} bill${overdueList.length === 1 ? "" : "s"} past due date` },
        ]
      : []),
  ];
  const kpiCols: Record<number, string> = { 3: "xl:grid-cols-3", 4: "xl:grid-cols-4", 5: "xl:grid-cols-5" };

  /* ---------- daftar PO ---------- */
  const searched = useMemo(() => {
    const t = q.trim().toLowerCase();
    return calcs.filter((c) => {
      const match = !t || c.order.number.toLowerCase().includes(t) || (supplierOf(c.order.supplierId)?.name ?? "").toLowerCase().includes(t);
      const payOk = payF === "all" || (payF === "overdue" ? c.overdue : isOpenBill(c.order.status) && c.pay === payF);
      return match && payOk;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calcs, q, payF]);

  const counts = useMemo(() => {
    const c: Record<"all" | PoStatus, number> = { all: searched.length, draft: 0, ordered: 0, received: 0, cancelled: 0 };
    searched.forEach((x) => c[x.order.status]++);
    return c;
  }, [searched]);

  const rows = useMemo(() => {
    const list = searched.filter((c) => statusF === "all" || c.order.status === statusF);
    return [...list].sort((a, b) =>
      sort === "total" ? b.total - a.total : sort === "old" ? a.order.date.localeCompare(b.order.date) : b.order.date.localeCompare(a.order.date) || b.order.number.localeCompare(a.order.number),
    );
  }, [searched, statusF, sort]);

  const oPages = Math.max(1, Math.ceil(rows.length / data.pageSize));
  const oCurrent = Math.min(page, oPages);
  const pageRows = rows.slice((oCurrent - 1) * data.pageSize, oCurrent * data.pageSize);

  /* ---------- supplier ---------- */
  const supplierRows = useMemo(() => {
    const t = sq.trim().toLowerCase();
    return data.suppliers
      .map((s) => {
        const list = calcs.filter((x) => x.order.supplierId === s.id && x.order.status !== "cancelled");
        const bk = list.filter((x) => isOpenBill(x.order.status));
        return { s, orders: list.length, total: bk.reduce((a, x) => a + x.total, 0), balance: bk.reduce((a, x) => a + x.balance, 0), overdue: bk.some((x) => x.overdue) };
      })
      .filter((r) => !t || r.s.name.toLowerCase().includes(t) || r.s.city.toLowerCase().includes(t))
      .sort((a, b) => b.total - a.total);
  }, [data.suppliers, calcs, sq]);
  const sPages = Math.max(1, Math.ceil(supplierRows.length / data.pageSize));
  const sCurrent = Math.min(spage, sPages);
  const sPageRows = supplierRows.slice((sCurrent - 1) * data.pageSize, sCurrent * data.pageSize);

  /* ---------- pembayaran ---------- */
  const methodLabel = (m: string) => data.methods.find((x) => x.value === m)?.label ?? m;
  const paymentRows = useMemo(() => {
    const t = pq.trim().toLowerCase();
    const byPo = new Map(calcs.map((c) => [c.order.id, c.order]));
    return payments
      .filter((p) => byPo.has(p.poId))
      .map((p) => ({ p, order: byPo.get(p.poId)! }))
      .filter(({ p, order }) => !t || order.number.toLowerCase().includes(t) || (supplierOf(order.supplierId)?.name ?? "").toLowerCase().includes(t) || p.ref.toLowerCase().includes(t))
      .sort((a, b) => b.p.date.localeCompare(a.p.date));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payments, calcs, pq]);
  const pPages = Math.max(1, Math.ceil(paymentRows.length / data.pageSize));
  const pCurrent = Math.min(ppage, pPages);
  const pPageRows = paymentRows.slice((pCurrent - 1) * data.pageSize, pCurrent * data.pageSize);
  const paidMonth = paymentRows.filter((r) => r.p.date.startsWith(month)).reduce((s, r) => s + r.p.amount, 0);

  const payable = calcs.filter((c) => isOpenBill(c.order.status) && c.balance > 0);

  /* ---------- aksi ---------- */
  const [addSupplier, setAddSupplier] = useState(false);
  async function createSupplier(p: PartyPayload) {
    if (busy) return;
    const res = await send("POST", "purchasing/suppliers", p);
    if (!res.ok) return setToast(res.message);
    setAddSupplier(false);
    setToast(`${p.name} added to your suppliers`);
  }

  async function createPo(p: NewPoPayload) {
    if (busy) return;
    const res = await send<PurchaseOrder>("POST", "purchasing/orders", p);
    if (!res.ok) return setToast(res.message);
    setNewPo(false);
    setPage(1);
    setToast(`${res.data.number} ${res.data.status === "ordered" ? "created and placed" : "saved as draft"}`);
  }

  async function changeStatus(id: string, to: PoStatus) {
    const o = orders.find((x) => x.id === id);
    if (!o || busy) return;
    const res = await send("PATCH", `purchasing/orders/${id}/status`, { to });
    if (!res.ok) return setToast(res.message);
    setToast(`${o.number} is now ${poMeta[to].label.toLowerCase()}`);
  }

  // Penerimaan disimpan di server: stok produk bertambah dan pergerakan stok (masuk) tercatat otomatis.
  async function receiveGoods(p: ReceivePayload) {
    const o = orders.find((x) => x.id === p.poId);
    if (!o || busy) return;
    const res = await send<{ complete: boolean }>("POST", `purchasing/orders/${p.poId}/receipts`, { date: p.date, warehouseId: p.warehouseId, lines: p.lines });
    if (!res.ok) return setToast(res.message);
    setReceiveId(null);
    const units = p.lines.reduce((s, l) => s + l.qty, 0);
    setToast(`${units} unit${units === 1 ? "" : "s"} received on ${o.number}${res.data.complete ? " · order complete" : ""}`);
  }

  async function recordPayment(p: PaymentPayload) {
    if (busy) return;
    const o = orders.find((x) => x.id === p.poId);
    const res = await send("POST", `purchasing/orders/${p.poId}/payments`, { date: p.date, amount: p.amount, method: p.method, ref: p.ref });
    if (!res.ok) return setToast(res.message);
    setPayModal({ open: false });
    setToast(`${idr(p.amount)} paid${o ? ` for ${o.number}` : ""}`);
  }

  function clearFilters() {
    setQ("");
    setStatusF("all");
    setPayF("all");
    setPage(1);
  }

  /* ---------- tanpa akses ---------- */
  if (!canView) {
    return (
      <div className="mx-auto max-w-xl pt-10">
        <Reveal variant="scale">
          <div className="rounded-[28px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-8 text-center shadow-sm">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[color:var(--accent)]/25">
              <Icon name="shield" className="h-7 w-7" />
            </span>
            <h1 className="mt-5 text-2xl font-black tracking-tight">No access to Purchasing</h1>
            <p className="mt-2 text-[color:var(--muted)]">The {roleInfo[role].label} role can’t open this page. Ask an Owner or Admin if you need access.</p>
            <Link href="/dashboard/main" className={`${btnPrimary} mt-6`}>
              Back to dashboard
            </Link>
          </div>
        </Reveal>
      </div>
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "orders", label: canAll ? "Purchase orders" : "My purchase orders" },
    ...(canAll ? [{ id: "suppliers" as Tab, label: "Suppliers" }] : []),
    ...(canPay ? [{ id: "payments" as Tab, label: "Payments" }] : []),
  ];

  const detail = detailId ? calcs.find((c) => c.order.id === detailId) : undefined;
  const receiving = receiveId ? orders.find((o) => o.id === receiveId) : undefined;
  const statusChips: ["all" | PoStatus, string][] = [
    ["all", "All"],
    ["draft", "Draft"],
    ["ordered", "Ordered"],
    ["received", "Received"],
    ["cancelled", "Cancelled"],
  ];

  return (
    <div className="mx-auto grid max-w-[1320px] gap-5">
      {/* judul + aksi */}
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight sm:text-4xl">Purchasing</h1>
            <span aria-hidden className="mt-3 block h-1.5 w-14 rounded-full bg-[color:var(--accent)] text-[color:var(--on-accent)]" />
            <p className="mt-3 max-w-xl text-[color:var(--muted)]">
              {canAll ? "Order from suppliers, receive goods into stock, and keep track of what you owe." : "Create purchase orders and follow the ones you made."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {canPay && (
              <button type="button" onClick={() => setPayModal({ open: true })} className={btnGhost}>
                <Icon name="finance" className="h-4 w-4" />
                Pay supplier
              </button>
            )}
            {canCreate && (
              <button type="button" onClick={() => setNewPo(true)} className={btnPrimary}>
                <Icon name="plus" className="h-4 w-4" />
                New purchase order
              </button>
            )}
            {!canCreate && !canPay && <Chip tone="soft">View only</Chip>}
          </div>
        </div>
      </Reveal>

      {/* KPI */}
      <div className={`grid gap-4 sm:grid-cols-2 ${kpiCols[kpis.length] ?? "xl:grid-cols-4"}`}>
        {kpis.map((k, i) => (
          <Reveal key={k.label} delay={60 + i * 60} className="h-full">
            <Kpi {...k} />
          </Reveal>
        ))}
      </div>

      {/* tab */}
      {tabs.length > 1 && (
        <Reveal delay={150}>
          <div role="tablist" aria-label="Purchasing sections" className="inline-flex flex-wrap gap-1 rounded-full bg-[color:var(--ink)]/[0.06] p-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-full px-4 py-2 text-sm font-bold transition-colors duration-200 ${tab === t.id ? "bg-[color:var(--brand)] text-white" : "text-[color:var(--muted)] hover:text-[color:var(--ink)]"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </Reveal>
      )}

      {/* ===== PURCHASE ORDER ===== */}
      {tab === "orders" && (
        <Reveal delay={200}>
          <section className="rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] shadow-sm">
            <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
              <SearchBox label="Search purchase orders" value={q} onChange={(v) => (setQ(v), setPage(1))} placeholder="Search PO or supplier…" />
              {(canAll || canPay) && (
                <Select label="Payment" value={payF} onChange={(v) => (setPayF(v as PayFilter), setPage(1))}>
                  <option value="all">All payments</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="partial">Partially paid</option>
                  <option value="paid">Paid</option>
                  <option value="overdue">Overdue</option>
                </Select>
              )}
              <div className="sm:ml-auto">
                <Select label="Sort by" value={sort} onChange={(v) => setSort(v as Sort)}>
                  <option value="new">Sort: Newest</option>
                  <option value="old">Sort: Oldest</option>
                  <option value="total">Sort: Highest total</option>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-[color:var(--ink)]/10 px-4 py-3 sm:px-5">
              {statusChips.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={statusF === id}
                  onClick={() => (setStatusF(id), setPage(1))}
                  className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors duration-200 ${
                    statusF === id ? "bg-[color:var(--brand)] text-white" : "bg-[color:var(--ink)]/[0.06] text-[color:var(--ink)] hover:bg-[color:var(--accent)]/30"
                  }`}
                >
                  {label}
                  <span className={`rounded-full px-1.5 text-[11px] ${statusF === id ? "bg-white/20" : "bg-[color:var(--surface)]"}`}>{counts[id]}</span>
                </button>
              ))}
            </div>

            <div className="overflow-x-auto border-t border-[color:var(--ink)]/10">
              <MobileList label="Purchase orders">
                {pageRows.map((c) => {
                  const sup = supplierOf(c.order.supplierId);
                  const bill = isOpenBill(c.order.status);
                  const receivable = canReceive && c.order.status === "ordered" && c.delivery !== "full";
                  return (
                    <MobileItem key={c.order.id}>
                      <MobileHead title={c.order.number} subtitle={fmtDate(c.order.date)} aside={<b className="font-bold tabular-nums">{idr(c.total)}</b>} />
                      <p className="mt-2 text-sm">
                        <span className="font-semibold">{sup?.name ?? "—"}</span>
                        <span className="text-xs text-[color:var(--muted)]"> · {canAll ? `by ${c.order.createdBy}` : sup?.city}</span>
                      </p>
                      <MobileChips>
                        <Chip tone={poMeta[c.order.status].tone}>{poMeta[c.order.status].label}</Chip>
                        {bill && <Chip tone={payMeta[c.pay].tone}>{payMeta[c.pay].label}</Chip>}
                        {bill && c.overdue && <Chip tone="red">Overdue</Chip>}
                      </MobileChips>
                      {bill && c.balance > 0 && (
                        <p className="mt-2 text-xs text-[color:var(--muted)]">
                          {idr(c.balance)} due {fmtDate(c.order.dueDate)}
                        </p>
                      )}
                      {(c.order.status === "ordered" || c.order.status === "received") && (
                        <MobileFields>
                          <MobileField label="Delivery" wide>
                            <Delivery c={c} />
                          </MobileField>
                        </MobileFields>
                      )}
                      <MobileActions>
                        {receivable && (
                          <button
                            type="button"
                            onClick={() => setReceiveId(c.order.id)}
                            className="rounded-full bg-[color:var(--accent)]/30 px-3.5 py-1.5 text-xs font-bold transition-colors duration-200 hover:bg-[color:var(--accent)]"
                          >
                            Receive
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDetailId(c.order.id)}
                          className="rounded-full border border-[color:var(--ink)]/15 px-3.5 py-1.5 text-xs font-bold transition-colors duration-200 hover:bg-[color:var(--accent)]/30"
                        >
                          View
                        </button>
                      </MobileActions>
                    </MobileItem>
                  );
                })}
              </MobileList>
              <table className="hidden w-full min-w-[980px] text-left text-sm lg:table">
                <thead>
                  <tr className="text-xs font-bold uppercase tracking-wider text-[color:var(--muted)]">
                    <th className="py-3 pl-5 pr-3">Purchase order</th>
                    <th className="px-3 py-3">Supplier</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Delivery</th>
                    <th className="px-3 py-3">Payment</th>
                    <th className="px-3 py-3 text-right">Total</th>
                    <th className="py-3 pl-3 pr-5 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((c) => {
                    const sup = supplierOf(c.order.supplierId);
                    const bill = isOpenBill(c.order.status);
                    const receivable = canReceive && c.order.status === "ordered" && c.delivery !== "full";
                    return (
                      <tr key={c.order.id} className="border-t border-[color:var(--ink)]/10 transition-colors duration-200 hover:bg-[color:var(--accent)]/10">
                        <td className="py-3 pl-5 pr-3">
                          <b className="block">{c.order.number}</b>
                          <span className="text-xs text-[color:var(--muted)]">{fmtDate(c.order.date)}</span>
                        </td>
                        <td className="px-3 py-3">
                          <b className="block font-semibold">{sup?.name ?? "—"}</b>
                          <span className="text-xs text-[color:var(--muted)]">{canAll ? `by ${c.order.createdBy}` : sup?.city}</span>
                        </td>
                        <td className="px-3 py-3">
                          <Chip tone={poMeta[c.order.status].tone}>{poMeta[c.order.status].label}</Chip>
                        </td>
                        <td className="px-3 py-3">
                          <Delivery c={c} />
                        </td>
                        <td className="px-3 py-3">
                          {bill ? (
                            <div className="flex flex-col items-start gap-1">
                              <span className="flex gap-1.5">
                                <Chip tone={payMeta[c.pay].tone}>{payMeta[c.pay].label}</Chip>
                                {c.overdue && <Chip tone="red">Overdue</Chip>}
                              </span>
                              {c.balance > 0 && <span className="text-xs text-[color:var(--muted)]">{idr(c.balance)} due {fmtDate(c.order.dueDate)}</span>}
                            </div>
                          ) : (
                            <span className="text-[color:var(--muted)]">—</span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right font-bold tabular-nums">{idr(c.total)}</td>
                        <td className="py-3 pl-3 pr-5">
                          <div className="flex justify-end gap-2">
                            {receivable && (
                              <button
                                type="button"
                                onClick={() => setReceiveId(c.order.id)}
                                className="rounded-full bg-[color:var(--accent)]/30 px-3.5 py-1.5 text-xs font-bold transition-colors duration-200 hover:bg-[color:var(--accent)]"
                              >
                                Receive
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setDetailId(c.order.id)}
                              className="rounded-full border border-[color:var(--ink)]/15 px-3.5 py-1.5 text-xs font-bold transition-colors duration-200 hover:bg-[color:var(--accent)]/30"
                            >
                              View
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {rows.length === 0 && <Empty title="No purchase orders found" text="Try a different search or clear the filters." onClear={clearFilters} />}
            </div>

            <Pager page={page} size={data.pageSize} total={rows.length} onPage={setPage} />
          </section>
        </Reveal>
      )}

      {/* ===== SUPPLIER ===== */}
      {tab === "suppliers" && canAll && (
        <Reveal delay={200}>
          <section className="rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] shadow-sm">
            <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
              <SearchBox label="Search suppliers" value={sq} onChange={(v) => (setSq(v), setSpage(1))} placeholder="Search name or city…" />
              <p className="text-sm text-[color:var(--muted)] sm:ml-auto">{supplierRows.length} suppliers</p>
              {can("purchasing:manage") && (
                <button type="button" onClick={() => setAddSupplier(true)} className={btnPrimary}>
                  Add supplier
                </button>
              )}
            </div>
            <div className="overflow-x-auto border-t border-[color:var(--ink)]/10">
              <MobileList label="Suppliers">
                {sPageRows.map(({ s, orders: n, total, balance, overdue }) => (
                  <MobileItem key={s.id}>
                    <MobileHead title={s.name} subtitle={`${s.city}${s.phone ? ` · ${s.phone}` : ""}`} aside={<b className="font-bold tabular-nums">{idr(total)}</b>} />
                    <MobileFields>
                      <MobileField label="Terms">
                        {s.termDays > 0 ? `${s.termDays} days` : "Pay on delivery"}
                        <span className="block text-xs text-[color:var(--muted)]">About {s.leadDays} days to deliver</span>
                      </MobileField>
                      <MobileField label="Orders">
                        <span className="tabular-nums">{n}</span>
                      </MobileField>
                      {canPay && (
                        <MobileField label="We owe" wide>
                          <span className="inline-flex items-center gap-2">
                            <b className="tabular-nums">{idr(balance)}</b>
                            {overdue && <Chip tone="red">Overdue</Chip>}
                          </span>
                        </MobileField>
                      )}
                    </MobileFields>
                  </MobileItem>
                ))}
              </MobileList>
              <table className="hidden w-full min-w-[760px] text-left text-sm lg:table">
                <thead>
                  <tr className="text-xs font-bold uppercase tracking-wider text-[color:var(--muted)]">
                    <th className="py-3 pl-5 pr-3">Supplier</th>
                    <th className="px-3 py-3">Terms</th>
                    <th className="px-3 py-3 text-right">Orders</th>
                    <th className="px-3 py-3 text-right">Total purchases</th>
                    {canPay && <th className="py-3 pl-3 pr-5 text-right">We owe</th>}
                  </tr>
                </thead>
                <tbody>
                  {sPageRows.map(({ s, orders: n, total, balance, overdue }) => (
                    <tr key={s.id} className="border-t border-[color:var(--ink)]/10 transition-colors duration-200 hover:bg-[color:var(--accent)]/10">
                      <td className="py-3 pl-5 pr-3">
                        <b className="block">{s.name}</b>
                        <span className="text-xs text-[color:var(--muted)]">
                          {s.city}
                          {s.phone ? ` · ${s.phone}` : ""}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="block">{s.termDays > 0 ? `${s.termDays} days` : "Pay on delivery"}</span>
                        <span className="text-xs text-[color:var(--muted)]">About {s.leadDays} days to deliver</span>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{n}</td>
                      <td className="px-3 py-3 text-right font-bold tabular-nums">{idr(total)}</td>
                      {canPay && (
                        <td className="py-3 pl-3 pr-5 text-right">
                          <span className="flex items-center justify-end gap-2">
                            {overdue && <Chip tone="red">Overdue</Chip>}
                            <b className="tabular-nums">{idr(balance)}</b>
                          </span>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              {supplierRows.length === 0 && <Empty title="No suppliers found" text="Try a different search." />}
            </div>
            <Pager page={spage} size={data.pageSize} total={supplierRows.length} onPage={setSpage} />
          </section>
        </Reveal>
      )}

      {/* ===== PEMBAYARAN ===== */}
      {tab === "payments" && canPay && (
        <Reveal delay={200}>
          <section className="rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] shadow-sm">
            <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
              <SearchBox label="Search payments" value={pq} onChange={(v) => (setPq(v), setPpage(1))} placeholder="Search PO, supplier, or reference…" />
              <p className="text-sm text-[color:var(--muted)] sm:ml-auto">
                Paid out in {monthLabel}: <b className="text-[color:var(--ink)]">{idr(paidMonth)}</b>
              </p>
            </div>
            <div className="overflow-x-auto border-t border-[color:var(--ink)]/10">
              <MobileList label="Payments">
                {pPageRows.map(({ p, order }) => (
                  <MobileItem key={p.id}>
                    <MobileHead
                      title={
                        <button type="button" onClick={() => setDetailId(order.id)} className="font-bold underline-offset-4 hover:underline">
                          {order.number}
                        </button>
                      }
                      subtitle={fmtDate(p.date)}
                      aside={<b className="font-bold tabular-nums">{idr(p.amount)}</b>}
                    />
                    <MobileFields>
                      <MobileField label="Supplier">{supplierOf(order.supplierId)?.name ?? "—"}</MobileField>
                      <MobileField label="Method">
                        <Chip tone="soft">{methodLabel(p.method)}</Chip>
                      </MobileField>
                      <MobileField label="Reference" wide>
                        <span className="text-[color:var(--muted)]">{p.ref || "—"}</span>
                      </MobileField>
                    </MobileFields>
                  </MobileItem>
                ))}
              </MobileList>
              <table className="hidden w-full min-w-[760px] text-left text-sm lg:table">
                <thead>
                  <tr className="text-xs font-bold uppercase tracking-wider text-[color:var(--muted)]">
                    <th className="py-3 pl-5 pr-3">Date</th>
                    <th className="px-3 py-3">Purchase order</th>
                    <th className="px-3 py-3">Supplier</th>
                    <th className="px-3 py-3">Method</th>
                    <th className="px-3 py-3">Reference</th>
                    <th className="py-3 pl-3 pr-5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {pPageRows.map(({ p, order }) => (
                    <tr key={p.id} className="border-t border-[color:var(--ink)]/10 transition-colors duration-200 hover:bg-[color:var(--accent)]/10">
                      <td className="py-3 pl-5 pr-3">{fmtDate(p.date)}</td>
                      <td className="px-3 py-3">
                        <button type="button" onClick={() => setDetailId(order.id)} className="font-bold underline-offset-4 hover:underline">
                          {order.number}
                        </button>
                      </td>
                      <td className="px-3 py-3">{supplierOf(order.supplierId)?.name ?? "—"}</td>
                      <td className="px-3 py-3">
                        <Chip tone="soft">{methodLabel(p.method)}</Chip>
                      </td>
                      <td className="px-3 py-3 text-[color:var(--muted)]">{p.ref || "—"}</td>
                      <td className="py-3 pl-3 pr-5 text-right font-bold tabular-nums">{idr(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {paymentRows.length === 0 && <Empty title="No payments found" text="Try a different search." />}
            </div>
            <Pager page={ppage} size={data.pageSize} total={paymentRows.length} onPage={setPpage} />
          </section>
        </Reveal>
      )}

      {/* modal */}
      {addSupplier && <PartyModal kind="supplier" busy={busy} onClose={() => setAddSupplier(false)} onSubmit={createSupplier} />}
      {newPo && (
      <NewPurchaseModal
          suppliers={data.suppliers}
          products={data.products}
          today={data.today}
          taxRate={data.taxRate}
          canPlace={canManage}
          onClose={() => setNewPo(false)}
          onSubmit={createPo}
        />
      )}
      {detail && (
        <PurchaseModal
          key={detail.order.id}
          calc={detail}
          supplier={supplierOf(detail.order.supplierId)}
          products={data.products}
          warehouses={data.warehouses}
          receipts={receipts}
          payments={payments}
          methods={data.methods}
          taxRate={data.taxRate}
          canManage={canManage}
          canReceive={canReceive}
          canPay={canPay}
          onClose={() => setDetailId(null)}
          onStatus={(to) => changeStatus(detail.order.id, to)}
          onReceive={() => setReceiveId(detail.order.id)}
          onPay={() => setPayModal({ open: true, poId: detail.order.id })}
        />
      )}
      {receiving && (
        <ReceiveModal
          key={receiving.id}
          order={receiving}
          got={receivedMap(receiving.id, receipts)}
          products={data.products}
          warehouses={data.warehouses}
          today={data.today}
          onClose={() => setReceiveId(null)}
          onSubmit={receiveGoods}
        />
      )}
      {payModal.open && (
        <PaymentModal
          payable={payable}
          suppliers={data.suppliers}
          methods={data.methods}
          today={data.today}
          initialPoId={payModal.poId}
          onClose={() => setPayModal({ open: false })}
          onSubmit={recordPayment}
        />
      )}

      {/* toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-6 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-full bg-[color:var(--brand)] px-5 py-3 text-sm font-semibold text-white shadow-xl transition-all duration-300 ${
          toast ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
        }`}
      >
        <span className="grid h-5 w-5 place-items-center rounded-full bg-[color:var(--accent)] text-[color:var(--on-accent)]">
          <Icon name="check" className="h-3 w-3" />
        </span>
        {toast}
      </div>
    </div>
  );
}
