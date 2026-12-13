/* Siapa boleh melihat, memberi, dan mengubah task. Dipakai store/actions.ts (aturan tulis) dan
   data/dashboard/tasks.ts (data yang dikirim ke halaman Tasks), jadi aturannya hanya ada di satu tempat.

   - Owner dan Admin (izin tasks:all): melihat semua task dan memberi task ke siapa saja.
   - Ketua divisi (ditunjuk Owner/Admin di Team & Roles): melihat dan memberi task ke staf divisinya.
   - Lainnya: hanya task sendiri, dan hanya bisa memperbarui progresnya. */
import type { Member } from "../types/dashboard/team";
import type { Task, TaskScope } from "../types/dashboard/tasks";
import type { Actor } from "./context";
import { effectivePerms, memberStore, roles } from "./index";

const lc = (s: string) => s.toLowerCase();
export const sameEmail = (a: string, b: string) => lc(a) === lc(b);

export const memberByEmail = (email: string): Member | undefined => memberStore.find((m) => sameEmail(m.email, email));
/** Peran (divisi) yang dipimpin email ini, bila ada */
export const headRoleOf = (email: string) => roles.find((r) => r.headEmail && sameEmail(r.headEmail, email));
export const hasAll = (a: Actor) => effectivePerms(a.email, a.role).includes("tasks:all");

export const scopeOf = (a: Actor): TaskScope => (hasAll(a) ? "all" : headRoleOf(a.email) ? "division" : "self");

/** Anggota aktif yang boleh diberi task oleh akun ini */
export function assignableFor(a: Actor): Member[] {
  const active = memberStore.filter((m) => m.status === "active");
  if (hasAll(a)) return active;
  const head = headRoleOf(a.email);
  return head ? active.filter((m) => m.role === head.id && !sameEmail(m.email, a.email)) : [];
}

/** Ketua divisi dari penerima task ini (bukan penerimanya sendiri) */
const isHeadOfAssignee = (a: Actor, t: Task) => {
  const assignee = memberByEmail(t.assigneeEmail);
  const head = headRoleOf(a.email);
  return !!assignee && !!head && assignee.role === head.id && !sameEmail(a.email, t.assigneeEmail);
};

export const isAssignee = (a: Actor, t: Task) => sameEmail(a.email, t.assigneeEmail);

export const canSeeTask = (a: Actor, t: Task) => hasAll(a) || isAssignee(a, t) || sameEmail(a.email, t.assignedByEmail) || isHeadOfAssignee(a, t);

/** Mengubah isi task (judul, tenggat, penerima) atau menghapusnya */
export const canManageTask = (a: Actor, t: Task) => hasAll(a) || sameEmail(a.email, t.assignedByEmail) || isHeadOfAssignee(a, t);

/** Memperbarui progres dan status: penerima task, atau yang boleh mengelolanya */
export const canUpdateProgress = (a: Actor, t: Task) => isAssignee(a, t) || canManageTask(a, t);
