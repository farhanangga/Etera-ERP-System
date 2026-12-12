/* Sumber data endpoint GET /api/dashboard/tasks. Semua angka dihitung dari task di src/store:
   - Owner/Admin: semua task, progres tiap divisi, dan progres tiap staf.
   - Ketua divisi: task dan progres staf di divisinya.
   - Staf: task dan progres sendiri.
   Aturan akses ada di store/taskAccess.ts (dipakai juga untuk aksi tulis). */
import type { DivisionProgress, PersonProgress, TasksData, TaskView } from "../../types/dashboard/tasks";
import { TODAY, employees, memberStore, roles, tasks } from "../../store";
import { currentActor } from "../../store/context";
import { assignableFor, canSeeTask, headRoleOf, memberByEmail, sameEmail, scopeOf } from "../../store/taskAccess";
import { daysBetween } from "../../store/util";

const roleLabel = (id: string) => roles.find((r) => r.id === id)?.label ?? id;
const positionOf = (email: string) => employees.find((e) => sameEmail(e.email, email))?.position ?? "";
const mean = (xs: number[]) => (xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : 0);

export function viewOf(t: (typeof tasks)[number]): TaskView {
  const m = memberByEmail(t.assigneeEmail);
  return {
    ...t,
    assigneeName: m?.name || t.assigneeEmail,
    roleId: m?.role ?? "",
    roleLabel: m ? roleLabel(m.role) : "",
    position: positionOf(t.assigneeEmail),
    overdue: t.status !== "done" && t.due < TODAY,
    daysLeft: daysBetween(TODAY, t.due),
  };
}

function personProgress(email: string): PersonProgress | undefined {
  const m = memberByEmail(email);
  if (!m) return undefined;
  const mine = tasks.filter((t) => sameEmail(t.assigneeEmail, email));
  const done = mine.filter((t) => t.status === "done").length;
  return {
    email: m.email,
    name: m.name || m.email,
    position: positionOf(m.email),
    roleId: m.role,
    roleLabel: roleLabel(m.role),
    total: mine.length,
    todo: mine.filter((t) => t.status === "todo").length,
    inProgress: mine.filter((t) => t.status === "in_progress").length,
    done,
    overdue: mine.filter((t) => t.status !== "done" && t.due < TODAY).length,
    avgProgress: mean(mine.map((t) => t.progress)),
    completion: mine.length ? Math.round((done / mine.length) * 100) : 0,
  };
}

export default function build(): TasksData {
  const actor = currentActor();
  const empty: TasksData = { today: TODAY, scope: "self", me: { email: "", name: "", roleId: "", roleLabel: "" }, assignable: [], tasks: [], people: [], divisions: [] };
  if (!actor) return empty;

  const scope = scopeOf(actor);
  const head = headRoleOf(actor.email);
  const meMember = memberByEmail(actor.email);

  const visible = tasks.filter((t) => canSeeTask(actor, t));

  // siapa yang ditampilkan di tabel "progres staf"
  const active = memberStore.filter((m) => m.status === "active");
  const peopleEmails =
    scope === "all" ? active.map((m) => m.email) : scope === "division" && head ? active.filter((m) => m.role === head.id && !sameEmail(m.email, actor.email)).map((m) => m.email) : [actor.email];
  const people = peopleEmails.map(personProgress).filter((p): p is PersonProgress => !!p);

  // progres tiap divisi (peran): Owner/Admin melihat semua, ketua divisi hanya divisinya
  const divisionRoles = scope === "all" ? roles : scope === "division" && head ? [head] : [];
  const divisions: DivisionProgress[] = divisionRoles
    .map((r) => {
      const members = active.filter((m) => m.role === r.id);
      const set = tasks.filter((t) => members.some((m) => sameEmail(m.email, t.assigneeEmail)));
      const headMember = r.headEmail ? memberByEmail(r.headEmail) : undefined;
      return {
        roleId: r.id,
        label: r.label,
        ...(headMember ? { headName: headMember.name || headMember.email, headEmail: headMember.email } : {}),
        members: members.length,
        total: set.length,
        done: set.filter((t) => t.status === "done").length,
        overdue: set.filter((t) => t.status !== "done" && t.due < TODAY).length,
        avgProgress: mean(set.map((t) => t.progress)),
      };
    })
    // Owner/Admin hanya ditampilkan bila punya task
    .filter((d) => d.members > 0 && (d.total > 0 || (d.roleId !== "owner" && d.roleId !== "admin")));

  return {
    today: TODAY,
    scope,
    me: { email: actor.email, name: meMember?.name || actor.name, roleId: actor.role, roleLabel: roleLabel(actor.role), ...(head ? { headOf: { roleId: head.id, label: head.label } } : {}) },
    assignable: assignableFor(actor).map((m) => ({ email: m.email, name: m.name || m.email, position: positionOf(m.email), roleId: m.role, roleLabel: roleLabel(m.role) })),
    tasks: visible.map(viewOf),
    people,
    divisions,
  };
}
