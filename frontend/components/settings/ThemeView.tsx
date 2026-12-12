"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/components/dashboard/app-context";
import { sendApi } from "@/lib/client-api";
import Chip from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import { Card, SettingsPage, Toast, useToast } from "./parts";
import type { ThemeData, ThemePalette, ThemePreset } from "./types";

/* Satu daftar 12 tema (6 terang + 6 gelap). Memilih tema gelap otomatis menjadikan aplikasi bermode
   gelap, jadi tidak ada saklar terpisah. Di layar lebar, daftar ada di kiri dan pratinjau di kanan;
   di layar kecil pratinjau disembunyikan. Sekali klik, tema langsung disimpan untuk akun yang login
   saja (akun lain tidak berubah). */

function Swatches({ colors }: { colors: ThemePalette }) {
  return (
    <span className="flex items-center" aria-hidden>
      {[colors.primary, colors.accent, colors.background].map((c, i) => (
        <span key={i} className="-ml-1.5 h-7 w-7 rounded-full border-2 border-[color:var(--surface)] shadow-sm ring-1 ring-[color:var(--ink)]/15 first:ml-0" style={{ backgroundColor: c }} />
      ))}
    </span>
  );
}

function ThemeCard({ preset, dark, on, onPick }: { preset: ThemePreset; dark: boolean; on: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={`relative rounded-2xl border p-4 text-left transition-all duration-200 ${
        on ? "border-[color:var(--accent)] bg-[color:var(--accent)]/10 ring-4 ring-[color:var(--accent)]/25" : "border-[color:var(--ink)]/10 bg-[color:var(--surface)] hover:border-[color:var(--ink)]/30"
      }`}
    >
      <Swatches colors={preset.colors} />
      <b className="mt-3 flex flex-wrap items-center gap-2 text-[15px]">
        {preset.name}
        {dark && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[color:var(--ink)]/10 px-2 py-0.5 text-[11px] font-bold">
            <Icon name="moon" className="h-3 w-3" />
            Dark mode
          </span>
        )}
      </b>
      <span className="mt-0.5 block text-sm text-[color:var(--muted)]">{preset.description}</span>
      {on && (
        <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-[color:var(--brand)] text-white">
          <Icon name="check" className="h-3.5 w-3.5" />
        </span>
      )}
    </button>
  );
}

