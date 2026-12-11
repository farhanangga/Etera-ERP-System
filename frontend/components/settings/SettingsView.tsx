"use client";

import Link from "next/link";
import { useApp } from "@/components/dashboard/app-context";
import { Icon } from "@/components/ui/Icon";
import Reveal from "@/components/ui/Reveal";
import { NoAccess, PageHeader } from "./parts";
import type { SettingsItem } from "./types";

/** Halaman utama Settings: daftar pengaturan, tiap baris membuka halamannya sendiri */
export default function SettingsView({ items }: { items: SettingsItem[] }) {
  const { can, signOut } = useApp();

  if (!can("settings:view")) return <NoAccess what="Settings" />;

  const visible = items.filter((i) => can(i.perm));

  return (
    <div className="mx-auto grid max-w-[1320px] gap-5">
      <PageHeader back={false} title="Settings" text="Manage your workspace, notifications, appearance, and account." />

      <Reveal delay={120}>
        <ul className="divide-y divide-[color:var(--ink)]/10 overflow-hidden rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] shadow-sm">
          {visible.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="group flex items-center gap-4 px-5 py-4 transition-colors duration-200 hover:bg-[color:var(--accent)]/10 sm:px-6">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[color:var(--accent)]/25 transition-colors duration-200 group-hover:bg-[color:var(--accent)]">
                  <Icon name={item.icon} className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <b className="block text-[15px]">{item.title}</b>
                  <span className="mt-0.5 block text-sm text-[color:var(--muted)]">{item.description}</span>
                </span>
                <Icon name="chevron" className="h-5 w-5 shrink-0 -rotate-90 text-[color:var(--muted)] transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </Reveal>

      <Reveal delay={200}>
        <div className="overflow-hidden rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] shadow-sm">
          <button
            type="button"
            onClick={signOut}
            className="group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors duration-200 hover:bg-[#c8362b]/10 sm:px-6"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#c8362b]/10 text-[#9f2a20]">
              <Icon name="logout" className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <b className="block text-[15px] text-[#9f2a20]">Sign out</b>
              <span className="mt-0.5 block text-sm text-[color:var(--muted)]">End your session on this device.</span>
            </span>
          </button>
        </div>
      </Reveal>
    </div>
  );
}
