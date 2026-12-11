"use client";

import Chip from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import { Card, SettingsPage } from "./parts";
import type { AboutData } from "./types";

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function About({ data }: { data: AboutData }) {
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { icon: "info" as const, label: "Version", value: `v${data.version}` },
          { icon: "clock" as const, label: "Last updated", value: fmtDate(data.lastUpdated) },
        ].map((k) => (
          <div key={k.label} className="rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-5 shadow-sm">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[color:var(--accent)]/25">
              <Icon name={k.icon} className="h-5 w-5" />
            </span>
            <p className="mt-4 text-sm font-semibold text-[color:var(--muted)]">{k.label}</p>
            <p className="mt-1 text-2xl font-black tracking-tight">{k.value}</p>
          </div>
        ))}
      </div>

      <Card title="Details">
        <dl className="divide-y divide-[color:var(--ink)]/10">
          {data.details.map((d) => (
            <div key={d.label} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3 first:pt-0 last:pb-0">
              <dt className="text-sm font-semibold text-[color:var(--muted)]">{d.label}</dt>
              <dd className="text-sm font-bold">{d.value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card title="What’s new">
        <ol className="grid gap-5">
          {data.releases.map((r, i) => (
            <li key={r.version}>
              <p className="flex flex-wrap items-center gap-2">
                <b className="text-[15px]">v{r.version}</b>
                {i === 0 && <Chip tone="orange">Latest</Chip>}
                <span className="text-xs font-semibold text-[color:var(--muted)]">{fmtDate(r.date)}</span>
              </p>
              <ul className="mt-2 grid gap-1.5 text-sm text-[color:var(--muted)]">
                {r.notes.map((n) => (
                  <li key={n} className="flex items-start gap-2">
                    <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--accent-strong)]" />
                    {n}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}

export default function AboutView({ data }: { data: AboutData }) {
  return (
    <SettingsPage title="Website information" text="Version, last update, and general details about this site." perm="settings:view">
      <About data={data} />
    </SettingsPage>
  );
}