/** Pratinjau: dashboard mini dengan warna tema yang sedang dipilih */
function Preview({ preset, dark }: { preset: ThemePreset; dark: boolean }) {
  const { primary, accent, background } = preset.colors;
  const page = background;
  const card = dark ? primary : "#ffffff";
  const ink = dark ? "#f4eef1" : primary;
  const muted = dark ? "rgba(244,238,241,.6)" : `${primary}99`;
  const side = dark ? `color-mix(in srgb, ${primary} 80%, #ffffff)` : primary;
  const onAccent = dark ? background : primary;
  const bars = [38, 62, 46, 80, 58, 92, 70];
  return (
    <div className="overflow-hidden rounded-2xl border border-[color:var(--ink)]/10" aria-label={`Preview of ${preset.name}`}>
      <div className="flex h-[300px]">
        <div className="flex w-24 shrink-0 flex-col gap-2 p-3" style={{ backgroundColor: side }}>
          <span className="mb-2 flex items-center gap-1.5">
            <span className="h-5 w-5 rounded-full" style={{ backgroundColor: accent }} />
            <span className="h-2 w-10 rounded-full bg-white/70" />
          </span>
          {["Dashboard", "Inventory", "Sales", "Finance", "HR"].map((l, i) => (
            <span key={l} className="rounded-lg px-2 py-1.5 text-[10px] font-bold" style={i === 0 ? { backgroundColor: accent, color: onAccent } : { color: "rgba(255,255,255,.75)" }}>
              {l}
            </span>
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-3 p-4 transition-colors duration-300" style={{ backgroundColor: page, color: ink }}>
          <div className="flex items-center justify-between">
            <p className="text-sm font-black">Dashboard</p>
            <span className="rounded-full px-3 py-1 text-[10px] font-bold" style={{ backgroundColor: accent, color: onAccent }}>
              New sale
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["Sales", "Rp 436 jt"],
              ["Orders", "128"],
            ].map(([l, v]) => (
              <div key={l} className="rounded-xl p-2.5" style={{ backgroundColor: card, border: `1px solid ${dark ? "rgba(255,255,255,.12)" : `${primary}1f`}` }}>
                <p className="text-[10px] font-semibold" style={{ color: muted }}>
                  {l}
                </p>
                <p className="text-sm font-black">{v}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-1 items-end gap-1.5 rounded-xl p-3" style={{ backgroundColor: card, border: `1px solid ${dark ? "rgba(255,255,255,.12)" : `${primary}1f`}` }}>
            {bars.map((h, i) => (
              <span key={i} className="flex-1 rounded-t-md" style={{ height: `${h}%`, backgroundColor: i % 2 ? accent : dark ? "rgba(255,255,255,.35)" : primary }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ThemeForm({ data }: { data: ThemeData }) {
  const router = useRouter();
  const { toast, setToast } = useToast();
  const [selected, setSelected] = useState(data.selected);
  const saved = useRef(data.selected); // yang sudah tersimpan di server
  const latest = useRef(data.selected); // klik terakhir
  const pending = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());

  // ikuti data server (mis. diubah dari perangkat lain) bila tidak sedang menyimpan
  useEffect(() => {
    if (pending.current) return;
    saved.current = latest.current = data.selected;
    setSelected(data.selected);
  }, [data.selected]);

  const isDark = data.dark.some((p) => p.id === selected);
  const active = [...data.light, ...data.dark].find((p) => p.id === selected) ?? data.light[0]!;

  /** Klik = simpan. Permintaan dikirim berurutan, jadi klik cepat beruntun tetap berakhir di pilihan terakhir. */
  function pick(id: string) {
    if (id === latest.current) return;
    latest.current = id;
    setSelected(id);
    pending.current += 1;
    queue.current = queue.current.then(async () => {
      const res = latest.current === id ? await sendApi("PUT", "me/theme", { id }) : null;
      pending.current -= 1;
      if (res?.ok) saved.current = id;
      if (!res || latest.current !== id) return; // sudah ada klik yang lebih baru
      if (!res.ok) {
        latest.current = saved.current;
        setSelected(saved.current);
      }
      setToast(res.ok ? "Theme saved" : res.message);
      router.refresh(); // halaman diambil ulang dan warna langsung berlaku
    });
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)]">
      {/* kiri: memilih tema */}
      <div className="grid gap-5">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[color:var(--accent)]/15 px-4 py-3 text-sm font-semibold text-[color:var(--muted)]">
          <Chip tone="orange">Only your account</Chip>
          <span className="min-w-[12rem] flex-1">Click a theme to use it. It is saved right away and doesn’t change other accounts.</span>
        </div>

        <Card title="Light themes" text="Bright pages with white cards.">
          <div role="radiogroup" aria-label="Light themes" className="grid gap-3 sm:grid-cols-2">
            {data.light.map((p) => (
              <ThemeCard key={p.id} preset={p} dark={false} on={p.id === selected} onPick={() => pick(p.id)} />
            ))}
          </div>
        </Card>

        <Card title="Dark themes" text="These color groups switch the whole app to dark mode automatically.">
          <div role="radiogroup" aria-label="Dark themes" className="grid gap-3 sm:grid-cols-2">
            {data.dark.map((p) => (
              <ThemeCard key={p.id} preset={p} dark on={p.id === selected} onPick={() => pick(p.id)} />
            ))}
          </div>
        </Card>
      </div>

      {/* kanan: pratinjau (hanya di layar lebar) */}
      <aside className="sticky top-[76px] hidden rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-5 shadow-[0_12px_28px_-18px_rgba(31,18,24,.45)] lg:block" aria-label="Theme preview">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="leading-tight">
            <h2 className="text-lg font-black tracking-tight">Preview</h2>
            <p className="text-sm text-[color:var(--muted)]">{active.name}</p>
          </div>
          <Chip tone={isDark ? "brown" : "soft"}>{isDark ? "Dark mode" : "Light"}</Chip>
        </div>
        <Preview preset={active} dark={isDark} />
      </aside>

      <Toast message={toast} />
    </div>
  );
}

export default function ThemeView({ data }: { data: ThemeData }) {
  const { user } = useApp();
  return (
    <SettingsPage title="Theme color" text="Pick one of 12 color groups. Dark groups turn on dark mode for you." perm="settings:view">
      <ThemeForm key={user.email} data={data} />
    </SettingsPage>
  );
}
