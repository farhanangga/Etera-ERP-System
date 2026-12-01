"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { btnGhost } from "@/components/ui/Modal";
import Chip from "@/components/ui/Chip";
import { Card, SaveBar, SettingsPage, Toast, Toggle, sameJson, useToast } from "./parts";
import type { ThemeColor, ThemeData } from "./types";

const HEX_RE = /^#[0-9a-f]{6}$/i;

/* Tampilan statis dulu: pilihan warna hanya mengubah pratinjau di halaman ini
   dan belum diterapkan ke aplikasi. */
function ThemeForm({ data }: { data: ThemeData }) {
  const { toast, setToast } = useToast();
  const initial = { colors: data.colors.map((c) => c.value), darkMode: data.darkMode };
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);

  const dirty = !sameJson(saved, draft);
  const setColor = (i: number, value: string) => setDraft((d) => ({ ...d, colors: d.colors.map((c, k) => (k === i ? value : c)) }));
  const validHex = (v: string) => HEX_RE.test(v);

  const [primary, accent, background] = draft.colors.map((c, i) => (validHex(c) ? c : initial.colors[i]!)) as [string, string, string];
  const pageBg = draft.darkMode ? primary : background;
  const pageFg = draft.darkMode ? background : primary;

  function save(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!draft.colors.every(validHex)) return;
    setSaved(draft);
    setToast("Theme saved");
  }

  const reset = () => setDraft({ colors: data.colors.map((c) => c.value), darkMode: data.darkMode });
  const isDefault = sameJson(draft, { colors: data.colors.map((c) => c.value), darkMode: data.darkMode });

  return (
    <form onSubmit={save} noValidate className="grid gap-5">
      <p className="flex items-start gap-3 rounded-2xl bg-[#ff9d66]/15 px-4 py-3 text-sm font-semibold text-[#5d4a52]">
        <Icon name="info" className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#1f1218]" />
        <span>
          <Chip tone="orange">Preview only</Chip> <span className="ml-1">Theme colors are static for now. Changes below only update the preview and are not applied to the app yet.</span>
        </span>
      </p>

      <Card title="Brand colors" text="Three main colors used across ETERA.">
        <ul className="divide-y divide-[#1f1218]/10">
          {data.colors.map((c: ThemeColor, i) => {
            const bad = !validHex(draft.colors[i]!);
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-4 py-4 first:pt-0 last:pb-0">
                <input
                  type="color"
                  aria-label={`${c.label} color`}
                  value={validHex(draft.colors[i]!) ? draft.colors[i] : initial.colors[i]}
                  onChange={(e) => setColor(i, e.target.value)}
                  className="h-11 w-11 shrink-0 cursor-pointer rounded-full border border-[#1f1218]/15 bg-transparent p-0.5 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0 [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border-0"
                />
                <span className="min-w-0 flex-1 leading-tight">
                  <b className="block text-[15px]">{c.label}</b>
                  <span className="mt-0.5 block text-sm text-[#5d4a52]">{c.hint}</span>
                </span>
                <label className="w-32">
                  <span className="sr-only">{c.label} hex code</span>
                  <input
                    value={draft.colors[i]}
                    onChange={(e) => setColor(i, e.target.value)}
                    maxLength={7}
                    spellCheck={false}
                    aria-invalid={bad}
                    className={`h-11 w-full rounded-xl border bg-white px-4 text-sm font-semibold uppercase outline-none transition focus:ring-4 ${
                      bad ? "border-[#c8362b] focus:ring-[#c8362b]/20" : "border-[#1f1218]/15 hover:border-[#1f1218]/30 focus:border-[#ff9d66] focus:ring-[#ff9d66]/25"
                    }`}
                  />
                </label>
              </li>
            );
          })}
        </ul>
        <div className="mt-5 flex justify-end">
          <button type="button" onClick={reset} disabled={isDefault} className={`${btnGhost} disabled:pointer-events-none disabled:opacity-50`}>
            Reset to default
          </button>
        </div>
      </Card>

      <Card title="Appearance">
        <div className="flex items-center gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#ff9d66]/25">
            <Icon name="moon" className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <b className="block text-[15px]">Dark mode</b>
            <span className="mt-0.5 block text-sm text-[#5d4a52]">Use the primary color as the page background.</span>
          </span>
          <Toggle checked={draft.darkMode} onChange={(v) => setDraft({ ...draft, darkMode: v })} label="Dark mode" />
        </div>
      </Card>

      <Card title="Preview">
        <div className="overflow-hidden rounded-2xl border border-[#1f1218]/10" aria-label="Theme preview">
          <div className="flex h-44">
            <div className="flex w-16 shrink-0 flex-col items-center gap-2.5 py-4 sm:w-24" style={{ backgroundColor: draft.darkMode ? "#000000" : primary }}>
              <span className="h-6 w-6 rounded-full" style={{ backgroundColor: accent }} />
              <span className="h-1.5 w-8 rounded-full opacity-60 sm:w-12" style={{ backgroundColor: background }} />
              <span className="h-1.5 w-8 rounded-full opacity-60 sm:w-12" style={{ backgroundColor: background }} />
              <span className="h-1.5 w-8 rounded-full sm:w-12" style={{ backgroundColor: accent }} />
            </div>
            <div className="flex flex-1 flex-col justify-center gap-3 p-5 transition-colors duration-300" style={{ backgroundColor: pageBg, color: pageFg }}>
              <p className="text-base font-black">Dashboard</p>
              <span className="h-1.5 w-24 rounded-full" style={{ backgroundColor: accent }} />
              <p className="text-xs opacity-70">Sales, stock, and cash in one place.</p>
              <span className="inline-flex w-fit rounded-full px-4 py-1.5 text-xs font-bold" style={{ backgroundColor: accent, color: primary }}>
                New sale
              </span>
            </div>
          </div>
        </div>
        <SaveBar dirty={dirty} onReset={() => setDraft(saved)} />
      </Card>

      <Toast message={toast} />
    </form>
  );
}

export default function ThemeView({ data }: { data: ThemeData }) {
  return (
    <SettingsPage title="Theme color" text="Pick the colors ETERA uses, and switch dark mode on or off." perm="settings:view">
      <ThemeForm data={data} />
    </SettingsPage>
  );
}
