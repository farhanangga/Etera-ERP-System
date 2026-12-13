"use client";

import { useEffect, useMemo, useState } from "react";
import { useApi } from "@/lib/client-api";
import { Empty, Kpi, SearchBox, Select } from "@/components/purchasing/parts";
import Chip from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import { btnPrimary } from "@/components/ui/Modal";
import Reveal from "@/components/ui/Reveal";
import TaskModal, { type NewTask } from "./TaskModal";
import type { TaskStatus, TaskView, TasksData } from "./types";

const fmt = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
const statusLabel: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", done: "Done" };
const prioTone = { high: "red", normal: "soft", low: "soft" } as const;

function Bar({ value, tone }: { value: number; tone?: "bad" }) {
  return (
    <span className="block h-2 w-full overflow-hidden rounded-full bg-[color:var(--ink)]/10" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <span className={`block h-full rounded-full ${tone === "bad" ? "bg-[#c8362b]" : "bg-[color:var(--accent)]"}`} style={{ width: `${value}%` }} />
    </span>
  );
}

/* Tasks: Owner/Admin melihat semua divisi dan staf, ketua divisi melihat dan memberi task ke staf divisinya,
   staf melihat dan memperbarui progres tasknya sendiri. Aturan sebenarnya dijaga server. */
export default function TasksView({ data }: { data: TasksData }) {
  const { send, busy } = useApi();
  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState<"all" | "open" | TaskStatus | "overdue">("open");
  const [personF, setPersonF] = useState("all");
  const [divF, setDivF] = useState("all");
  const [modal, setModal] = useState<{ id?: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const me = data.me;
  const canAssign = data.assignable.length > 0;
  const manageOf = (t: TaskView) => data.scope === "all" || t.assignedByEmail === me.email || (data.scope === "division" && t.roleId === me.headOf?.roleId && t.assigneeEmail !== me.email);
  const progressOf = (t: TaskView) => t.assigneeEmail === me.email || manageOf(t);

  const mine = data.tasks.filter((t) => t.assigneeEmail === me.email);
  const open = (l: TaskView[]) => l.filter((t) => t.status !== "done");
  const all = data.tasks;
  const avg = all.length ? Math.round(all.reduce((s, t) => s + t.progress, 0) / all.length) : 0;

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return data.tasks
      .filter((x) => {
        if (statusF === "open" ? x.status === "done" : statusF === "overdue" ? !x.overdue : statusF !== "all" && x.status !== statusF) return false;
        if (personF !== "all" && x.assigneeEmail !== personF) return false;
        if (divF !== "all" && x.roleId !== divF) return false;
        return !t || x.title.toLowerCase().includes(t) || x.assigneeName.toLowerCase().includes(t);
      })
      .sort((a, b) => Number(a.status === "done") - Number(b.status === "done") || a.due.localeCompare(b.due));
  }, [data.tasks, q, statusF, personF, divF]);

  async function create(p: NewTask) {
    if (busy) return;
    const r = await send("POST", "tasks", p);
    if (!r.ok) return setToast(r.message);
    setModal(null);
    setToast("Task given");
  }
  async function save(id: string, p: Record<string, unknown>) {
    if (busy) return;
    const r = await send("PATCH", `tasks/${id}`, p);
    if (!r.ok) return setToast(r.message);
    setModal(null);
    setToast("Task updated");
  }
  async function remove(id: string) {
    if (busy) return;
    const r = await send("DELETE", `tasks/${id}`);
    if (!r.ok) return setToast(r.message);
    setModal(null);
    setToast("Task deleted");
  }

  const editing = modal?.id ? data.tasks.find((t) => t.id === modal.id) : undefined;
  const chips: [typeof statusF, string][] = [["open", "Open"], ["overdue", "Overdue"], ["done", "Done"], ["all", "All"]];
  const th = "text-xs font-bold uppercase tracking-wider text-[color:var(--muted)]";
  const card = "rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] shadow-sm";
  const scopeText = data.scope === "all" ? "Every division and person" : data.scope === "division" ? `Your division: ${me.headOf?.label}` : "Your own tasks";

  return (
    <div className="mx-auto grid max-w-[1320px] gap-5">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight sm:text-4xl">Tasks</h1>
            <span aria-hidden className="mt-3 block h-1.5 w-14 rounded-full bg-[color:var(--accent)]" />
            <p className="mt-3 max-w-xl text-[color:var(--muted)]">{scopeText}. {canAssign ? "Give tasks and follow progress." : "Update your progress so your head can follow along."}</p>
          </div>
          {canAssign && (
            <button type="button" onClick={() => setModal({})} className={btnPrimary}>
              <Icon name="plus" className="h-4 w-4" />
              New task
            </button>
          )}
        </div>
      </Reveal>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: "check" as const, label: data.scope === "self" ? "My open tasks" : "Open tasks", value: String(open(all).length), note: `${all.length - open(all).length} done` },
          { icon: "alert" as const, label: "Overdue", value: String(all.filter((t) => t.overdue).length), note: "Past the due date" },
          { icon: "reports" as const, label: "Average progress", value: `${avg}%`, note: `across ${all.length} task${all.length === 1 ? "" : "s"}` },
          { icon: "user" as const, label: "Assigned to me", value: String(open(mine).length), note: "still open" },
        ].map((k, i) => (
          <Reveal key={k.label} delay={60 + i * 60} className="h-full">
            <Kpi {...k} />
          </Reveal>
        ))}
      </div>

      {data.divisions.length > 0 && (
        <Reveal delay={120}>
          <section className={`${card} p-4 sm:p-5`}>
            <h2 className="text-lg font-black">{data.scope === "all" ? "Progress by division" : "Division progress"}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {data.divisions.map((d) => (
                <button key={d.roleId} type="button" onClick={() => setDivF(divF === d.roleId ? "all" : d.roleId)} aria-pressed={divF === d.roleId} className={`rounded-2xl border p-4 text-left transition-colors duration-200 ${divF === d.roleId ? "border-[color:var(--accent)] bg-[color:var(--accent)]/15" : "border-[color:var(--ink)]/10 hover:bg-[color:var(--accent)]/10"}`}>
                  <span className="flex items-center justify-between gap-2">
                    <b>{d.label}</b>
                    <span className="text-xs font-semibold text-[color:var(--muted)]">{d.members} people</span>
                  </span>
                  <span className="mt-1 block text-xs text-[color:var(--muted)]">{d.headName ? `Head: ${d.headName}` : "No head yet"}</span>
                  <span className="mt-3 block">
                    <Bar value={d.avgProgress} />
                  </span>
                  <span className="mt-2 flex justify-between text-xs font-semibold">
                    <span>{d.avgProgress}% · {d.done}/{d.total} done</span>
                    {d.overdue > 0 && <span className="text-[#9f2a20]">{d.overdue} overdue</span>}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {data.scope !== "self" && (
        <Reveal delay={160}>
          <section className={card}>
            <div className="p-4 sm:p-5">
              <h2 className="text-lg font-black">Progress by person</h2>
              <p className="text-sm text-[color:var(--muted)]">Click a person to see only their tasks.</p>
            </div>
            <div className="overflow-x-auto border-t border-[color:var(--ink)]/10">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className={th}>
                    <th className="py-3 pl-5 pr-3">Person</th>
                    <th className="px-3 py-3">Open</th>
                    <th className="px-3 py-3">Done</th>
                    <th className="px-3 py-3">Overdue</th>
                    <th className="w-56 py-3 pl-3 pr-5">Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {data.people
                    .filter((p) => divF === "all" || p.roleId === divF)
                    .map((p) => (
                      <tr key={p.email} onClick={() => setPersonF(personF === p.email ? "all" : p.email)} className={`cursor-pointer border-t border-[color:var(--ink)]/10 transition-colors duration-200 hover:bg-[color:var(--accent)]/10 ${personF === p.email ? "bg-[color:var(--accent)]/15" : ""}`}>
                        <td className="py-3 pl-5 pr-3">
                          <b className="block">{p.name}</b>
                          <span className="text-xs text-[color:var(--muted)]">{p.position ? `${p.position} · ` : ""}{p.roleLabel}</span>
                        </td>
                        <td className="px-3 py-3 tabular-nums">{p.todo + p.inProgress}</td>
                        <td className="px-3 py-3 tabular-nums">{p.done}</td>
                        <td className={`px-3 py-3 tabular-nums ${p.overdue ? "font-bold text-[#9f2a20]" : ""}`}>{p.overdue}</td>
                        <td className="py-3 pl-3 pr-5">
                          {p.total === 0 ? <span className="text-xs text-[color:var(--muted)]">No tasks yet</span> : (
                            <>
                              <Bar value={p.avgProgress} />
                              <span className="mt-1 block text-xs font-semibold">{p.avgProgress}% · {p.done}/{p.total} done</span>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        </Reveal>
      )}

      <Reveal delay={200}>
        <section className={card}>
          <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
            <SearchBox label="Search tasks" value={q} onChange={setQ} placeholder="Search task or person…" />
            {data.scope !== "self" && (
              <Select label="Person" value={personF} onChange={setPersonF}>
                <option value="all">Everyone</option>
                {data.people.map((p) => (
                  <option key={p.email} value={p.email}>
                    {p.name}
                  </option>
                ))}
              </Select>
            )}
            <div className="flex flex-wrap gap-2">
              {chips.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={statusF === id} onClick={() => setStatusF(id)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors duration-200 ${statusF === id ? "bg-[color:var(--brand)] text-white" : "bg-[color:var(--ink)]/[0.06] hover:bg-[color:var(--accent)]/30"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <ul className="divide-y divide-[color:var(--ink)]/10 border-t border-[color:var(--ink)]/10">
            {rows.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => setModal({ id: t.id })} className="grid w-full gap-2 px-4 py-4 text-left transition-colors duration-200 hover:bg-[color:var(--accent)]/10 sm:grid-cols-[1fr_220px] sm:items-center sm:px-5">
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <b className={t.status === "done" ? "line-through opacity-60" : ""}>{t.title}</b>
                      {t.priority === "high" && <Chip tone={prioTone.high}>High</Chip>}
                      {t.overdue && <Chip tone="red">Overdue</Chip>}
                      <Chip tone={t.status === "done" ? "brown" : t.status === "in_progress" ? "orange" : "soft"}>{statusLabel[t.status]}</Chip>
                    </span>
                    {t.description && <span className="mt-1 line-clamp-2 block text-sm text-[color:var(--muted)]">{t.description}</span>}
                    <span className="mt-1 block text-xs text-[color:var(--muted)]">
                      {data.scope !== "self" || t.assigneeEmail !== me.email ? `${t.assigneeName} · ${t.roleLabel} · ` : ""}Due {fmt(t.due)} · from {t.assignedByName}
                    </span>
                  </span>
                  <span>
                    <Bar value={t.progress} tone={t.overdue ? "bad" : undefined} />
                    <span className="mt-1 block text-xs font-semibold">{t.progress}%</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {rows.length === 0 && <Empty title="No tasks here" text={canAssign ? "Give a task with the New task button." : "Nothing assigned to you in this view."} />}
        </section>
      </Reveal>

      {modal && (!modal.id || editing) && (
        <TaskModal key={modal.id ?? "new"} today={data.today} assignable={data.assignable} task={editing} canManage={editing ? manageOf(editing) : true} canProgress={editing ? progressOf(editing) : false} onClose={() => setModal(null)} onCreate={create} onSave={save} onDelete={remove} />
      )}

      <div role="status" aria-live="polite" className={`fixed bottom-6 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-full bg-[color:var(--brand)] px-5 py-3 text-sm font-semibold text-white shadow-xl transition-all duration-300 ${toast ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}>
        <span className="grid h-5 w-5 place-items-center rounded-full bg-[color:var(--accent)] text-[color:var(--on-accent)]">
          <Icon name="check" className="h-3 w-3" />
        </span>
        {toast}
      </div>
    </div>
  );
}
