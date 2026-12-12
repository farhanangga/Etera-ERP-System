"use client";

import Chip from "@/components/ui/Chip";
import Reveal from "@/components/ui/Reveal";
import type { SalaryData, SalarySlip } from "@/components/tasks/types";

const idr = (n: number) => `Rp ${new Intl.NumberFormat("id-ID").format(Math.round(n))}`;
const fmtDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 text-sm">
      <dt className="text-[color:var(--muted)]">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/* Status gaji milik sendiri, untuk semua peran: sudah dikirim atau belum. */
export default function SalaryView({ data }: { data: SalaryData }) {
  const c = data.current;
  const paid = c.status === "paid";
  const slip = (s: SalarySlip) => (
    <dl className="divide-y divide-[color:var(--ink)]/10">
      <Row label="Gross (base + allowance)" value={idr(s.gross)} />
      <Row label="Social security" value={`− ${idr(s.social)}`} />
      {s.unpaidDays > 0 && <Row label={`Unpaid leave (${s.unpaidDays} day${s.unpaidDays === 1 ? "" : "s"})`} value={`− ${idr(s.unpaid)}`} />}
    </dl>
  );
  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <Reveal>
        <h1 className="text-2xl font-black tracking-tight sm:text-4xl">My salary</h1>
        <span aria-hidden className="mt-3 block h-1.5 w-14 rounded-full bg-[color:var(--accent)]" />
        <p className="mt-3 text-[color:var(--muted)]">{data.name}{data.position ? ` · ${data.position}` : ""}. See whether this month’s salary has been sent.</p>
      </Reveal>

      {!data.hasSalary ? (
        <Reveal delay={80}>
          <div className="rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-8 text-center shadow-sm">
            <p className="font-black">No salary on file yet</p>
            <p className="mt-1 text-sm text-[color:var(--muted)]">Ask your Owner, Admin, or HR to set up your salary.</p>
          </div>
        </Reveal>
      ) : (
        <Reveal delay={80}>
          <section className="rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-black">{c.label}</h2>
              <Chip tone={paid ? "brown" : "orange"}>{paid ? "Sent" : "Not sent yet"}</Chip>
            </div>
            <p className="mt-4 text-sm font-semibold text-[color:var(--muted)]">Take-home pay</p>
            <p className="text-3xl font-black tracking-tight tabular-nums">{idr(c.net)}</p>
            <p className="mt-2 text-sm text-[color:var(--muted)]">
              {paid ? `Sent on ${fmtDate(c.paidOn!)}${c.paidFrom ? ` from ${c.paidFrom}` : ""}.` : "Your salary for this month hasn’t been sent yet. It will show here as soon as Finance sends it."}
            </p>
            <div className="mt-4 border-t border-[color:var(--ink)]/10 pt-2">{slip(c)}</div>
          </section>
        </Reveal>
      )}

      {data.history.length > 0 && (
        <Reveal delay={140}>
          <section className="rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-black">Earlier months</h2>
            <ul className="mt-2 divide-y divide-[color:var(--ink)]/10">
              {data.history.map((h) => (
                <li key={h.month} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span>
                    <b>{h.label}</b>
                    <span className="block text-xs text-[color:var(--muted)]">Sent {h.paidOn ? fmtDate(h.paidOn) : ""}</span>
                  </span>
                  <b className="tabular-nums">{idr(h.net)}</b>
                </li>
              ))}
            </ul>
          </section>
        </Reveal>
      )}
    </div>
  );
}
