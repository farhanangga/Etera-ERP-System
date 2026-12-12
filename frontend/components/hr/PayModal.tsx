"use client";

import { useState } from "react";
import Modal, { Field, btnGhost, btnPrimary, fieldCls } from "@/components/ui/Modal";
import { idr } from "./helpers";

type Props = {
  month: string; // label bulan, mis. "November 2026"
  people: { id: string; name: string; net: number }[];
  accounts: { id: string; name: string; type: string }[];
  onClose: () => void;
  onSubmit: (accountId: string) => void;
  busy?: boolean;
};

/* Konfirmasi pembayaran gaji: pilih rekening/kas sumbernya. Setiap gaji yang dibayar otomatis menjadi
   uang keluar "Salaries" di Finance, dan karyawannya melihat status "Paid" di halaman My Salary. */
export default function PayModal({ month, people, accounts, onClose, onSubmit, busy }: Props) {
  const bank = accounts.find((a) => a.type === "bank") ?? accounts[0];
  const [accountId, setAccountId] = useState(bank?.id ?? "");
  const total = people.reduce((s, p) => s + p.net, 0);
  return (
    <Modal title={people.length === 1 ? `Pay ${people[0]!.name}` : `Pay ${people.length} salaries`} onClose={onClose}>
      <div className="grid gap-4">
        <p className="text-sm text-[color:var(--muted)]">
          {month} salary. This is recorded as money out (Salaries) in Finance, and each employee will see their salary as sent.
        </p>
        <ul className="max-h-48 divide-y divide-[color:var(--ink)]/10 overflow-y-auto rounded-xl border border-[color:var(--ink)]/10 text-sm">
          {people.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="truncate font-semibold">{p.name}</span>
              <span className="shrink-0 font-black tabular-nums">{idr(p.net)}</span>
            </li>
          ))}
        </ul>
        <p className="flex items-center justify-between rounded-xl bg-[color:var(--ink)]/[0.05] px-4 py-3 text-sm font-black">
          Total
          <span className="tabular-nums">{idr(total)}</span>
        </p>
        <Field id="pay-account" label="Pay from">
          <select id="pay-account" value={accountId} onChange={(e) => setAccountId(e.target.value)} className={`${fieldCls()} cursor-pointer`}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="mt-1 flex justify-end gap-3">
          <button type="button" onClick={onClose} className={btnGhost}>
            Cancel
          </button>
          <button type="button" disabled={!accountId || busy} onClick={() => onSubmit(accountId)} className={btnPrimary}>
            Confirm payment
          </button>
        </div>
      </div>
    </Modal>
  );
}
