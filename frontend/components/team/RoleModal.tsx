"use client";

import { useState } from "react";
import Modal, { Field, btnGhost, btnPrimary, fieldCls } from "@/components/ui/Modal";
import type { Member, RoleDef } from "./types";

type Props = {
  /** kosong = peran baru */
  role?: RoleDef;
  roles: RoleDef[];
  members: Member[];
  onClose: () => void;
  onCreate: (p: { label: string; description: string; copyFrom: string; headEmail: string }) => void;
  onUpdate: (id: string, p: { label?: string; description: string; headEmail: string }) => void;
  onDelete: (id: string) => void;
};

/* Buat peran (divisi) baru atau ubah ketua divisinya.
   Nama jabatan tiap karyawan bebas; peran inilah yang mengelompokkan mereka. Ketua divisi memberi task
   ke staf di peran ini dan memantau progres mereka di halaman Tasks. */
export default function RoleModal({ role, roles, members, onClose, onCreate, onUpdate, onDelete }: Props) {
  const editing = !!role;
  const [label, setLabel] = useState(role?.label ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [copyFrom, setCopyFrom] = useState("staff");
  const [head, setHead] = useState(role?.headEmail ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string>();

  const active = members.filter((m) => m.status === "active");
  // edit: ketua dipilih dari anggota peran ini. Baru: dari semua karyawan aktif (dia dipindahkan ke peran baru), kecuali Owner/Admin
  const candidates = editing ? active.filter((m) => m.role === role.id) : active.filter((m) => m.role !== "owner" && m.role !== "admin");
  const roleLabel = (id: string) => roles.find((r) => r.id === id)?.label ?? id;
  const picked = candidates.find((m) => m.email === head);
  const fullAccess = role?.id === "owner" || role?.id === "admin";

  function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!editing) {
      if (label.trim().length < 2) return setError("Enter a name for the role.");
      setError(undefined);
      return onCreate({ label: label.trim(), description: description.trim(), copyFrom, headEmail: head });
    }
    if (!role.builtin && label.trim().length < 2) return setError("Enter a name for the role.");
    setError(undefined);
    onUpdate(role.id, { ...(role.builtin ? {} : { label: label.trim() }), description: description.trim(), headEmail: head });
  }

  return (
    <Modal title={editing ? `Edit ${role.label}` : "New role"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        {!editing && <p className="rounded-xl bg-[color:var(--accent)]/15 px-4 py-2.5 text-xs font-semibold">A role is a division or department. People in the same role are grouped together, even when their job titles are different.</p>}

        <Field id="r-name" label="Role name" hint={role?.builtin ? "Built-in roles can’t be renamed." : "For example Marketing, Production, or Customer Service."}>
          <input id="r-name" value={label} onChange={(e) => setLabel(e.target.value)} disabled={!!role?.builtin} maxLength={30} className={`${fieldCls(!!error && label.trim().length < 2)} disabled:opacity-60`} />
        </Field>

        <Field id="r-desc" label="Description (optional)">
          <input id="r-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={160} placeholder="What this division does" className={fieldCls()} />
        </Field>

        {!editing && (
          <Field id="r-copy" label="Start permissions from" hint="You can fine-tune them later in the permissions table.">
            <select id="r-copy" value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)} className={`${fieldCls()} cursor-pointer`}>
              {roles
                .filter((r) => r.id !== "owner" && r.id !== "admin")
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
            </select>
          </Field>
        )}

        {fullAccess ? (
          <p className="rounded-xl bg-[color:var(--ink)]/[0.05] px-4 py-2.5 text-xs font-semibold text-[color:var(--muted)]">Owner and Admin have full access, so they don’t have a division head.</p>
        ) : (
          <Field
            id="r-head"
            label="Division head (optional)"
            hint={
              picked && !editing && picked.role !== "" ? `${picked.name || picked.email} will move from ${roleLabel(picked.role)} into this role.` : "The head gives tasks to the people in this role and follows their progress."
            }
          >
            <select id="r-head" value={head} onChange={(e) => setHead(e.target.value)} className={`${fieldCls()} cursor-pointer`}>
              <option value="">No head yet</option>
              {candidates.map((m) => (
                <option key={m.id} value={m.email}>
                  {m.name || m.email}
                  {editing ? "" : ` · now ${roleLabel(m.role)}`}
                </option>
              ))}
            </select>
            {editing && candidates.length === 0 && <p className="mt-1.5 text-xs text-[color:var(--muted)]">No active members in this role yet. Add an employee with this role first.</p>}
          </Field>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-[#c8362b]/10 px-4 py-2.5 text-sm font-semibold text-[#9f2a20]">
            {error}
          </p>
        )}

        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <div>
            {editing && !role.builtin &&
              (confirmDelete ? (
                <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  Delete this role?
                  <button type="button" onClick={() => onDelete(role.id)} className="rounded-full bg-[#c8362b] px-4 py-1.5 text-xs font-bold text-white transition-colors duration-200 hover:bg-[#9f2a20]">
                    Yes, delete
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-full px-3 py-1.5 text-xs font-bold transition-colors duration-200 hover:bg-[color:var(--ink)]/[0.08]">
                    No
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="rounded-full px-4 py-2 text-sm font-bold text-[#9f2a20] transition-colors duration-200 hover:bg-[#c8362b]/10">
                  Delete role
                </button>
              ))}
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className={btnGhost}>
              Cancel
            </button>
            <button type="submit" className={btnPrimary}>
              {editing ? "Save changes" : "Create role"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
