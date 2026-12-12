"use client";

import { useState } from "react";
import Modal, { btnPrimary } from "@/components/ui/Modal";

export type Credentials = { name: string; email: string; password: string; kind: "created" | "reset" };

/* Ditampilkan SEKALI setelah akun dibuat atau password direset. Server tidak menyimpan teks
   password ini di tempat yang bisa dibaca lagi, jadi pastikan disalin dan diberikan ke karyawan. */
export default function CredentialsDialog({ creds, onClose }: { creds: Credentials; onClose: () => void }) {
  const [copied, setCopied] = useState<string>();
  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(undefined), 1600);
    } catch {
      // clipboard tidak tersedia: pengguna bisa menyalin manual
    }
  }
  const row = (label: string, value: string) => (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[color:var(--ink)]/12 bg-[color:var(--line-soft)] px-4 py-3">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wide text-[color:var(--muted)]">{label}</p>
        <p className="break-all font-mono text-sm font-bold">{value}</p>
      </div>
      <button type="button" onClick={() => copy(label, value)} className="shrink-0 rounded-full border border-[color:var(--ink)]/15 px-3.5 py-1.5 text-xs font-bold transition-colors duration-200 hover:bg-[color:var(--accent)]/30">
        {copied === label ? "Copied" : "Copy"}
      </button>
    </div>
  );
  return (
    <Modal title={creds.kind === "created" ? "Account created" : "Password reset"} onClose={onClose}>
      <div className="grid gap-3">
        <p className="text-sm text-[color:var(--muted)]">
          {creds.kind === "created" ? `${creds.name} can now sign in with the details below.` : `${creds.name}’s password was changed.`} <b className="text-[color:var(--ink)]">The password is shown only now.</b> Share it privately. They can change the password in Profile → Password, but the email can’t be changed.
        </p>
        {row("Login email", creds.email)}
        {row("Password", creds.password)}
        <div className="mt-1 flex justify-end">
          <button type="button" onClick={onClose} className={btnPrimary}>
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
