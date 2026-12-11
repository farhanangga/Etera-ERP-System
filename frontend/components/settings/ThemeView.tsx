"use client";

import { useState } from "react";
import { useApp } from "@/components/dashboard/app-context";
import { useApi } from "@/lib/client-api";
import Chip from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import { btnGhost, btnPrimary } from "@/components/ui/Modal";
import { Card, SettingsPage, Toast, Toggle, sameJson, useToast } from "./parts";
import type { ThemeData, ThemePalette, ThemePreset } from "./types";

/* Memilih kelompok warna mengubah pratinjau di halaman ini. Setelah disimpan, tema berlaku untuk
   seluruh aplikasi dan semua anggota perusahaan (disimpan per perusahaan; hanya yang punya izin
   settings:company yang boleh mengubahnya). */

function Swatches({ colors }: { colors: ThemePalette }) {
  return (
    <span className="flex items-center" aria-hidden>
      {[colors.primary, colors.accent, colors.background].map((c, i) => (
        <span key={i} className="-ml-1.5 h-7 w-7 rounded-full border-2 border-[color:var(--surface)] shadow-sm ring-1 ring-[color:var(--ink)]/15 first:ml-0" style={{ backgroundColor: c }} />
      ))}
    </span>
  );
}

function PresetGrid({
  label,
  presets,
  value,
  onChange,
  disabled,
}: {
  label: string;
  presets: ThemePreset[];
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled}
      className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-4 ${disabled ? "pointer-events-none opacity-50" : ""}`}
    >
      {presets.map((p) => {
        const on = p.id === value;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(p.id)}
            className={`relative rounded-2xl border p-4 text-left transition-all duration-200 ${
              on ? "border-[color:var(--accent)] bg-[color:var(--accent)]/10 ring-4 ring-[color:var(--accent)]/25" : "border-[color:var(--ink)]/10 bg-[color:var(--surface)] hover:border-[color:var(--ink)]/30"
            }`}
          >
            <Swatches colors={p.colors} />
            <b className="mt-3 block text-[15px]">{p.name}</b>
            <span className="mt-0.5 block text-sm text-[color:var(--muted)]">{p.description}</span>
            {on && (
              <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-[color:var(--brand)] text-white">
                <Icon name="check" className="h-3.5 w-3.5" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function Preview({ colors, dark }: { colors: ThemePalette; dark: boolean }) {
  const text = dark ? "#f6eef1" : colors.primary;
  return (
    <div className="overflow-hidden rounded-2xl border border-[color:var(--ink)]/10" aria-label="Theme preview">
      <div className="flex h-28">
        <div className="flex w-14 shrink-0 flex-col items-center gap-2 py-3 sm:w-24" style={{ backgroundColor: colors.primary }}>
          <span className="h-5 w-5 rounded-full" style={{ backgroundColor: colors.accent }} />
          <span className="h-1.5 w-8 rounded-full bg-[color:var(--surface)]/60 sm:w-12" />
          <span className="h-1.5 w-8 rounded-full bg-[color:var(--surface)]/60 sm:w-12" />
          <span className="h-1.5 w-8 rounded-full sm:w-12" style={{ backgroundColor: colors.accent }} />
        </div>
        <div className="flex flex-1 flex-col justify-center gap-2.5 px-5 transition-colors duration-300" style={{ backgroundColor: colors.background, color: text }}>
          <p className="text-base font-black">Dashboard</p>
          <span className="h-1.5 w-24 rounded-full" style={{ backgroundColor: colors.accent }} />
          <span className="inline-flex w-fit rounded-full px-4 py-1.5 text-xs font-bold" style={{ backgroundColor: colors.accent, color: dark ? colors.background : colors.primary }}>
            New sale
          </span>
        </div>
      </div>
    </div>
  );
}

function ThemeForm({ data }: { data: ThemeData }) {
  const { toast, setToast } = useToast();
  const { send, busy } = useApi();
  const { can } = useApp();
  const canEdit = can("settings:company");
  const [saved, setSaved] = useState(data.selected);
  const [draft, setDraft] = useState(data.selected);

  const dirty = !sameJson(saved, draft);
  const light = data.light.find((p) => p.id === draft.light) ?? data.light[0]!;
  const dark = data.dark.find((p) => p.id === draft.dark) ?? data.dark[0]!;
  const active = draft.darkMode ? dark : light;

  async function save(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!canEdit || busy) return;
    const res = await send("PUT", "settings/theme", draft); // setelah tersimpan, halaman diambil ulang dan warna langsung berlaku
    if (!res.ok) return setToast(res.message);
    setSaved(draft);
    setToast("Theme saved");
  }

  return (
    <form onSubmit={save} className="grid gap-5">
      {/* pratinjau: menempel di bawah topbar supaya tetap terlihat saat memilih tema */}
      <section className="sticky top-[76px] z-20 self-start rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-4 shadow-[0_12px_28px_-18px_rgba(31,18,24,.45)] sm:p-5">
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="mr-auto leading-tight">
            <h2 className="text-lg font-black tracking-tight">Preview</h2>
            <p className="text-sm text-[color:var(--muted)]">
              {active.name} · {draft.darkMode ? "Dark mode" : "Light"}
            </p>
          </div>
          <button type="button" onClick={() => setDraft(saved)} disabled={!dirty} className={`${btnGhost} px-4! py-2! disabled:pointer-events-none disabled:opacity-50`}>
            Discard
          </button>
          <button type="submit" disabled={!dirty || !canEdit || busy} className={`${btnPrimary} px-4! py-2! disabled:pointer-events-none disabled:opacity-50`}>
            Save changes
          </button>
        </div>
        <Preview colors={active.colors} dark={draft.darkMode} />
      </section>

      <p className="flex items-start gap-3 rounded-2xl bg-[color:var(--accent)]/15 px-4 py-3 text-sm font-semibold text-[color:var(--muted)]">
        <Icon name="info" className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[color:var(--ink)]" />
        <span>
          <Chip tone="orange">{canEdit ? "Applies to everyone" : "View only"}</Chip>{" "}
          <span className="ml-1">
            {canEdit ? "Saving changes the colors of the whole app for everyone in your company." : "Only an Owner or Admin can change the company theme. You can still try the colors in the preview."}
          </span>
        </span>
      </p>

      <Card title="Color theme" text="Pick one of the ready-made color groups for the light appearance.">
        <PresetGrid label="Light color theme" presets={data.light} value={draft.light} onChange={(id) => setDraft({ ...draft, light: id })} />
      </Card>

      <Card title="Dark mode">
        <div className="flex items-center gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[color:var(--accent)]/25">
            <Icon name="moon" className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <b className="block text-[15px]">Use dark mode</b>
            <span className="mt-0.5 block text-sm text-[color:var(--muted)]">{draft.darkMode ? "Choose a dark color group below." : "Turn on to choose a dark color group."}</span>
          </span>
          <Toggle checked={draft.darkMode} onChange={(v) => setDraft({ ...draft, darkMode: v })} label="Dark mode" />
        </div>
        <div className="mt-5">
          <PresetGrid label="Dark color theme" presets={data.dark} value={draft.dark} onChange={(id) => setDraft({ ...draft, dark: id })} disabled={!draft.darkMode} />
        </div>
      </Card>

      <Toast message={toast} />
    </form>
  );
}

export default function ThemeView({ data }: { data: ThemeData }) {
  return (
    <SettingsPage title="Theme color" text="Choose a ready-made color group, for light and dark mode." perm="settings:view">
      <ThemeForm data={data} />
    </SettingsPage>
  );
}
