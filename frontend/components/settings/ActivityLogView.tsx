"use client";

import { Fragment, useMemo, useState } from "react";
import { useApp } from "@/components/dashboard/app-context";
import Chip from "@/components/ui/Chip";
import { Empty, Pager, SearchBox, Select } from "@/components/purchasing/parts";
import { SettingsPage } from "./parts";
import type { ActivityData, ActivityEntry } from "./types";

const PAGE_SIZE = 50;
const TZ = "Asia/Jakarta";

const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ });
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "U";

function ActivityLog({ data }: { data: ActivityData }) {
  const { user, can } = useApp();
  const seeAll = can("team:manage"); // Owner dan Admin melihat semua; peran lain hanya aktivitasnya sendiri

  const [module, setModule] = useState("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const labels = useMemo(() => Object.fromEntries(data.modules.map((m) => [m.value, m.label])), [data.modules]);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return data.entries
      .filter((e) => seeAll || e.who === user.name)
      .filter((e) => module === "all" || e.module === module)
      .filter((e) => !term || `${e.who} ${e.text}`.toLowerCase().includes(term))
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
  }, [data.entries, seeAll, user.name, module, q]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const slice = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const filtered = module !== "all" || q.trim() !== "";

  const clear = () => {
    setModule("all");
    setQ("");
    setPage(1);
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <SearchBox label="Search activity" value={q} onChange={(v) => (setQ(v), setPage(1))} placeholder="Search activity…" />
        <Select label="Filter by module" value={module} onChange={(v) => (setModule(v), setPage(1))}>
          <option value="all">All modules</option>
          {data.modules.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </Select>
        {!seeAll && <p className="text-xs font-semibold text-[color:var(--muted)] sm:ml-auto">Showing your own activity only.</p>}
      </div>

      <div className="overflow-hidden rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] shadow-sm">
        {slice.length === 0 ? (
          <Empty
            title="No activity found"
            text={filtered ? "Try another keyword or module." : "Actions in your workspace will show up here."}
            onClear={filtered ? clear : undefined}
          />
        ) : (
          <ul>
            {slice.map((e: ActivityEntry, i) => {
              const newDay = i === 0 || dayKey(slice[i - 1]!.time) !== dayKey(e.time);
              return (
                <Fragment key={e.id}>
                  {newDay && (
                    <li className={`bg-[color:var(--ink)]/[0.04] px-5 py-2 text-xs font-bold uppercase tracking-wider text-[color:var(--muted)] sm:px-6 ${i > 0 ? "border-t border-[color:var(--ink)]/10" : ""}`}>
                      {dayLabel(e.time)}
                    </li>
                  )}
                  <li className="flex items-center gap-3 border-t border-[color:var(--ink)]/10 px-5 py-3.5 first:border-t-0 sm:gap-4 sm:px-6">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[color:var(--accent)]/25 text-xs font-black">{initials(e.who)}</span>
                    <p className="min-w-0 flex-1 text-sm leading-snug">
                      <b>{e.who}</b> {e.text}
                    </p>
                    <span className="hidden sm:block">
                      <Chip tone="soft">{labels[e.module] ?? e.module}</Chip>
                    </span>
                    <time dateTime={e.time} className="w-11 shrink-0 text-right text-xs font-semibold text-[color:var(--muted)]">
                      {clock(e.time)}
                    </time>
                  </li>
                </Fragment>
              );
            })}
          </ul>
        )}
        <Pager page={current} size={PAGE_SIZE} total={rows.length} onPage={setPage} />
      </div>
    </div>
  );
}

export default function ActivityLogView({ data }: { data: ActivityData }) {
  return (
    <SettingsPage title="Activity log" text="A record of who did what across your workspace." perm="activity:view">
      <ActivityLog data={data} />
    </SettingsPage>
  );
}
