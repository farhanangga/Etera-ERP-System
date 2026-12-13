import Link from "next/link";
import Chip from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import Reveal from "@/components/ui/Reveal";
import type { SalaryDetail } from "@/components/tasks/types";
import { fmtDate, idr } from "./format";

const card = "rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-5 shadow-sm sm:p-6";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
      <dt className="text-[color:var(--muted)]">{label}</dt>
      <dd className="text-right font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/* Rincian gaji satu bulan + bukti pembayaran (bila sudah dikirim). */
export default function SalaryDetailView({ detail }: { detail: SalaryDetail }) {
  const s = detail.slip;
  const paid = s.status === "paid";
  const proof = detail.proof;
  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <Reveal>
        <Link href="/dashboard/salary" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-[color:var(--muted)] hover:text-[color:var(--ink)]">
          <Icon name="arrow" className="h-4 w-4 rotate-180" /> Back to my salary
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-black tracking-tight sm:text-4xl">{s.label}</h1>
          <Chip tone={paid ? "brown" : "orange"}>{paid ? "Sent" : "Not sent yet"}</Chip>
        </div>
        <span aria-hidden className="mt-3 block h-1.5 w-14 rounded-full bg-[color:var(--accent)]" />
      </Reveal>

      <Reveal delay={60}>
        <section className={card}>
          <p className="text-sm font-semibold text-[color:var(--muted)]">Take-home pay</p>
          <p className="text-3xl font-black tracking-tight tabular-nums">{idr(s.net)}</p>
          <dl className="mt-4 divide-y divide-[color:var(--ink)]/10 border-t border-[color:var(--ink)]/10">
            <Row label="Gross (base + allowance)" value={idr(s.gross)} />
            <Row label="Social security" value={`− ${idr(s.social)}`} />
            {s.unpaidDays > 0 && <Row label={`Unpaid leave (${s.unpaidDays} day${s.unpaidDays === 1 ? "" : "s"})`} value={`− ${idr(s.unpaid)}`} />}
          </dl>
        </section>
      </Reveal>

      <Reveal delay={100}>
        <section className={card}>
          <h2 className="text-lg font-black">Payment</h2>
          {!paid ? (
            <p className="mt-2 text-sm text-[color:var(--muted)]">This salary hasn’t been sent yet. The date, reference, and payment proof will appear here once it is paid.</p>
          ) : (
            <>
              <dl className="mt-2 divide-y divide-[color:var(--ink)]/10">
                <Row label="Sent on" value={s.paidOn ? fmtDate(s.paidOn) : "–"} />
                {s.paidFrom && <Row label="Paid from" value={s.paidFrom} />}
                {s.reference && <Row label="Reference" value={s.reference} />}
                {s.paidBy && <Row label="Sent by" value={s.paidBy} />}
                {s.note && <Row label="Note" value={s.note} />}
              </dl>
              <div className="mt-4">
                <p className="mb-2 text-sm font-bold">Proof of payment</p>
                {proof ? (
                  proof.type === "application/pdf" ? (
                    <a href={proof.data} download={proof.name} className="inline-flex items-center gap-2 rounded-full bg-[color:var(--brand)] px-4 py-2 text-sm font-bold text-white">
                      Download {proof.name}
                    </a>
                  ) : (
                    <a href={proof.data} target="_blank" rel="noreferrer" title="Open full size">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={proof.data} alt="Proof of payment" className="max-h-[420px] w-auto max-w-full rounded-xl border border-[color:var(--ink)]/10 object-contain" />
                    </a>
                  )
                ) : (
                  <p className="text-sm text-[color:var(--muted)]">No proof file was attached to this payment.</p>
                )}
              </div>
            </>
          )}
        </section>
      </Reveal>
    </div>
  );
}
