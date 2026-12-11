"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/dashboard/app-context";
import { sendApi } from "@/lib/client-api";
import { Card, SaveBar, SettingsPage, Toast, Toggle, sameJson, useToast } from "./parts";
import type { NotifChannel, NotificationsData } from "./types";

type Prefs = Record<string, Record<NotifChannel, boolean>>;

function NotificationsForm({ data }: { data: NotificationsData }) {
  const { can } = useApp();
  const { toast, setToast } = useToast();

  /* hanya jenis yang boleh dilihat peran ini */
  const events = data.notifications.filter((n) => can(n.perm));
  const initialPrefs: Prefs = Object.fromEntries(data.notifications.map((n) => [n.id, { ...n.defaults }]));
  const [prefs, setPrefs] = useState<Prefs>(initialPrefs);
  const [prefsDraft, setPrefsDraft] = useState<Prefs>(initialPrefs);

  // pilihan milik pengguna ini dibaca dari server
  useEffect(() => {
    let alive = true;
    sendApi<{ notifications?: Prefs }>("GET", "me").then((res) => {
      if (!alive || !res.ok || !res.data.notifications) return;
      const merged: Prefs = { ...initialPrefs, ...res.data.notifications };
      setPrefs(merged);
      setPrefsDraft(merged);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function savePrefs(e: { preventDefault(): void }) {
    e.preventDefault();
    const res = await sendApi("PUT", "me/notifications", { prefs: prefsDraft });
    if (!res.ok) return setToast(res.message);
    setPrefs(prefsDraft);
    setToast("Notification preferences saved");
  }

  const setPref = (id: string, ch: NotifChannel, v: boolean) => setPrefsDraft((p) => ({ ...p, [id]: { ...p[id], [ch]: v } }));
  const setAllPrefs = (ch: NotifChannel, v: boolean) =>
    setPrefsDraft((p) => ({ ...p, ...Object.fromEntries(events.map((n) => [n.id, { ...p[n.id], [ch]: v }])) }));

  const prefsDirty = !sameJson(prefs, prefsDraft);

  return (
    <>
      <Card title="Notification preferences" text="Choose what you’re told about, and where. Only events relevant to your role are listed.">
        <form onSubmit={savePrefs}>
          {events.length === 0 ? (
            <p className="rounded-xl bg-[color:var(--accent)]/15 px-4 py-3 text-sm font-semibold text-[color:var(--muted)]">There are no notifications for your role yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <div className="md:hidden">
                <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-1 pb-2 text-[11px] font-bold">
                  {(["inApp", "email"] as NotifChannel[]).map((ch) => {
                    const all = events.every((n) => prefsDraft[n.id][ch]);
                    return (
                      <button key={ch} type="button" onClick={() => setAllPrefs(ch, !all)} className="text-[color:var(--accent-strong)] hover:underline">
                        {ch === "inApp" ? "In-app" : "Email"}: {all ? "turn all off" : "turn all on"}
                      </button>
                    );
                  })}
                </div>
                <ul className="divide-y divide-[color:var(--ink)]/10 border-t border-[color:var(--ink)]/10">
                  {events.map((n) => (
                    <li key={n.id} className="py-4">
                      <b className="block">{n.label}</b>
                      <span className="block text-xs text-[color:var(--muted)]">{n.description}</span>
                      <div className="mt-3 flex items-center gap-6">
                        {(["inApp", "email"] as NotifChannel[]).map((ch) => (
                          <span key={ch} className="flex items-center gap-2 text-xs font-bold text-[color:var(--muted)]">
                            <Toggle checked={prefsDraft[n.id][ch]} onChange={(v) => setPref(n.id, ch, v)} label={`${n.label} – ${ch === "inApp" ? "in-app" : "email"}`} />
                            {ch === "inApp" ? "In-app" : "Email"}
                          </span>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <table className="hidden w-full min-w-[520px] text-left text-sm md:table">
                <thead>
                  <tr className="text-xs font-bold uppercase tracking-wider text-[color:var(--muted)]">
                    <th className="py-2 pr-3">Event</th>
                    {(["inApp", "email"] as NotifChannel[]).map((ch) => {
                      const all = events.every((n) => prefsDraft[n.id][ch]);
                      return (
                        <th key={ch} className="w-28 px-3 py-2 text-center">
                          <span className="block">{ch === "inApp" ? "In-app" : "Email"}</span>
                          <button type="button" onClick={() => setAllPrefs(ch, !all)} className="mt-1 text-[11px] font-bold normal-case tracking-normal text-[color:var(--accent-strong)] hover:underline">
                            {all ? "Turn all off" : "Turn all on"}
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {events.map((n) => (
                    <tr key={n.id} className="border-t border-[color:var(--ink)]/10">
                      <td className="py-4 pr-3">
                        <b className="block">{n.label}</b>
                        <span className="text-xs text-[color:var(--muted)]">{n.description}</span>
                      </td>
                      {(["inApp", "email"] as NotifChannel[]).map((ch) => (
                        <td key={ch} className="px-3 py-4">
                          <span className="flex justify-center">
                            <Toggle checked={prefsDraft[n.id][ch]} onChange={(v) => setPref(n.id, ch, v)} label={`${n.label} – ${ch === "inApp" ? "in-app" : "email"}`} />
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <SaveBar dirty={prefsDirty} onReset={() => setPrefsDraft(prefs)} />
        </form>
      </Card>
      <Toast message={toast} />
    </>
  );
}

export default function NotificationsView({ data }: { data: NotificationsData }) {
  return (
    <SettingsPage title="Notifications" text="Control which alerts you get in the app and by email." perm="settings:view">
      <NotificationsForm data={data} />
    </SettingsPage>
  );
}
