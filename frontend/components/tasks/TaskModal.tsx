"use client";

import { useState } from "react";
import Modal, { Field, btnGhost, btnPrimary, fieldCls } from "@/components/ui/Modal";
import type { TaskPriority, TaskStatus, TaskView, TasksData } from "./types";

export type NewTask = { title: string; description: string; assigneeEmail: string; due: string; priority: TaskPriority };

type Props = {
  today: string;
  assignable: TasksData["assignable"];
  /** kosong = task baru */
  task?: TaskView;
  /** boleh mengubah isi/menghapus (pemberi task, ketua divisi, Owner/Admin) */
  canManage: boolean;
  /** boleh memperbarui progres (penerima atau yang bisa mengelola) */
  canProgress: boolean;
  onClose: () => void;
  onCreate: (p: NewTask) => void;
  onSave: (id: string, p: Record<string, unknown>) => void;
  onDelete: (id: string) => void;
};

const fmt = (iso: string) => new Date(iso.slice(0, 10) + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

export default function TaskModal({ today, assignable, task, canManage, canProgress, onClose, onCreate, onSave, onDelete }: Props) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [assignee, setAssignee] = useState(task?.assigneeEmail ?? assignable[0]?.email ?? "");
  const [due, setDue] = useState(task?.due ?? today);
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? "normal");
  const [progress, setProgress] = useState(task?.progress ?? 0);
  const [note, setNote] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string>();

  function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (title.trim().length < 2) return setError("Enter a task title.");
    if (!due) return setError("Pick the due date.");
    if (!task) {
      if (!assignee) return setError("Choose who gets this task.");
      return onCreate({ title: title.trim(), description: description.trim(), assigneeEmail: assignee, due, priority });
    }
    const body: Record<string, unknown> = {};
    if (canManage) Object.assign(body, { title: title.trim(), description: description.trim(), due, priority, assigneeEmail: assignee });
    if (canProgress) {
      const status: TaskStatus = progress >= 100 ? "done" : progress > 0 ? "in_progress" : task.status === "in_progress" ? "in_progress" : "todo";
      Object.assign(body, { progress, status, ...(note.trim() ? { note: note.trim() } : {}) });
    }
    onSave(task.id, body);
  }

  const people = task && !assignable.some((a) => a.email === task.assigneeEmail) ? [{ email: task.assigneeEmail, name: task.assigneeName, position: task.position, roleId: task.roleId, roleLabel: task.roleLabel }, ...assignable] : assignable;
  const edit = !task || canManage;

  return (
    <Modal title={task ? "Task" : "New task"} size="lg" onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field id="t-title" label="Title">
          <input id="t-title" value={title} onChange={(e) => setTitle(e.target.value)} disabled={!edit} maxLength={120} className={`${fieldCls(!!error && title.trim().length < 2)} disabled:opacity-70`} />
        </Field>
        <Field id="t-desc" label="Details (optional)">
          <textarea id="t-desc" value={description} onChange={(e) => setDescription(e.target.value)} disabled={!edit} rows={3} maxLength={1000} className={`${fieldCls()} h-auto py-3 disabled:opacity-70`} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="t-who" label="Assigned to">
            <select id="t-who" value={assignee} onChange={(e) => setAssignee(e.target.value)} disabled={!edit} className={`${fieldCls()} cursor-pointer disabled:opacity-70`}>
              {people.map((a) => (
                <option key={a.email} value={a.email}>
                  {a.name}{a.position ? ` · ${a.position}` : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field id="t-due" label="Due date">
            <input id="t-due" type="date" value={due} min={task ? undefined : today} onChange={(e) => setDue(e.target.value)} disabled={!edit} className={`${fieldCls()} disabled:opacity-70`} />
          </Field>
          <Field id="t-prio" label="Priority">
            <select id="t-prio" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} disabled={!edit} className={`${fieldCls()} cursor-pointer disabled:opacity-70`}>
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
            </select>
          </Field>
        </div>

        {task && (
          <div className="grid gap-3 rounded-2xl border border-[color:var(--ink)]/12 bg-[color:var(--line-soft)] p-4">
            <p className="text-sm font-extrabold">
              Progress <span className="tabular-nums">{progress}%</span>
            </p>
            <input aria-label="Progress" type="range" min={0} max={100} step={5} value={progress} disabled={!canProgress} onChange={(e) => setProgress(Number(e.target.value))} className="w-full accent-[color:var(--accent)]" />
            {canProgress && (
              <Field id="t-note" label="Progress note (optional)">
                <input id="t-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="What did you finish?" className={fieldCls()} />
              </Field>
            )}
            <p className="text-xs text-[color:var(--muted)]">Given by {task.assignedByName} on {fmt(task.createdOn)}.</p>
            {task.updates.length > 0 && (
              <ul className="grid max-h-40 gap-2 overflow-y-auto text-xs">
                {task.updates.map((u, i) => (
                  <li key={i} className="rounded-lg bg-[color:var(--surface)] px-3 py-2">
                    <b>{u.by}</b> · {u.progress}% · {fmt(u.at)}
                    <span className="block text-[color:var(--muted)]">{u.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-[#c8362b]/10 px-4 py-2.5 text-sm font-semibold text-[#9f2a20]">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            {task && canManage &&
              (confirmDelete ? (
                <span className="flex items-center gap-2 text-sm font-semibold">
                  Delete this task?
                  <button type="button" onClick={() => onDelete(task.id)} className="rounded-full bg-[#c8362b] px-4 py-1.5 text-xs font-bold text-white">
                    Yes
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-full px-3 py-1.5 text-xs font-bold hover:bg-[color:var(--ink)]/[0.08]">
                    No
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="rounded-full px-4 py-2 text-sm font-bold text-[#9f2a20] hover:bg-[#c8362b]/10">
                  Delete
                </button>
              ))}
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className={btnGhost}>
              Close
            </button>
            {(edit || canProgress) && (
              <button type="submit" className={btnPrimary}>
                {task ? "Save" : "Give task"}
              </button>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
