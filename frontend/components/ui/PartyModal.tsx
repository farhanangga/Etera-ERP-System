"use client";

import { useState } from "react";
import Modal, { Field, btnGhost, btnPrimary, fieldCls } from "@/components/ui/Modal";

export type PartyPayload = { name: string; phone: string; city: string; termDays: number; leadDays?: number };

/** Form tambah pelanggan atau supplier (satu komponen untuk keduanya) */
export default function PartyModal({
  kind,
  busy,
  onClose,
  onSubmit,
}: {
  kind: "customer" | "supplier";
  busy?: boolean;
  onClose: () => void;
  onSubmit: (payload: PartyPayload) => void;
}) {
  const isCustomer = kind === "customer";
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [termDays, setTermDays] = useState(isCustomer ? "14" : "14");
  const [leadDays, setLeadDays] = useState("3");
  const [error, setError] = useState<string>();

  function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    const terms = Number(termDays);
    const lead = Number(leadDays);
    if (!name.trim()) return setError(`Enter the ${kind}’s name.`);
    if (phone.trim() && !/^\+?[\d\s()-]{6,20}$/.test(phone.trim())) return setError("Enter a valid phone number.");
    if (!Number.isInteger(terms) || terms < (isCustomer ? 1 : 0) || terms > 180) return setError(`Payment terms must be ${isCustomer ? "1" : "0"} to 180 days.`);
    if (!isCustomer && (!Number.isInteger(lead) || lead < 0 || lead > 90)) return setError("Delivery time must be 0 to 90 days.");
    setError(undefined);
    onSubmit({ name: name.trim(), phone: phone.trim(), city: city.trim(), termDays: terms, ...(isCustomer ? {} : { leadDays: lead }) });
  }

  return (
    <Modal title={isCustomer ? "Add customer" : "Add supplier"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field id="pt-name" label={isCustomer ? "Customer name" : "Supplier name"}>
          <input id="pt-name" value={name} onChange={(e) => setName(e.target.value)} className={fieldCls()} autoFocus />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="pt-phone" label="Phone (optional)">
            <input id="pt-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" className={fieldCls()} />
          </Field>
          <Field id="pt-city" label="City (optional)">
            <input id="pt-city" value={city} onChange={(e) => setCity(e.target.value)} className={fieldCls()} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="pt-terms" label="Payment terms (days)" hint={isCustomer ? "How long they have to pay an invoice" : "0 = pay on delivery"}>
            <input id="pt-terms" type="number" min={isCustomer ? 1 : 0} max={180} value={termDays} onChange={(e) => setTermDays(e.target.value)} className={fieldCls()} />
          </Field>
          {!isCustomer && (
            <Field id="pt-lead" label="Delivery time (days)">
              <input id="pt-lead" type="number" min={0} max={90} value={leadDays} onChange={(e) => setLeadDays(e.target.value)} className={fieldCls()} />
            </Field>
          )}
        </div>
        {error && (
          <p role="alert" className="rounded-xl bg-[#c8362b]/10 px-4 py-2.5 text-sm font-semibold text-[#9f2a20]">
            {error}
          </p>
        )}
        <div className="mt-1 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} className={btnGhost}>
            Cancel
          </button>
          <button type="submit" disabled={busy} className={btnPrimary}>
            {isCustomer ? "Add customer" : "Add supplier"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
