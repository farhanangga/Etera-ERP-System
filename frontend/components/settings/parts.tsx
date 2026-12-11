"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useApp } from "@/components/dashboard/app-context";
import type { Permission } from "@/components/dashboard/types";
import { Icon } from "@/components/ui/Icon";
import { btnGhost, btnPrimary } from "@/components/ui/Modal";
import Reveal from "@/components/ui/Reveal";

/* Potongan UI yang dipakai bersama semua halaman Settings */

export const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function Card({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className="rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-black tracking-tight">{title}</h2>
      {text && <p className="mt-1 text-sm text-[color:var(--muted)]">{text}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e7be0] ${checked ? "bg-[color:var(--brand)]" : "bg-[color:var(--ink)]/20"}`}
    >
      <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-[color:var(--surface)] shadow transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

export function ErrorNote({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl bg-[#c8362b]/10 px-4 py-2.5 text-sm font-semibold text-[#9f2a20]">
      {children}
    </p>
  );
}

export function SaveBar({ dirty, onReset }: { dirty: boolean; onReset: () => void }) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[color:var(--ink)]/10 pt-5">
      <span className="mr-auto text-xs font-semibold text-[color:var(--muted)]">{dirty ? "You have unsaved changes." : "All changes saved."}</span>
      <button type="button" onClick={onReset} disabled={!dirty} className={`${btnGhost} disabled:pointer-events-none disabled:opacity-50`}>
        Discard
      </button>
      <button type="submit" disabled={!dirty} className={btnPrimary}>
        Save changes
      </button>
    </div>
  );
}

/** Pesan singkat di bawah layar (hilang sendiri setelah 2,6 detik) */
export function useToast() {
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  return { toast, setToast };
}

export function Toast({ message }: { message: string | null }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-full bg-[color:var(--brand)] px-5 py-3 text-sm font-semibold text-white shadow-xl transition-all duration-300 ${
        message ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <span className="grid h-5 w-5 place-items-center rounded-full bg-[color:var(--accent)] text-[color:var(--on-accent)]">
        <Icon name="check" className="h-3 w-3" />
      </span>
      {message}
    </div>
  );
}

/** Judul halaman. Halaman anak diberi tautan kembali ke daftar Settings. */
export function PageHeader({ title, text, back = true }: { title: string; text: string; back?: boolean }) {
  return (
    <Reveal>
      {back && (
        <Link href="/dashboard/settings" className="group inline-flex items-center gap-1.5 text-[13px] font-semibold text-[color:var(--muted)] transition-colors hover:text-[color:var(--ink)]">
          <Icon name="arrow" className="h-4 w-4 rotate-180 transition-transform duration-300 group-hover:-translate-x-1" />
          Settings
        </Link>
      )}
      <h1 className={`${back ? "mt-3" : ""} text-2xl font-black tracking-tight sm:text-4xl`}>{title}</h1>
      <span aria-hidden className="mt-3 block h-1.5 w-14 rounded-full bg-[color:var(--accent)] text-[color:var(--on-accent)]" />
      <p className="mt-3 max-w-xl text-[color:var(--muted)]">{text}</p>
    </Reveal>
  );
}

export function NoAccess({ what }: { what: string }) {
  const { role, roleInfo } = useApp();
  return (
    <div className="mx-auto max-w-xl pt-10">
      <Reveal variant="scale">
        <div className="rounded-[28px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-8 text-center shadow-sm">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[color:var(--accent)]/25">
            <Icon name="shield" className="h-7 w-7" />
          </span>
          <h1 className="mt-5 text-2xl font-black tracking-tight">No access to {what}</h1>
          <p className="mt-2 text-[color:var(--muted)]">The {roleInfo[role].label} role can’t open this page. Ask an Owner or Admin if you need access.</p>
          <Link href="/dashboard/main" className={`${btnPrimary} mt-6`}>
            Back to dashboard
          </Link>
        </div>
      </Reveal>
    </div>
  );
}

/** Kerangka halaman anak Settings: cek izin, judul, lalu isi halaman */
export function SettingsPage({ title, text, perm, children }: { title: string; text: string; perm: Permission; children: ReactNode }) {
  const { can } = useApp();
  if (!can(perm)) return <NoAccess what={title} />;
  return (
    <div className="mx-auto grid max-w-[1320px] gap-5">
      <PageHeader title={title} text={text} />
      <Reveal delay={120}>{children}</Reveal>
    </div>
  );
}
