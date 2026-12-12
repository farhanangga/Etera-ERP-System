"use client";

import { useState } from "react";
import type { Role } from "@/components/dashboard/types";
import Chip from "@/components/ui/Chip";
import Modal, { Field, btnGhost, btnPrimary, fieldCls } from "@/components/ui/Modal";
import { fmtDate, initials, relTime, roleTone, statusMeta } from "./helpers";
import type { Member } from "./types";

type Props = {
  member: Member;
  roles: Role[];
  roleInfo: Record<Role, { label: string; description: string }>;
  today: string;
  canAssignOwner: boolean;
  /** alasan akun ini tidak boleh diubah (kosong = boleh) */
  blockedReason?: string;
  onClose: () => void;
  onSaveRole: (role: Role) => void;
  onSuspend: () => void;
  onReactivate: () => void;
  onRemove: () => void;
  onResend?: () => void; // undangan sudah tidak dipakai (akun dibuat dari HR)
};

export default function MemberModal({ member, roles, roleInfo, today, canAssignOwner, blockedReason, onClose, onSaveRole, onSuspend, onReactivate, onRemove, onResend }: Props) {
  const [role, setRole] = useState<Role>(member.role);
  const [confirm, setConfirm] = useState<"suspend" | "remove" | null>(null);
  const invited = member.status === "invited";
  const blocked = !!blockedReason;

  return (
    <Modal title="Manage member" onClose={onClose}>
      <div className="grid gap-5">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[color:var(--accent)]/30 text-sm font-black">{initials(member.name || member.email)}</span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-lg font-black">{member.name || member.email}</p>
            <p className="truncate text-sm text-[color:var(--muted)]">{member.email}</p>
          </div>
          <Chip tone={statusMeta[member.status].tone}>{statusMeta[member.status].label}</Chip>
        </div>

        <dl className="grid gap-2 rounded-xl bg-[color:var(--ink)]/[0.04] px-4 py-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold text-[color:var(--muted)]">Current role</dt>
            <dd className="mt-0.5">
              <Chip tone={roleTone[member.role]}>{roleInfo[member.role].label}</Chip>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[color:var(--muted)]">{invited ? "Invited" : "Last active"}</dt>
            <dd className="mt-0.5 font-semibold">{invited && member.invitedOn ? fmtDate(member.invitedOn) : relTime(member.lastActive, today)}</dd>
          </div>
        </dl>

        {blocked ? (
          <p className="flex items-start gap-2 rounded-xl bg-[color:var(--accent)]/15 px-4 py-3 text-sm font-semibold">{blockedReason}</p>
        ) : (
          <>
            <Field id="m-role" label="Role" hint={roleInfo[role].description}>
              <select id="m-role" value={role} onChange={(e) => setRole(e.target.value as Role)} className={`${fieldCls()} cursor-pointer`}>
                {roles.map((r) => (
                  <option key={r} value={r} disabled={r === "owner" && !canAssignOwner && member.role !== "owner"}>
                    {roleInfo[r].label}
                    {r === "owner" && !canAssignOwner && member.role !== "owner" ? " (Owner only)" : ""}
                  </option>
                ))}
              </select>
            </Field>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--ink)]/10 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                {confirm ? (
                  <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {confirm === "suspend" ? "Deactivate this account? They won’t be able to sign in until you reactivate it." : invited ? "Cancel this invite?" : "Remove this account? The employee stays in HR as inactive and can no longer sign in."}
                    <button
                      type="button"
                      onClick={confirm === "suspend" ? onSuspend : onRemove}
                      className="rounded-full bg-[#c8362b] px-4 py-1.5 text-xs font-bold text-white transition-colors duration-200 hover:bg-[#9f2a20]"
                    >
                      Yes
                    </button>
                    <button type="button" onClick={() => setConfirm(null)} className="rounded-full px-3 py-1.5 text-xs font-bold transition-colors duration-200 hover:bg-[color:var(--ink)]/[0.08]">
                      No
                    </button>
                  </span>
                ) : (
                  <>
                    {member.status === "active" && (
                      <button type="button" onClick={() => setConfirm("suspend")} className="rounded-full px-4 py-2 text-sm font-bold transition-colors duration-200 hover:bg-[color:var(--ink)]/[0.08]">
                        Deactivate
                      </button>
                    )}
                    {member.status === "suspended" && (
                      <button type="button" onClick={onReactivate} className="rounded-full px-4 py-2 text-sm font-bold transition-colors duration-200 hover:bg-[color:var(--ink)]/[0.08]">
                        Reactivate
                      </button>
                    )}
                    {invited && (
                      <button type="button" onClick={onResend} className="rounded-full px-4 py-2 text-sm font-bold transition-colors duration-200 hover:bg-[color:var(--ink)]/[0.08]">
                        Resend invite
                      </button>
                    )}
                    <button type="button" onClick={() => setConfirm("remove")} className="rounded-full px-4 py-2 text-sm font-bold text-[#9f2a20] transition-colors duration-200 hover:bg-[#c8362b]/10">
                      {invited ? "Cancel invite" : "Remove"}
                    </button>
                  </>
                )}
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={onClose} className={btnGhost}>
                  Close
                </button>
                <button type="button" onClick={() => onSaveRole(role)} disabled={role === member.role} className={`${btnPrimary} disabled:pointer-events-none disabled:opacity-40`}>
                  Save role
                </button>
              </div>
            </div>
          </>
        )}

        {blocked && (
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className={btnGhost}>
              Close
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
