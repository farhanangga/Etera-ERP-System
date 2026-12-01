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
          <div key={k.label} className="rounded-[24px] border border-[#1f1218]/10 bg-white p-5 shadow-sm">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#ff9d66]/25">
              <Icon name={k.icon} className="h-5 w-5" />
            </span>
            <p className="mt-4 text-sm font-semibold text-[#5d4a52]">{k.label}</p>
            <p className="mt-1 text-2xl font-black tracking-tight">{k.value}</p>
          </div>
        ))}
      </div>

      <Card title="Details">
        <dl className="divide-y divide-[#1f1218]/10">
          {data.details.map((d) => (
            <div key={d.label} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3 first:pt-0 last:pb-0">
              <dt className="text-sm font-semibold text-[#5d4a52]">{d.label}</dt>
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
                <span className="text-xs font-semibold text-[#5d4a52]">{fmtDate(r.date)}</span>
              </p>
              <ul className="mt-2 grid gap-1.5 text-sm text-[#5d4a52]">
                {r.notes.map((n) => (
                  <li key={n} className="flex items-start gap-2">
                    <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-[#e8641f]" />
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
