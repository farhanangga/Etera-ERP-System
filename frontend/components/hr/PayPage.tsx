"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { Field, btnGhost, btnPrimary, fieldCls } from "@/components/ui/Modal";
import Reveal from "@/components/ui/Reveal";
import { useApi } from "@/lib/client-api";
import { fileToDataUrl } from "@/lib/image";
import { idr, payrollOf } from "./helpers";
import type { HrData } from "./types";

const card = "rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-5 shadow-sm sm:p-6";

/* Halaman pembayaran gaji (bukan modal): pilih karyawan, rekening, lalu unggah bukti transfer.
   Setiap gaji yang dibayar menjadi uang keluar "Salaries" di Finance dan muncul di halaman My Salary karyawan. */
export default function PayPage({ data, preselect }: { data: HrData; preselect: string[] | "all" }) {
  const { send, busy } = useApi();
  const fileRef = useRef<HTMLInputElement>(null);
  const rows = useMemo(() => data.employees.filter((e) => e.status === "active").map((e) => payrollOf(e, data.leaves, data)), [data]);
  const unpaid = rows.filter((r) => !data.payrollPaid[r.employee.id] && r.net > 0);
  const [picked, setPicked] = useState<string[]>(preselect === "all" ? unpaid.map((r) => r.employee.id) : preselect.filter((id) => unpaid.some((r) => r.employee.id === id)));
  const bank = data.payAccounts.find((a) => a.type === "bank") ?? data.payAccounts[0];
  const [accountId, setAccountId] = useState(bank?.id ?? "");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [proof, setProof] = useState<{ name: string; data: string } | null>(null);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<{ count: number; amount: number } | null>(null);

  const total = unpaid.filter((r) => picked.includes(r.employee.id)).reduce((s, r) => s + r.net, 0);
  const allOn = unpaid.length > 0 && picked.length === unpaid.length;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  async function pickFile(f?: File) {
    if (!f) return;
    try {
      setProof({ name: f.name, data: await fileToDataUrl(f) });
      setError(undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Can’t use this file.");
    }
  }

  async function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (busy) return;
    if (picked.length === 0) return setError("Choose at least one employee.");
    if (!accountId) return setError("Choose the account the money is paid from.");
    const res = await send<{ count: number; amount: number }>("POST", "hr/payroll/pay", {
      employeeIds: picked,
      accountId,
      reference: reference.trim(),
      note: note.trim(),
      ...(proof ? { proof } : {}),
    });
    if (!res.ok) return setError(res.message);
    setDone(res.data);
    window.scrollTo({ top: 0 });
  }

  const back = (
    <Link href="/dashboard/hr?tab=payroll" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-[color:var(--muted)] hover:text-[color:var(--ink)]">
      <Icon name="arrow" className="h-4 w-4 rotate-180" /> Back to payroll
    </Link>
  );

  if (done) {
    return (
      <div className="mx-auto max-w-2xl">
        <Reveal>
          <div className={card}>
            <span className="grid h-12 w-12 place-items-center rounded-full bg-[color:var(--accent)] text-[color:var(--on-accent)]">
              <Icon name="check" className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-2xl font-black tracking-tight">{done.count === 1 ? "1 salary sent" : `${done.count} salaries sent`}</h1>
            <p className="mt-1 text-sm text-[color:var(--muted)]">
              {idr(done.amount)} was recorded as money out (Salaries) in Finance. Each employee can now see it, with the payment proof, on their My Salary page.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/dashboard/hr?tab=payroll" className={btnPrimary}>Back to payroll</Link>
              <Link href="/dashboard/finance" className={btnGhost}>Open Finance</Link>
            </div>
          </div>
        </Reveal>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-[900px] gap-5">
      <Reveal>
        {back}
        <h1 className="text-2xl font-black tracking-tight sm:text-4xl">Pay salaries</h1>
        <span aria-hidden className="mt-3 block h-1.5 w-14 rounded-full bg-[color:var(--accent)]" />
        <p className="mt-3 max-w-xl text-[color:var(--muted)]">{data.period.label}. Choose who is being paid and attach the payment proof so employees can see their salary has been sent.</p>
      </Reveal>

      <Reveal delay={60}>
        <section className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-black">Employees to pay</h2>
            {unpaid.length > 0 && (
              <button type="button" onClick={() => setPicked(allOn ? [] : unpaid.map((r) => r.employee.id))} className="rounded-full border border-[color:var(--ink)]/15 px-3.5 py-1.5 text-xs font-bold hover:bg-[color:var(--accent)]/30">
                {allOn ? "Clear all" : "Select all"}
              </button>
            )}
          </div>
          {unpaid.length === 0 ? (
            <p className="mt-4 rounded-xl bg-[color:var(--ink)]/[0.05] px-4 py-6 text-center text-sm font-semibold">Everyone has been paid for {data.period.label}.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[color:var(--ink)]/10">
              {unpaid.map((r) => (
                <li key={r.employee.id}>
                  <label className="flex cursor-pointer items-center gap-3 py-3">
                    <input type="checkbox" checked={picked.includes(r.employee.id)} onChange={() => toggle(r.employee.id)} className="h-4 w-4 accent-[color:var(--brand)]" />
                    <Avatar name={r.employee.name} photo={r.employee.photo} size={36} />
                    <span className="min-w-0 flex-1 leading-tight">
                      <b className="block truncate text-sm">{r.employee.name}</b>
                      <span className="text-xs text-[color:var(--muted)]">{r.employee.position}</span>
                    </span>
                    <b className="shrink-0 text-sm tabular-nums">{idr(r.net)}</b>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 flex items-center justify-between rounded-xl bg-[color:var(--ink)]/[0.05] px-4 py-3 text-sm font-black">
            Total ({picked.length} selected)
            <span className="tabular-nums">{idr(total)}</span>
          </p>
        </section>
      </Reveal>

      <Reveal delay={100}>
        <section className={card}>
          <h2 className="text-lg font-black">Payment details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field id="pay-account" label="Pay from">
              <select id="pay-account" value={accountId} onChange={(e) => setAccountId(e.target.value)} className={`${fieldCls()} cursor-pointer`}>
                {data.payAccounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </Field>
            <Field id="pay-ref" label="Transfer reference (optional)">
              <input id="pay-ref" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. TRF-2611-0042" className={fieldCls()} />
            </Field>
          </div>
          <div className="mt-4">
            <Field id="pay-note" label="Note for the employee (optional)">
              <input id="pay-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Salary November 2026" className={fieldCls()} />
            </Field>
          </div>
          <div className="mt-4">
            <p className="mb-1.5 text-sm font-bold">Proof of payment</p>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" aria-label="Choose the proof of payment" onChange={(e) => { void pickFile(e.target.files?.[0]); e.target.value = ""; }} />
            {proof ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[color:var(--ink)]/10 p-3">
                {proof.data.startsWith("data:image") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={proof.data} alt="Payment proof preview" className="h-20 w-20 rounded-lg object-cover" />
                ) : (
                  <span className="grid h-20 w-20 place-items-center rounded-lg bg-[color:var(--ink)]/[0.06] text-xs font-black">PDF</span>
                )}
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{proof.name}</span>
                <button type="button" onClick={() => setProof(null)} className="rounded-full px-3 py-1.5 text-xs font-bold text-[#9f2a20] hover:bg-[#c8362b]/10">Remove</button>
              </div>
            ) : (
              <button type="button" onClick={() => fileRef.current?.click()} className="w-full rounded-xl border-2 border-dashed border-[color:var(--ink)]/20 px-4 py-6 text-sm font-semibold text-[color:var(--muted)] hover:bg-[color:var(--ink)]/[0.03]">
                Upload the transfer receipt (image or PDF, max 2 MB)
              </button>
            )}
            <p className="mt-1 text-xs text-[color:var(--muted)]">The same proof is attached to every salary in this payment. Employees can open it from My Salary.</p>
          </div>
        </section>
      </Reveal>

      {error && <p role="alert" className="rounded-xl bg-[#c8362b]/10 px-4 py-2.5 text-sm font-semibold text-[#9f2a20]">{error}</p>}
      <div className="flex flex-wrap justify-end gap-3">
        <Link href="/dashboard/hr?tab=payroll" className={btnGhost}>Cancel</Link>
        <button type="submit" disabled={busy || picked.length === 0} className={`${btnPrimary} disabled:pointer-events-none disabled:opacity-50`}>
          Confirm payment · {idr(total)}
        </button>
      </div>
      <p className="-mt-2 text-right text-xs text-[color:var(--muted)]">Payments can’t be undone from here, so check the list before confirming.</p>
    </form>
  );
}
