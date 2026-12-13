"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useApp } from "@/components/dashboard/app-context";
import Avatar from "@/components/ui/Avatar";
import Chip from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import { Field, btnGhost, btnPrimary, fieldCls } from "@/components/ui/Modal";
import Reveal from "@/components/ui/Reveal";
import { useApi } from "@/lib/client-api";
import { resizeToDataUrl } from "@/lib/image";
import type { PermGroup, RoleDef } from "@/components/team/types";
import PasswordField, { passwordProblem } from "./PasswordField";
import type { EmpStatus, Employee } from "./types";

const MANDATORY = ["dashboard:view", "tasks:view", "salary:view"];
const OWNER_ONLY = ["team:roles", "team:manage", "tasks:all"];
const card = "rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-5 shadow-sm sm:p-6";

type Props = {
  /** kosong = karyawan baru (sekaligus membuat akun login) */
  employee?: Employee;
  today: string;
  roleDefs: RoleDef[];
  /** izin bawaan tiap peran */
  rolePerms: Record<string, string[]>;
  catalog: PermGroup[];
  emailDomain: string;
};

type Created = { name: string; email: string; password: string };

export default function EmployeeForm({ employee, today, roleDefs, rolePerms, catalog, emailDomain }: Props) {
  const { user, can, role: myRole } = useApp();
  const router = useRouter();
  const { send, busy } = useApi();
  const fileRef = useRef<HTMLInputElement>(null);
  const canSalary = can("hr:payroll");
  const isSelf = !!employee && employee.email.toLowerCase() === user.email.toLowerCase();
  const targetIsOwner = employee?.role === "owner";
  const locked = !!employee && (isSelf || (targetIsOwner && myRole !== "owner")); // akun sendiri / Owner: hanya data dasar yang bisa diubah

  const roles = roleDefs.filter((r) => r.id !== "owner" || myRole === "owner");
  const [name, setName] = useState(employee?.name ?? "");
  const [position, setPosition] = useState(employee?.position ?? "");
  const [phone, setPhone] = useState(employee?.phone ?? "");
  const [joined, setJoined] = useState(employee?.joined ?? today);
  const [status, setStatus] = useState<EmpStatus>(employee?.status ?? "active");
  const [base, setBase] = useState(String(employee?.baseSalary ?? ""));
  const [allowance, setAllowance] = useState(String(employee?.allowance ?? ""));
  const [role, setRole] = useState<string>(employee?.role ?? (roles.find((r) => r.id === "staff") ? "staff" : (roles[0]?.id ?? "staff")));
  const [password, setPassword] = useState("");
  const [photo, setPhoto] = useState<string | null>(employee?.photo ?? null);
  const [photoChanged, setPhotoChanged] = useState(false);
  const [photoError, setPhotoError] = useState<string>();
  const roleDefault = (r: string) => [...new Set([...MANDATORY, ...(rolePerms[r] ?? [])])].filter((p) => !OWNER_ONLY.includes(p));
  const [access, setAccess] = useState<string[]>(employee?.access ? employee.access.filter((p) => !OWNER_ONLY.includes(p)) : roleDefault(role));
  const [error, setError] = useState<string>();
  const [created, setCreated] = useState<Created | null>(null);

  // reset password (di halaman yang sama, tanpa modal)
  const [pwOpen, setPwOpen] = useState(false);
  const [newPw, setNewPw] = useState("");
  const [pwError, setPwError] = useState<string>();
  const [pwDone, setPwDone] = useState<Created | null>(null);

  const fullAccess = role === "owner" || role === "admin";
  const picked = roles.find((r) => r.id === role);
  const first = name.trim().split(/\s+/)[0]?.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "") || "name";
  const [y, m, d] = joined.split("-");
  const previewId = joined ? `${d}${m}${(y ?? "").slice(2)}····` : "······";

  function changeRole(r: string) {
    setRole(r);
    setAccess(roleDefault(r)); // akses mengikuti peran baru; masih bisa diubah di bawah
  }
  const toggle = (perm: string) => setAccess((a) => (a.includes(perm) ? a.filter((x) => x !== perm) : [...a, perm]));

  async function pickPhoto(f?: File) {
    if (!f) return;
    try {
      setPhoto(await resizeToDataUrl(f));
      setPhotoChanged(true);
      setPhotoError(undefined);
    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : "Can’t use this image.");
    }
  }

  async function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (busy) return;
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

    const common = {
      name: name.trim(),
      position: position.trim(),
      status,
      phone: phone.trim(),
      joined,
      baseSalary: canSalary ? Math.round(b) : (employee?.baseSalary ?? 0),
      allowance: canSalary ? Math.round(a) : (employee?.allowance ?? 0),
    };
    if (!employee) {
      const res = await send<{ employee: Employee; account: { email: string; password: string } }>("POST", "hr/employees", { ...common, role, password, ...(fullAccess ? {} : { access }), ...(photo ? { photo } : {}) });
      if (!res.ok) return setError(res.message);
      setCreated({ name: common.name, email: res.data.account.email, password: res.data.account.password });
      window.scrollTo({ top: 0 });
      return;
    }
    const res = await send("PATCH", `hr/employees/${employee.id}`, {
      ...common,
      ...(locked ? {} : { role, ...(fullAccess ? {} : { access }) }),
      ...(photoChanged ? { photo } : {}),
    });
    if (!res.ok) return setError(res.message);
    router.push("/dashboard/hr");
  }

  async function resetPassword() {
    if (!employee || busy) return;
    const bad = passwordProblem(newPw);
    if (bad) return setPwError(bad);
    const res = await send<{ email: string; password: string }>("POST", `hr/employees/${employee.id}/reset-password`, { password: newPw });
    if (!res.ok) return setPwError(res.message);
    setPwError(undefined);
    setPwDone({ name: employee.name, email: res.data.email, password: res.data.password });
    setNewPw("");
    setPwOpen(false);
  }

  const back = (
    <Link href="/dashboard/hr" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-[color:var(--muted)] hover:text-[color:var(--ink)]">
      <Icon name="arrow" className="h-4 w-4 rotate-180" /> Back to HR
    </Link>
  );

  /* ---------- akun baru berhasil dibuat ---------- */
  if (created) {
    return (
      <div className="mx-auto grid max-w-2xl gap-5">
        <Reveal>
          <div className={card}>
            <span className="grid h-12 w-12 place-items-center rounded-full bg-[color:var(--accent)] text-[color:var(--on-accent)]">
              <Icon name="check" className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-2xl font-black tracking-tight">{created.name} has been added</h1>
            <p className="mt-1 text-sm text-[color:var(--muted)]">The login account is ready. Share these details with the employee. The password is shown only now.</p>
            <CredentialsBox c={created} />
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/dashboard/hr" className={btnPrimary}>Back to HR</Link>
              <a href="/dashboard/hr/employees/new" className={btnGhost}>Add another employee</a>
            </div>
          </div>
        </Reveal>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-[900px] gap-5">
      <Reveal>
        {back}
        <h1 className="text-2xl font-black tracking-tight sm:text-4xl">{employee ? "Edit employee" : "Add employee"}</h1>
        <span aria-hidden className="mt-3 block h-1.5 w-14 rounded-full bg-[color:var(--accent)]" />
        <p className="mt-3 max-w-xl text-[color:var(--muted)]">{employee ? "Change details, pages they can open, or set a new password." : "This also creates the employee’s login account. You choose the password and which pages they can open."}</p>
      </Reveal>

      {/* data diri + foto */}
      <Reveal delay={60}>
        <section className={card}>
          <h2 className="text-lg font-black">Employee details</h2>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Avatar name={name || "?"} photo={photo} size={80} />
            <div>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Choose a profile photo" onChange={(e) => { void pickPhoto(e.target.files?.[0]); e.target.value = ""; }} />
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => fileRef.current?.click()} className="rounded-full border border-[color:var(--ink)]/15 px-3.5 py-1.5 text-xs font-bold hover:bg-[color:var(--accent)]/30">{photo ? "Change photo" : "Upload photo"}</button>
                {photo && <button type="button" onClick={() => { setPhoto(null); setPhotoChanged(true); }} className="rounded-full px-3.5 py-1.5 text-xs font-bold text-[#9f2a20] hover:bg-[#c8362b]/10">Remove</button>}
              </div>
              <p className="mt-1 text-xs text-[color:var(--muted)]">Optional. JPG, PNG, or WebP.</p>
              {photoError && <p role="alert" className="mt-1 text-xs font-semibold text-[#9f2a20]">{photoError}</p>}
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field id="e-name" label="Full name">
              <input id="e-name" value={name} onChange={(e) => setName(e.target.value)} className={fieldCls(!!error && !name.trim())} />
            </Field>
            <Field id="e-position" label="Job title">
              <input id="e-position" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="e.g. Sales Executive" className={fieldCls(!!error && !position.trim())} />
            </Field>
            <Field id="e-phone" label="Phone (optional)">
              <input id="e-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="0812-0000-0000" className={fieldCls()} />
            </Field>
            <Field id="e-joined" label="Join date">
              <input id="e-joined" type="date" value={joined} onChange={(e) => setJoined(e.target.value)} disabled={!!employee} className={`${fieldCls()} disabled:opacity-60`} />
            </Field>
            <Field id="e-status" label="Account status" hint={status === "inactive" ? "Deactivated: this person can’t sign in." : undefined}>
              <select id="e-status" value={status} onChange={(e) => setStatus(e.target.value as EmpStatus)} disabled={isSelf} className={`${fieldCls()} cursor-pointer disabled:opacity-60`}>
                <option value="active">Active</option>
                <option value="inactive">Inactive (deactivate account)</option>
              </select>
            </Field>
          </div>
          {canSalary ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field id="e-base" label="Base salary (Rp per month)">
                <input id="e-base" type="number" min={0} inputMode="numeric" value={base} onChange={(e) => setBase(e.target.value)} className={fieldCls()} />
              </Field>
              <Field id="e-allow" label="Fixed allowance (Rp per month)">
                <input id="e-allow" type="number" min={0} inputMode="numeric" value={allowance} onChange={(e) => setAllowance(e.target.value)} className={fieldCls()} />
              </Field>
            </div>
          ) : (
            <p className="mt-4 rounded-xl bg-[color:var(--accent)]/15 px-4 py-2.5 text-xs font-semibold text-[color:var(--muted)]">Salary is set by someone with payroll access.</p>
          )}
        </section>
      </Reveal>

      {/* akun login */}
      <Reveal delay={100}>
        <section className={card}>
          <h2 className="text-lg font-black">Login account</h2>
          <div className="mt-4 grid gap-4">
            {employee && (
              <p className="break-all text-sm">
                <span className="text-[color:var(--muted)]">Email: </span>
                <b>{employee.email}</b>
                <span className="block text-xs text-[color:var(--muted)]">The email can’t be changed.</span>
              </p>
            )}
            <Field id="e-role" label="Role / division" hint={locked ? "You can’t change the role of this account." : picked?.description}>
              <select id="e-role" value={role} onChange={(e) => changeRole(e.target.value)} disabled={locked} className={`${fieldCls()} cursor-pointer disabled:opacity-60`}>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.label}</option>
                ))}
              </select>
            </Field>

            {!employee && (
              <>
                <PasswordField id="e-password" label="Password" value={password} onChange={setPassword} hint="You choose the password. At least 8 characters, with a letter and a number. The employee can change it later in Edit profile." error={error && passwordProblem(password) && error === passwordProblem(password) ? error : undefined} />
                <p className="break-all text-xs text-[color:var(--muted)]">
                  Login email is made automatically: <b className="text-[color:var(--ink)]">{first}{previewId}@{emailDomain}.etera</b>. It can’t be changed afterwards.
                </p>
              </>
            )}

            {employee && !targetIsOwner && !isSelf && (
              <div className="rounded-2xl border border-[color:var(--ink)]/12 bg-[color:var(--line-soft)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-extrabold">Password</p>
                    <p className="text-xs text-[color:var(--muted)]">Set a new password if the employee forgot theirs.</p>
                  </div>
                  {!pwOpen && (
                    <button type="button" onClick={() => { setPwOpen(true); setPwDone(null); }} className="rounded-full border border-[color:var(--ink)]/15 px-3.5 py-1.5 text-xs font-bold hover:bg-[color:var(--accent)]/30">Set a new password</button>
                  )}
                </div>
                {pwOpen && (
                  <div className="mt-4 grid gap-3">
                    <PasswordField id="e-newpw" label="New password" value={newPw} onChange={setNewPw} error={pwError} hint="At least 8 characters, with a letter and a number." />
                    <div className="flex gap-2">
                      <button type="button" onClick={resetPassword} disabled={busy} className={btnPrimary}>Save new password</button>
                      <button type="button" onClick={() => { setPwOpen(false); setNewPw(""); setPwError(undefined); }} className={btnGhost}>Cancel</button>
                    </div>
                  </div>
                )}
                {pwDone && (
                  <div className="mt-4">
                    <p className="text-sm font-bold text-[color:var(--brand)]">Password changed. Share it with {pwDone.name}; it’s shown only now.</p>
                    <CredentialsBox c={pwDone} />
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </Reveal>

      {/* akses halaman */}
      <Reveal delay={140}>
        <section className={card}>
          <h2 className="text-lg font-black">Pages this person can open</h2>
          {fullAccess ? (
            <p className="mt-2 text-sm text-[color:var(--muted)]">{picked?.label} accounts always have full access to every page.</p>
          ) : (
            <>
              <p className="mb-4 mt-1 text-sm text-[color:var(--muted)]">Dashboard, Tasks, and My Salary are always on. Choose what else this person may open.</p>
              <div className="grid gap-5 sm:grid-cols-2">
                {catalog
                  .map((g) => ({ ...g, items: g.items.filter((i) => !OWNER_ONLY.includes(i.perm)) }))
                  .filter((g) => g.items.length > 0)
                  .map((g) => (
                    <fieldset key={g.group} disabled={locked} className="min-w-0">
                      <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-[color:var(--muted)]">{g.group}</legend>
                      <ul className="grid gap-1.5">
                        {g.items.map((i) => {
                          const must = MANDATORY.includes(i.perm);
                          const on = must || access.includes(i.perm);
                          return (
                            <li key={i.perm}>
                              <label className={`flex items-start gap-2.5 rounded-xl px-2 py-1.5 text-sm ${must ? "opacity-80" : "cursor-pointer hover:bg-[color:var(--ink)]/[0.04]"}`}>
                                <input type="checkbox" checked={on} disabled={must} onChange={() => toggle(i.perm)} className="mt-0.5 h-4 w-4 accent-[color:var(--brand)]" />
                                <span className="leading-tight">
                                  <span className="font-semibold">{i.label}</span>
                                  {must && <Chip tone="brown">Required</Chip>}
                                  {i.hint && <span className="block text-xs text-[color:var(--muted)]">{i.hint}</span>}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </fieldset>
                  ))}
              </div>
              {!locked && (
                <button type="button" onClick={() => setAccess(roleDefault(role))} className="mt-4 rounded-full border border-[color:var(--ink)]/15 px-3.5 py-1.5 text-xs font-bold hover:bg-[color:var(--accent)]/30">
                  Reset to the {picked?.label ?? "role"} defaults
                </button>
              )}
            </>
          )}
        </section>
      </Reveal>

      {error && (
        <p role="alert" className="rounded-xl bg-[#c8362b]/10 px-4 py-2.5 text-sm font-semibold text-[#9f2a20]">{error}</p>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        <Link href="/dashboard/hr" className={btnGhost}>Cancel</Link>
        <button type="submit" disabled={busy} className={`${btnPrimary} disabled:opacity-50`}>
          {employee ? "Save changes" : "Add employee & create account"}
        </button>
      </div>
    </form>
  );
}

function CredentialsBox({ c }: { c: Created }) {
  const [copied, setCopied] = useState<string>();
  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(undefined), 1600);
    } catch {
      /* salin manual */
    }
  }
  const row = (label: string, value: string) => (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-[color:var(--muted)]">{label}</p>
        <p className="break-all font-mono text-sm font-bold">{value}</p>
      </div>
      <button type="button" onClick={() => copy(label, value)} className="shrink-0 rounded-full border border-[color:var(--ink)]/15 px-3 py-1 text-xs font-bold hover:bg-[color:var(--accent)]/30">
        {copied === label ? "Copied" : "Copy"}
      </button>
    </div>
  );
  return <div className="mt-3 divide-y divide-[color:var(--ink)]/10 rounded-xl border border-[color:var(--ink)]/10 px-4">{row("Email", c.email)}{row("Password", c.password)}</div>;
}
