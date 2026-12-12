"use client";

import { useState } from "react";
import Modal, { btnGhost, btnPrimary } from "@/components/ui/Modal";
import PasswordField, { passwordProblem } from "./PasswordField";

/* Owner/Admin menentukan password baru untuk akun karyawan (mis. lupa password) */
export default function ResetPasswordModal({ name, email, onClose, onSubmit }: { name: string; email: string; onClose: () => void; onSubmit: (password: string) => void }) {
  const [pw, setPw] = useState("");
  const [error, setError] = useState<string>();
  function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    const bad = passwordProblem(pw);
    if (bad) return setError(bad);
    setError(undefined);
    onSubmit(pw);
  }
  return (
    <Modal title="Set a new password" onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <p className="text-sm text-[color:var(--muted)]">
          Choose a new password for <b className="text-[color:var(--ink)]">{name}</b> (<span className="break-all">{email}</span>). They can change it themselves later in Profile → Password. The email can’t be changed.
        </p>
        <PasswordField id="rp-pw" label="New password" value={pw} onChange={setPw} error={error} hint="At least 8 characters, with a letter and a number." />
        <div className="mt-1 flex justify-end gap-3">
          <button type="button" onClick={onClose} className={btnGhost}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary}>
            Set password
          </button>
        </div>
      </form>
    </Modal>
  );
}
