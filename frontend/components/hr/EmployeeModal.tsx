"use client";

import { useState } from "react";
import Modal, { Field, btnGhost, btnPrimary, fieldCls } from "@/components/ui/Modal";
import PasswordField, { passwordProblem } from "./PasswordField";
import type { EmpStatus, Employee } from "./types";

type RoleId = string;

/** Yang dikirim ke server. Email dan ID karyawan dibuat otomatis oleh server, bukan diisi di sini. */
export type EmployeePayload = Omit<Employee, "id" | "email" | "role" | "department"> & { role?: RoleId; password?: string };

type Props = {
  /** kosong = karyawan baru (sekaligus membuat akun login) */
  employee?: Employee;
  today: string;
  /** true = boleh mengisi gaji (izin hr:payroll) */
  canSalary: boolean;
  /** peran yang boleh dipilih untuk akun karyawan baru, beserta penjelasannya */
  roles: { id: RoleId; label: string; description: string }[];
  /** nama perusahaan tanpa spasi, untuk pratinjau alamat email */
  emailDomain: string;
  /** true = boleh mengatur password akun ini */
  canReset: boolean;
  onResetPassword?: () => void;
  onClose: () => void;
  onSubmit: (payload: EmployeePayload) => void;
};

export default function EmployeeModal({ employee, today, canSalary, roles, emailDomain, canReset, onResetPassword, onClose, onSubmit }: Props) {
  const [name, setName] = useState(employee?.name ?? "");
  const [position, setPosition] = useState(employee?.position ?? "");
  const [status, setStatus] = useState<EmpStatus>(employee?.status ?? "active");
  const [phone, setPhone] = useState(employee?.phone ?? "");
  const [joined, setJoined] = useState(employee?.joined ?? today);
  const [role, setRole] = useState<RoleId>(roles.find((r) => r.id === "staff") ? "staff" : (roles[0]?.id ?? "staff"));
  const [base, setBase] = useState(String(employee?.baseSalary ?? ""));
  const [allowance, setAllowance] = useState(String(employee?.allowance ?? ""));
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();

  const first = name.trim().split(/\s+/)[0]?.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "") || "name";
  const [y, m, d] = joined.split("-");
  const previewId = joined ? `${d}${m}${(y ?? "").slice(2)}····` : "······";
  const picked = roles.find((r) => r.id === role);

  function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!name.trim()) return setError("Enter the employee’s name.");
    if (!position.trim()) return setError("Enter a job title.");
    if (!joined) return setError("Pick the join date.");
    if (!employee) {
      const bad = passwordProblem(password);
      if (bad) return setError(bad);
    }
    const b = Number(base || 0);
    const a = Number(allowance || 0);
    if (canSalary && (!Number.isFinite(b) || b < 0 || !Number.isFinite(a) || a < 0)) return setError("Salary and allowance can’t be negative.");
    setError(undefined);
    onSubmit({
      name: name.trim(),
      position: position.trim(),
      status,
      phone: phone.trim(),
      joined,
      baseSalary: canSalary ? Math.round(b) : (employee?.baseSalary ?? 0),
      allowance: canSalary ? Math.round(a) : (employee?.allowance ?? 0),
      ...(employee ? {} : { role, password }),
    });
  }

  return (
    <Modal title={employee ? "Edit employee" : "Add employee"} size="lg" onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="e-name" label="Full name">
            <input id="e-name" value={name} onChange={(e) => setName(e.target.value)} className={fieldCls(!!error && !name.trim())} />
          </Field>
          <Field id="e-position" label="Job title">
            <input id="e-position" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="e.g. Sales Executive" className={fieldCls(!!error && !position.trim())} />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="e-joined" label="Join date">
            <input id="e-joined" type="date" value={joined} onChange={(e) => setJoined(e.target.value)} disabled={!!employee} className={`${fieldCls()} disabled:opacity-60`} />
          </Field>
          <Field id="e-status" label="Account status" hint={status === "inactive" ? "Deactivated: this person can’t sign in." : undefined}>
            <select id="e-status" value={status} onChange={(e) => setStatus(e.target.value as EmpStatus)} className={`${fieldCls()} cursor-pointer`}>
              <option value="active">Active</option>
              <option value="inactive">Inactive (deactivate account)</option>
            </select>
          </Field>
        </div>

        <Field id="e-phone" label="Phone (optional)">
          <input id="e-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="0812-0000-0000" className={fieldCls()} />
        </Field>

        {canSalary ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="e-base" label="Base salary (Rp per month)">
              <input id="e-base" type="number" min={0} inputMode="numeric" value={base} onChange={(e) => setBase(e.target.value)} className={fieldCls()} />
            </Field>
            <Field id="e-allow" label="Fixed allowance (Rp per month)">
              <input id="e-allow" type="number" min={0} inputMode="numeric" value={allowance} onChange={(e) => setAllowance(e.target.value)} className={fieldCls()} />
            </Field>
          </div>
        ) : (
          <p className="rounded-xl bg-[color:var(--accent)]/15 px-4 py-2.5 text-xs font-semibold text-[color:var(--muted)]">Salary is set by someone with payroll access. {employee ? "It stays as it is." : "This employee starts with no salary on file."}</p>
        )}

        {/* akun login */}
        <div className="grid gap-3 rounded-2xl border border-[color:var(--ink)]/12 bg-[color:var(--line-soft)] p-4">
          <p className="text-sm font-extrabold">Login account</p>
          {employee ? (
            <>
              <p className="break-all text-sm">
                <span className="text-[color:var(--muted)]">Email: </span>
                <b>{employee.email}</b>
                <span className="block text-xs text-[color:var(--muted)]">The email can’t be changed.</span>
              </p>
              <p className="text-sm">
                <span className="text-[color:var(--muted)]">Role / division: </span>
                <b>{roles.find((r) => r.id === employee.role)?.label ?? employee.department}</b>
                <span className="text-[color:var(--muted)]"> · change it in Team &amp; Roles</span>
              </p>
              {canReset && employee.role && (
                <button type="button" onClick={onResetPassword} className="w-fit rounded-full border border-[color:var(--ink)]/15 px-3.5 py-1.5 text-xs font-bold transition-colors duration-200 hover:bg-[color:var(--accent)]/30">
                  Set a new password
                </button>
              )}
            </>
          ) : (
            <>
              <Field id="e-role" label="Role / division" hint={picked?.description}>
                <select id="e-role" value={role} onChange={(e) => setRole(e.target.value)} className={`${fieldCls()} cursor-pointer`}>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </Field>
              <PasswordField id="e-password" label="Password" value={password} onChange={setPassword} hint="You choose the password. At least 8 characters, with a letter and a number. The employee can change it later in Profile." error={error && passwordProblem(password) && error === passwordProblem(password) ? error : undefined} />
              <p className="break-all text-xs text-[color:var(--muted)]">
                Login email is made automatically: <b className="text-[color:var(--ink)]">{first}{previewId}@{emailDomain}.etera</b>. The email can’t be changed afterwards.
              </p>
            </>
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
          <button type="submit" className={btnPrimary}>
            {employee ? "Save changes" : "Add employee & create account"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
