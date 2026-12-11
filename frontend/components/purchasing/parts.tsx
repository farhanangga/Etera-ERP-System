"use client";

import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { btnGhost } from "@/components/ui/Modal";

/* Potongan UI daftar yang dipakai halaman Purchasing (gaya sama dengan Sales) */

export function Select({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 cursor-pointer appearance-none rounded-full border border-[color:var(--ink)]/10 bg-[color:var(--surface)] pl-4 pr-9 text-sm font-semibold outline-none transition hover:border-[color:var(--ink)]/30 focus:border-[color:var(--accent)] focus:ring-4 focus:ring-[color:var(--accent)]/25"
      >
        {children}
      </select>
      <Icon name="chevron" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2" />
    </label>
  );
}

export function SearchBox({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="group relative w-full sm:w-72">
      <span className="sr-only">{label}</span>
      <Icon
        name="search"
        className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[color:var(--muted)] transition-colors group-focus-within:text-[color:var(--accent-strong)]"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-full border border-[color:var(--ink)]/10 bg-[color:var(--surface)] pl-11 pr-4 text-sm outline-none transition placeholder:text-[color:var(--muted)]/60 focus:border-[color:var(--accent)] focus:ring-4 focus:ring-[color:var(--accent)]/25"
      />
    </label>
  );
}

export function Kpi({ icon, label, value, note }: { icon: IconName; label: string; value: string; note: string }) {
  return (
    <div className="group h-full rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[color:var(--accent)] hover:shadow-[0_18px_40px_-22px_rgba(255,157,102,.9)]">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-[color:var(--accent)]/25 transition-colors duration-300 group-hover:bg-[color:var(--accent)]">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <p className="mt-4 text-sm font-semibold text-[color:var(--muted)]">{label}</p>
      <p className="mt-1 text-2xl font-black tracking-tight">{value}</p>
      <p className="mt-1 text-xs font-semibold text-[color:var(--muted)]">{note}</p>
    </div>
  );
}

/* Paging: [‹]  halaman sebelumnya · halaman sekarang · halaman setelahnya  …  halaman terakhir  [›]
   Dipakai semua tabel. Ukuran halaman 50 baris (dari backend). */
export function Pager({ page, size, total, onPage }: { page: number; size: number; total: number; onPage: (n: number) => void }) {
  if (total === 0) return null;
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(page, pages);
  const arrow =
    "grid h-9 w-9 place-items-center rounded-full border border-[color:var(--ink)]/15 transition-colors duration-200 hover:bg-[color:var(--accent)]/30 disabled:pointer-events-none disabled:opacity-40";
  const num = "h-9 min-w-9 rounded-full px-3 text-xs font-bold tabular-nums transition-colors duration-200 hover:bg-[color:var(--accent)]/30";
  const goto = (n: number, label?: string) => (
    <button key={n} type="button" onClick={() => onPage(n)} aria-label={label ?? `Page ${n}`} className={num}>
      {n}
    </button>
  );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--ink)]/10 px-4 py-3 text-sm sm:px-5">
      <p className="text-[color:var(--muted)]">
        Showing {(current - 1) * size + 1}–{Math.min(current * size, total)} of {total}
      </p>
      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-1.5">
          <button type="button" onClick={() => onPage(current - 1)} disabled={current === 1} aria-label="Previous page" className={arrow}>
            <Icon name="arrow" className="h-4 w-4 rotate-180" />
          </button>
          {current > 1 && goto(current - 1, "Previous page")}
          <span aria-current="page" className="grid h-9 min-w-9 place-items-center rounded-full bg-[color:var(--brand)] px-3 text-xs font-bold tabular-nums text-white">
            {current}
          </span>
          {current < pages && goto(current + 1, "Next page")}
          {pages - current > 2 && <span aria-hidden className="px-1 text-[color:var(--muted)]">…</span>}
          {pages - current > 1 && goto(pages, "Last page")}
          <button type="button" onClick={() => onPage(current + 1)} disabled={current === pages} aria-label="Next page" className={arrow}>
            <Icon name="arrow" className="h-4 w-4" />
          </button>
        </nav>
      )}
    </div>
  );
}

export function Empty({ title, text, onClear }: { title: string; text: string; onClear?: () => void }) {
  return (
    <div className="px-5 py-14 text-center">
      <p className="font-black">{title}</p>
      <p className="mt-1 text-sm text-[color:var(--muted)]">{text}</p>
      {onClear && (
        <button type="button" onClick={onClear} className={`${btnGhost} mt-4`}>
          Clear filters
        </button>
      )}
    </div>
  );
}
