"use client";

import Link from "next/link";
import Chip from "@/components/ui/Chip";
import Reveal from "@/components/ui/Reveal";
import type { SalaryData } from "@/components/tasks/types";

import { fmtDate, idr } from "./format";
const card = "rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-5 shadow-sm sm:p-6";

/* Gaji milik sendiri untuk semua peran: tabel bulanan (sudah dikirim atau belum) dan link ke bukti pembayaran. */
export default function SalaryView({ data }: { data: SalaryData }) {
  const c = data.current;
  const paid = c.status === "paid";
  const link = "rounded-full border border-[color:var(--ink)]/15 px-3.5 py-1.5 text-xs font-bold transition-colors duration-200 hover:bg-[color:var(--accent)]/30";
  return (
    <div className="mx-auto grid max-w-4xl gap-5">
      <Reveal>
        <h1 className="text-2xl font-black tracking-tight sm:text-4xl">My salary</h1>
        <span aria-hidden className="mt-3 block h-1.5 w-14 rounded-full bg-[color:var(--accent)]" />
        <p className="mt-3 text-[color:var(--muted)]">{data.name}{data.position ? ` · ${data.position}` : ""}. See whether each month’s salary has been sent, and open the payment proof.</p>
      </Reveal>

      {!data.hasSalary ? (
        <Reveal delay={80}>
          <div className={`${card} text-center`}>
            <p className="font-black">No salary on file yet</p>
            <p className="mt-1 text-sm text-[color:var(--muted)]">Ask your Owner or Admin to set up your salary.</p>
          </div>
        </Reveal>
      ) : (
        <>
          <Reveal delay={60}>
            <section className={`${card} flex flex-wrap items-center justify-between gap-4`}>
              <div>
                <p className="text-sm font-semibold text-[color:var(--muted)]">{c.label} · take-home pay</p>
                <p className="text-3xl font-black tracking-tight tabular-nums">{idr(c.net)}</p>
                <p className="mt-1 text-sm text-[color:var(--muted)]">{paid ? `Sent on ${fmtDate(c.paidOn!)}${c.paidFrom ? ` from ${c.paidFrom}` : ""}.` : "Not sent yet. It shows here as soon as it is paid."}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <Chip tone={paid ? "brown" : "orange"}>{paid ? "Sent" : "Not sent yet"}</Chip>
                <Link href={`/dashboard/salary/${c.month}`} className={link}>View details</Link>
              </div>
            </section>
          </Reveal>

          <Reveal delay={120}>
            <section className={card}>
              <h2 className="text-lg font-black">Monthly salary</h2>
              {/* tabel (layar lebar) */}
              <div className="mt-3 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[color:var(--ink)]/10 text-xs font-bold uppercase tracking-wider text-[color:var(--muted)]">
                      <th className="py-2.5 pr-3">Month</th>
                      <th className="px-3 py-2.5 text-right">Take-home</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Sent on</th>
                      <th className="px-3 py-2.5">Proof</th>
                      <th className="py-2.5 pl-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[color:var(--ink)]/10">
                    {data.months.map((m) => (
                      <tr key={m.month}>
                        <td className="py-3 pr-3 font-bold">{m.label}</td>
                        <td className="px-3 py-3 text-right font-black tabular-nums">{idr(m.net)}</td>
                        <td className="px-3 py-3"><Chip tone={m.status === "paid" ? "brown" : "orange"}>{m.status === "paid" ? "Sent" : "Not sent yet"}</Chip></td>
                        <td className="px-3 py-3 text-[color:var(--muted)]">{m.paidOn ? fmtDate(m.paidOn) : "–"}</td>
                        <td className="px-3 py-3 text-[color:var(--muted)]">{m.hasProof ? "Attached" : "–"}</td>
                        <td className="py-3 pl-3 text-right"><Link href={`/dashboard/salary/${m.month}`} className={link}>Details</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* kartu (ponsel) */}
              <ul className="mt-2 divide-y divide-[color:var(--ink)]/10 md:hidden">
                {data.months.map((m) => (
                  <li key={m.month} className="flex items-center justify-between gap-3 py-3">
                    <span className="min-w-0">
                      <b className="block text-sm">{m.label}</b>
                      <span className="text-xs text-[color:var(--muted)]">{m.paidOn ? `Sent ${fmtDate(m.paidOn)}` : "Not sent yet"}{m.hasProof ? " · proof attached" : ""}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1.5">
                      <b className="text-sm tabular-nums">{idr(m.net)}</b>
                      <Link href={`/dashboard/salary/${m.month}`} className={link}>Details</Link>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>
        </>
      )}
    </div>
  );
}
