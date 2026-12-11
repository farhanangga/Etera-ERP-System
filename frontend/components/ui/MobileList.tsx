import type { ReactNode } from "react";

/**
 * Pengganti tabel untuk layar kecil.
 *
 * Pola pemakaian: tabel diberi `hidden lg:table`, lalu <MobileList> diletakkan
 * di dalam wrapper yang sama. Di bawah breakpoint `lg` tabel disembunyikan dan
 * list ini yang tampil, jadi tidak ada scroll horizontal.
 */

/**
 * `from` = breakpoint tempat tabel mulai tampil (list disembunyikan).
 * - "lg" (default): tabel di halaman dashboard, karena sidebar memakan ruang di >= lg
 * - "sm": tabel di dalam modal (lebar maksimal 672px)
 * Pasangkan dengan `hidden lg:table` / `hidden sm:table` pada <table>.
 */
const hideFrom = { sm: "sm:hidden", lg: "lg:hidden" } as const;

export function MobileList({ children, label, from = "lg" }: { children: ReactNode; label?: string; from?: keyof typeof hideFrom }) {
  return (
    <ul aria-label={label} className={`divide-y divide-[color:var(--ink)]/10 ${hideFrom[from]}`}>
      {children}
    </ul>
  );
}

export function MobileItem({ children, onClick, className = "" }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <li className={`px-4 py-4 transition-colors duration-200 sm:px-5 ${onClick ? "cursor-pointer active:bg-[color:var(--accent)]/10" : ""} ${className}`} onClick={onClick}>
      {children}
    </li>
  );
}

/** Baris atas item: info utama di kiri, nilai/aksi di kanan. */
export function MobileHead({ title, subtitle, aside }: { title: ReactNode; subtitle?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <b className="block break-words font-bold leading-snug">{title}</b>
        {subtitle && <span className="mt-0.5 block break-words text-xs text-[color:var(--muted)]">{subtitle}</span>}
      </div>
      {aside && <div className="shrink-0 text-right">{aside}</div>}
    </div>
  );
}

/** Sekumpulan chip/badge yang boleh turun baris. */
export function MobileChips({ children }: { children: ReactNode }) {
  return <div className="mt-2.5 flex flex-wrap items-center gap-1.5">{children}</div>;
}

/** Grid label/nilai dua kolom. */
export function MobileFields({ children }: { children: ReactNode }) {
  return <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">{children}</dl>;
}

export function MobileField({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`min-w-0 ${wide ? "col-span-2" : ""}`}>
      <dt className="text-[11px] font-bold uppercase tracking-wider text-[color:var(--muted)]">{label}</dt>
      <dd className="mt-0.5 break-words">{children}</dd>
    </div>
  );
}

/** Baris aksi (tombol) di bagian bawah item. */
export function MobileActions({ children }: { children: ReactNode }) {
  return <div className="mt-3 flex flex-wrap items-center justify-end gap-2">{children}</div>;
}
