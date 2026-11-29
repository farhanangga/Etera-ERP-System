"use client";

import { useState } from "react";
import type { Role } from "@/components/dashboard/types";
import Modal, { Field, btnGhost, btnPrimary, fieldCls } from "@/components/ui/Modal";

export type InvitePayload = { name: string; email: string; role: Role };

type Props = {
  roles: Role[];
  roleInfo: Record<Role, { label: string; description: string }>;
  /** true = boleh mengundang sebagai Owner */
  canInviteOwner: boolean;
  existingEmails: string[];
  onClose: () => void;
  onSubmit: (payload: InvitePayload) => void;
};

export default function InviteModal({ roles, roleInfo, canInviteOwner, existingEmails, onClose, onSubmit }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("staff");
  const [error, setError] = useState<string>();

  function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    const mail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(mail)) return setError("Enter a valid email address.");
    if (existingEmails.includes(mail)) return setError("This email is already on your team.");
    setError(undefined);
    onSubmit({ name: name.trim(), email: mail, role });
  }

  return (
    <Modal title="Invite team member" onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="i-name" label="Name (optional)">
            <input id="i-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Maya Puspita" className={fieldCls()} />
          </Field>
          <Field id="i-email" label="Email">
            <input id="i-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" className={fieldCls(!!error)} />
          </Field>
        </div>

        <Field id="i-role" label="Role" hint={roleInfo[role].description}>
          <select id="i-role" value={role} onChange={(e) => setRole(e.target.value as Role)} className={`${fieldCls()} cursor-pointer`}>
            {roles.map((r) => (
              <option key={r} value={r} disabled={r === "owner" && !canInviteOwner}>
                {roleInfo[r].label}
                {r === "owner" && !canInviteOwner ? " (Owner only)" : ""}
              </option>
            ))}
          </select>
        </Field>

        {error && (
          <p role="alert" className="rounded-xl bg-[#c8362b]/10 px-4 py-2.5 text-sm font-semibold text-[#9f2a20]">
            {error}
          </p>
        )}

        <div className="mt-1 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} className={btnGhost}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary}>
            Send invite
          </button>
        </div>
      </form>
    </Modal>
  );
}
