"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/dashboard/app-context";
import { useApi } from "@/lib/client-api";
import type { Permission, Role } from "@/components/dashboard/types";
import { Empty, Kpi, Pager, SearchBox, Select } from "@/components/purchasing/parts";
import Chip from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import { MobileActions, MobileChips, MobileItem, MobileList } from "@/components/ui/MobileList";
import { btnGhost, btnPrimary } from "@/components/ui/Modal";
import Reveal from "@/components/ui/Reveal";
import { daysAgo, initials, relTime, roleTone, statusMeta } from "./helpers";
import InviteModal, { type InvitePayload } from "./InviteModal";
import MemberModal from "./MemberModal";
import type { Member, MemberStatus, TeamData } from "./types";

type Tab = "members" | "roles";
type PermMap = Record<Role, Permission[]>;

const sameSet = (a: Permission[], b: Permission[]) => a.length === b.length && a.every((p) => b.includes(p));

export default function TeamView({ data }: { data: TeamData }) {
  const { user, can, role, roleInfo: ctxRoleInfo } = useApp();

  // data berasal dari server; setiap perubahan disimpan lewat API lalu halaman diambil ulang
  const members: Member[] = data.members;
  const { send, busy } = useApi();
  const [tab, setTab] = useState<Tab>("members");
  const [q, setQ] = useState("");
  const [roleF, setRoleF] = useState<"all" | Role>("all");
  const [statusF, setStatusF] = useState<"all" | MemberStatus>("all");
  const [page, setPage] = useState(1);
  const [manageId, setManageId] = useState<string | null>(null);
  const [invite, setInvite] = useState(false);
  const saved: PermMap = data.permissions; // izin yang tersimpan di server
  const [perms, setPerms] = useState<PermMap>(data.permissions); // izin yang sedang diedit
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const canManage = can("team:manage");
  const isOwnerLevel = can("team:roles"); // hanya Owner: mengatur izin tiap peran dan mengelola Owner
  const label = (r: Role) => data.roleInfo[r].label;

  /* ---------- angka ---------- */
  const count = (s: MemberStatus) => members.filter((m) => m.status === s).length;
  const activeOwners = members.filter((m) => m.role === "owner" && m.status === "active");
  const managers = members.filter((m) => m.status === "active" && (m.role === "owner" || m.role === "admin")).length;
  const byRole = (r: Role) => members.filter((m) => m.role === r && m.status !== "suspended").length;

  /* ---------- daftar anggota ---------- */
  const searched = useMemo(() => {
    const t = q.trim().toLowerCase();
    return members.filter((m) => (roleF === "all" || m.role === roleF) && (!t || m.name.toLowerCase().includes(t) || m.email.toLowerCase().includes(t)));
  }, [members, q, roleF]);
  const counts = useMemo(() => {
    const c: Record<"all" | MemberStatus, number> = { all: searched.length, active: 0, invited: 0, suspended: 0 };
    searched.forEach((m) => c[m.status]++);
    return c;
  }, [searched]);
  const rows = useMemo(() => {
    const order: Record<MemberStatus, number> = { active: 0, invited: 1, suspended: 2 };
    return searched
      .filter((m) => statusF === "all" || m.status === statusF)
      .sort((a, b) => order[a.status] - order[b.status] || data.roles.indexOf(a.role) - data.roles.indexOf(b.role) || (a.name || a.email).localeCompare(b.name || b.email));
  }, [searched, statusF, data.roles]);
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / data.pageSize)));
  const pageRows = rows.slice((current - 1) * data.pageSize, current * data.pageSize);

  /* ---------- aturan siapa boleh mengubah siapa ---------- */
  const isSelf = (m: Member) => m.email.toLowerCase() === user.email.toLowerCase();
  function blockedFor(m: Member): string | undefined {
    if (isSelf(m)) return "This is your own account. Ask another Owner or Admin to change it.";
    if (m.role === "owner" && !isOwnerLevel) return "Only an Owner can change another Owner.";
    if (m.role === "owner" && m.status === "active" && activeOwners.length <= 1) return "This is the only active Owner. Make someone else an Owner first.";
    return undefined;
  }

  /* ---------- aksi ---------- */
  const nameOf = (id: string) => {
    const m = members.find((x) => x.id === id);
    return m?.name || m?.email || "Member";
  };

  async function saveRole(id: string, r: Role) {
    if (busy) return;
    const res = await send("PATCH", `team/members/${id}`, { role: r });
    if (!res.ok) return setToast(res.message);
    setManageId(null);
    setToast(`${nameOf(id)} is now ${label(r)}`);
  }
  async function setStatus(id: string, status: MemberStatus) {
    if (busy) return;
    const res = await send("PATCH", `team/members/${id}`, { status });
    if (!res.ok) return setToast(res.message);
    setManageId(null);
    setToast(`${nameOf(id)} ${status === "suspended" ? "suspended" : "reactivated"}`);
  }
  async function remove(id: string) {
    const m = members.find((x) => x.id === id);
    if (busy) return;
    const res = await send("DELETE", `team/members/${id}`);
    if (!res.ok) return setToast(res.message);
    setManageId(null);
    setToast(m?.status === "invited" ? "Invite cancelled" : `${nameOf(id)} removed`);
  }
  async function resend(id: string) {
    if (busy) return;
    const res = await send("POST", `team/members/${id}/resend`);
    if (!res.ok) return setToast(res.message);
    setToast(`Invite sent again to ${members.find((m) => m.id === id)?.email}`);
  }
  async function sendInvite(p: InvitePayload) {
    if (busy) return;
    const res = await send("POST", "team/members", p);
    if (!res.ok) return setToast(res.message);
    setInvite(false);
    setStatusF("all");
    setPage(1);
    setToast(`Invite sent to ${p.email}`);
  }

  /* ---------- izin per peran ---------- */
  const dirty = data.roles.some((r) => !sameSet(perms[r], saved[r]));
  function toggle(r: Role, p: Permission) {
    if (r === "owner" || !isOwnerLevel) return;
    setPerms({ ...perms, [r]: perms[r].includes(p) ? perms[r].filter((x) => x !== p) : [...perms[r], p] });
  }
  async function savePerms() {
    if (busy) return;
    const res = await send("PUT", "team/permissions", { permissions: perms });
    if (!res.ok) return setToast(res.message);
    setToast("Role permissions saved");
  }

  /* ---------- tanpa akses ---------- */
  if (!canManage) {
    return (
      <div className="mx-auto max-w-xl pt-10">
        <Reveal variant="scale">
          <div className="rounded-[28px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-8 text-center shadow-sm">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[color:var(--accent)]/25">
              <Icon name="shield" className="h-7 w-7" />
            </span>
            <h1 className="mt-5 text-2xl font-black tracking-tight">No access to Team & Roles</h1>
            <p className="mt-2 text-[color:var(--muted)]">The {ctxRoleInfo[role].label} role can’t manage the team. Ask an Owner or Admin if you need access.</p>
            <Link href="/dashboard/main" className={`${btnPrimary} mt-6`}>
              Back to dashboard
            </Link>
          </div>
        </Reveal>
      </div>
    );
  }

  const managing = manageId ? members.find((m) => m.id === manageId) : undefined;
  const statusChips: ["all" | MemberStatus, string][] = [["all", "All"], ["active", "Active"], ["invited", "Invited"], ["suspended", "Suspended"]];
  const th = "text-xs font-bold uppercase tracking-wider text-[color:var(--muted)]";

  return (
    <div className="mx-auto grid max-w-[1320px] gap-5">
      {/* judul + aksi */}
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight sm:text-4xl">Team & Roles</h1>
            <span aria-hidden className="mt-3 block h-1.5 w-14 rounded-full bg-[color:var(--accent)] text-[color:var(--on-accent)]" />
            <p className="mt-3 max-w-xl text-[color:var(--muted)]">Invite people, choose what each role can do, and keep access under control.</p>
          </div>
          <button type="button" onClick={() => setInvite(true)} className={btnPrimary}>
            <Icon name="plus" className="h-4 w-4" />
            Invite member
          </button>
        </div>
      </Reveal>

      {/* KPI */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: "user" as const, label: "Active members", value: String(count("active")), note: `${members.length} people in total` },
          { icon: "mail" as const, label: "Pending invites", value: String(count("invited")), note: count("invited") > 0 ? "Waiting to join" : "No open invites" },
          { icon: "lock" as const, label: "Suspended", value: String(count("suspended")), note: "Can’t sign in" },
          { icon: "shield" as const, label: "Owners & admins", value: String(managers), note: "Can manage the team" },
        ].map((k, i) => (
          <Reveal key={k.label} delay={60 + i * 60} className="h-full">
            <Kpi {...k} />
          </Reveal>
        ))}
      </div>

      {/* tab */}
      <Reveal delay={150}>
        <div role="tablist" aria-label="Team sections" className="inline-flex flex-wrap gap-1 rounded-full bg-[color:var(--ink)]/[0.06] p-1">
          {([["members", "Members"], ["roles", "Roles & permissions"]] as [Tab, string][]).map(([id, text]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`rounded-full px-4 py-2 text-sm font-bold transition-colors duration-200 ${tab === id ? "bg-[color:var(--brand)] text-white" : "text-[color:var(--muted)] hover:text-[color:var(--ink)]"}`}
            >
              {text}
            </button>
          ))}
        </div>
      </Reveal>

      {/* ===== ANGGOTA ===== */}
      {tab === "members" && (
        <Reveal delay={200}>
          <section className="rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] shadow-sm">
            <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
              <SearchBox label="Search members" value={q} onChange={(v) => (setQ(v), setPage(1))} placeholder="Search name or email…" />
              <Select label="Role" value={roleF} onChange={(v) => (setRoleF(v as "all" | Role), setPage(1))}>
                <option value="all">All roles</option>
                {data.roles.map((r) => (
                  <option key={r} value={r}>
                    {label(r)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-[color:var(--ink)]/10 px-4 py-3 sm:px-5">
              {statusChips.map(([id, text]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={statusF === id}
                  onClick={() => (setStatusF(id), setPage(1))}
                  className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors duration-200 ${
                    statusF === id ? "bg-[color:var(--brand)] text-white" : "bg-[color:var(--ink)]/[0.06] text-[color:var(--ink)] hover:bg-[color:var(--accent)]/30"
                  }`}
                >
                  {text}
                  <span className={`rounded-full px-1.5 text-[11px] ${statusF === id ? "bg-white/20" : "bg-[color:var(--surface)]"}`}>{counts[id]}</span>
                </button>
              ))}
            </div>
            <div className="overflow-x-auto border-t border-[color:var(--ink)]/10">
              <MobileList label="Members">
                {pageRows.map((m) => (
                  <MobileItem key={m.id}>
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[color:var(--accent)]/30 text-xs font-black">{initials(m.name || m.email)}</span>
                      <span className="min-w-0 flex-1 leading-tight">
                        <b className="flex items-center gap-2">
                          <span className="truncate">{m.name || "Not joined yet"}</span>
                          {isSelf(m) && <Chip tone="soft">You</Chip>}
                        </b>
                        <span className="block truncate text-xs text-[color:var(--muted)]">{m.email}</span>
                      </span>
                    </div>
                    <MobileChips>
                      <Chip tone={roleTone[m.role]}>{label(m.role)}</Chip>
                      <Chip tone={statusMeta[m.status].tone}>{statusMeta[m.status].label}</Chip>
                    </MobileChips>
                    <p className="mt-2 text-xs text-[color:var(--muted)]">
                      {m.status === "invited" && m.invitedOn
                        ? `Invited ${daysAgo(m.invitedOn, data.today) === 0 ? "today" : `${daysAgo(m.invitedOn, data.today)} day${daysAgo(m.invitedOn, data.today) === 1 ? "" : "s"} ago`}`
                        : `Last active ${relTime(m.lastActive, data.today)}`}
                    </p>
                    <MobileActions>
                      <button type="button" onClick={() => setManageId(m.id)} className="rounded-full border border-[color:var(--ink)]/15 px-3.5 py-1.5 text-xs font-bold transition-colors duration-200 hover:bg-[color:var(--accent)]/30">
                        Manage
                      </button>
                    </MobileActions>
                  </MobileItem>
                ))}
              </MobileList>
              <table className="hidden w-full min-w-[760px] text-left text-sm lg:table">
                <thead>
                  <tr className={th}>
                    <th className="py-3 pl-5 pr-3">Member</th>
                    <th className="px-3 py-3">Role</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Last active</th>
                    <th className="py-3 pl-3 pr-5 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((m) => (
                    <tr key={m.id} className="border-t border-[color:var(--ink)]/10 transition-colors duration-200 hover:bg-[color:var(--accent)]/10">
                      <td className="py-3 pl-5 pr-3">
                        <span className="flex items-center gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[color:var(--accent)]/30 text-xs font-black">{initials(m.name || m.email)}</span>
                          <span className="min-w-0 leading-tight">
                            <b className="flex items-center gap-2">
                              <span className="truncate">{m.name || "Not joined yet"}</span>
                              {isSelf(m) && <Chip tone="soft">You</Chip>}
                            </b>
                            <span className="text-xs text-[color:var(--muted)]">{m.email}</span>
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <Chip tone={roleTone[m.role]}>{label(m.role)}</Chip>
                      </td>
                      <td className="px-3 py-3">
                        <Chip tone={statusMeta[m.status].tone}>{statusMeta[m.status].label}</Chip>
                      </td>
                      <td className="px-3 py-3">
                        {m.status === "invited" && m.invitedOn ? (
                          <span className="text-[color:var(--muted)]">Invited {daysAgo(m.invitedOn, data.today) === 0 ? "today" : `${daysAgo(m.invitedOn, data.today)} day${daysAgo(m.invitedOn, data.today) === 1 ? "" : "s"} ago`}</span>
                        ) : (
                          relTime(m.lastActive, data.today)
                        )}
                      </td>
                      <td className="py-3 pl-3 pr-5">
                        <div className="flex justify-end">
                          <button type="button" onClick={() => setManageId(m.id)} className="rounded-full border border-[color:var(--ink)]/15 px-3.5 py-1.5 text-xs font-bold transition-colors duration-200 hover:bg-[color:var(--accent)]/30">
                            Manage
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length === 0 && <Empty title="No members found" text="Try a different search or clear the filters." onClear={() => (setQ(""), setRoleF("all"), setStatusF("all"), setPage(1))} />}
            </div>
            <Pager page={page} size={data.pageSize} total={rows.length} onPage={setPage} />
          </section>
        </Reveal>
      )}

      {/* ===== PERAN & IZIN ===== */}
      {tab === "roles" && (
        <>
          <Reveal delay={200}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {data.roles.map((r) => (
                <div key={r} className="rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <Chip tone={roleTone[r]}>{label(r)}</Chip>
                    <span className="text-xs font-semibold text-[color:var(--muted)]">{byRole(r)} member{byRole(r) === 1 ? "" : "s"}</span>
                  </div>
                  <p className="mt-3 text-sm text-[color:var(--muted)]">{data.roleInfo[r].description}</p>
                  <p className="mt-3 text-xs font-bold">{perms[r].length} of {data.catalog.reduce((s, g) => s + g.items.length, 0)} permissions</p>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={250}>
            <section className="rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                <div>
                  <h2 className="text-lg font-black">Permissions by role</h2>
                  <p className="text-sm text-[color:var(--muted)]">{isOwnerLevel ? "Switch a permission on or off for each role. Owner always keeps full access." : "Only an Owner can change what a role can do."}</p>
                </div>
                {isOwnerLevel && (
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setPerms(saved)} disabled={!dirty} className={`${btnGhost} disabled:pointer-events-none disabled:opacity-40`}>
                      Discard
                    </button>
                    <button type="button" onClick={savePerms} disabled={!dirty} className={`${btnPrimary} disabled:pointer-events-none disabled:opacity-40`}>
                      Save changes
                    </button>
                  </div>
                )}
              </div>
              {isOwnerLevel && (
                <p className="mx-4 mb-4 flex items-start gap-2 rounded-xl bg-[color:var(--accent)]/15 px-4 py-2.5 text-xs font-semibold sm:mx-5">
                  <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
                  Preview only: changes stay on this page. They don’t affect sign-in, the sidebar, or other pages until permissions are stored on your server.
                </p>
              )}
              <div className="overflow-x-auto border-t border-[color:var(--ink)]/10">
                <div className="lg:hidden">
                  {data.catalog.map((g) => (
                    <div key={g.group}>
                      <p className="bg-[color:var(--ink)]/[0.04] px-4 py-2 text-xs font-black uppercase tracking-wider sm:px-5">{g.group}</p>
                      <ul className="divide-y divide-[color:var(--ink)]/10">
                        {g.items.map((it) => (
                          <li key={it.perm} className="px-4 py-3.5 sm:px-5">
                            <span className="block text-sm font-semibold">{it.label}</span>
                            {it.hint && <span className="block text-xs text-[color:var(--muted)]">{it.hint}</span>}
                            <div className="mt-2.5 flex flex-wrap gap-2">
                              {data.roles.map((r) => {
                                const on = perms[r].includes(it.perm);
                                const locked = r === "owner" || !isOwnerLevel;
                                const changed = on !== saved[r].includes(it.perm);
                                return (
                                  <button
                                    key={r}
                                    type="button"
                                    role="checkbox"
                                    aria-checked={on}
                                    aria-label={`${it.label} for ${label(r)}`}
                                    disabled={locked}
                                    onClick={() => toggle(r, it.perm)}
                                    title={r === "owner" ? "Owner always has full access" : undefined}
                                    className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors duration-200 ${
                                      on ? "border-[color:var(--ink)] bg-[color:var(--brand)] text-white" : "border-[color:var(--ink)]/20 bg-[color:var(--surface)] text-[color:var(--muted)]"
                                    } ${changed ? "ring-4 ring-[color:var(--accent)]/40" : ""} ${locked ? "cursor-default" : "cursor-pointer hover:border-[color:var(--accent)]"} ${locked && !on ? "opacity-40" : ""}`}
                                  >
                                    {on && <Icon name="check" className="h-3.5 w-3.5 text-[color:var(--accent)]" />}
                                    {label(r)}
                                  </button>
                                );
                              })}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <table className="hidden w-full min-w-[760px] text-left text-sm lg:table">
                  <thead>
                    <tr className={th}>
                      <th className="py-3 pl-5 pr-3">Permission</th>
                      {data.roles.map((r) => (
                        <th key={r} className="w-24 px-3 py-3 text-center">
                          {label(r)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  {data.catalog.map((g) => (
                    <tbody key={g.group}>
                      <tr className="bg-[color:var(--ink)]/[0.04]">
                        <th colSpan={data.roles.length + 1} className="py-2 pl-5 pr-3 text-xs font-black uppercase tracking-wider">
                          {g.group}
                        </th>
                      </tr>
                      {g.items.map((it) => (
                        <tr key={it.perm} className="border-t border-[color:var(--ink)]/10">
                          <td className="py-2.5 pl-5 pr-3">
                            <span className="block font-semibold">{it.label}</span>
                            {it.hint && <span className="text-xs text-[color:var(--muted)]">{it.hint}</span>}
                          </td>
                          {data.roles.map((r) => {
                            const on = perms[r].includes(it.perm);
                            const locked = r === "owner" || !isOwnerLevel;
                            const changed = on !== saved[r].includes(it.perm);
                            return (
                              <td key={r} className="px-3 py-2.5 text-center">
                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={on}
                                  aria-label={`${it.label} for ${label(r)}`}
                                  disabled={locked}
                                  onClick={() => toggle(r, it.perm)}
                                  title={r === "owner" ? "Owner always has full access" : undefined}
                                  className={`mx-auto grid h-7 w-7 place-items-center rounded-lg border transition-colors duration-200 ${
                                    on ? "border-[color:var(--ink)] bg-[color:var(--brand)] text-[color:var(--accent)]" : "border-[color:var(--ink)]/20 bg-[color:var(--surface)]"
                                  } ${changed ? "ring-4 ring-[color:var(--accent)]/40" : ""} ${locked ? "cursor-default" : "cursor-pointer hover:border-[color:var(--accent)]"} ${locked && !on ? "opacity-40" : ""}`}
                                >
                                  {on && <Icon name="check" className="h-4 w-4" />}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  ))}
                </table>
              </div>
            </section>
          </Reveal>
        </>
      )}

      {/* modal */}
      {invite && (
        <InviteModal roles={data.roles} roleInfo={data.roleInfo} canInviteOwner={isOwnerLevel} existingEmails={members.map((m) => m.email.toLowerCase())} onClose={() => setInvite(false)} onSubmit={sendInvite} />
      )}
      {managing && (
        <MemberModal
          key={managing.id}
          member={managing}
          roles={data.roles}
          roleInfo={data.roleInfo}
          today={data.today}
          canAssignOwner={isOwnerLevel}
          blockedReason={blockedFor(managing)}
          onClose={() => setManageId(null)}
          onSaveRole={(r) => saveRole(managing.id, r)}
          onSuspend={() => setStatus(managing.id, "suspended")}
          onReactivate={() => setStatus(managing.id, "active")}
          onRemove={() => remove(managing.id)}
          onResend={() => resend(managing.id)}
        />
      )}

      {/* toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-6 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-full bg-[color:var(--brand)] px-5 py-3 text-sm font-semibold text-white shadow-xl transition-all duration-300 ${
          toast ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
        }`}
      >
        <span className="grid h-5 w-5 place-items-center rounded-full bg-[color:var(--accent)] text-[color:var(--on-accent)]">
          <Icon name="check" className="h-3 w-3" />
        </span>
        {toast}
      </div>
    </div>
  );
}
