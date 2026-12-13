"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import { resizeToDataUrl } from "@/lib/image";
import { useApp } from "@/components/dashboard/app-context";
import { sendApi } from "@/lib/client-api";
import Chip from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import { Field, btnGhost, btnPrimary, fieldCls } from "@/components/ui/Modal";
import Reveal from "@/components/ui/Reveal";
import type { NotifyKey, ProfileData, StoredProfile } from "./types";

const card = "rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-5 shadow-sm sm:p-6";
function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${checked ? "bg-[color:var(--brand)]" : "bg-[color:var(--ink)]/20"}`}
    >
      <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full transition-transform duration-200 ${checked ? "translate-x-5 bg-[color:var(--accent)]" : "translate-x-0 bg-[color:var(--surface)]"} text-[color:var(--on-accent)]`} />
    </button>
  );
}

export default function ProfileEditView({ data }: { data: ProfileData }) {
  const { user, role, roleInfo, can, updateUser } = useApp();

  // data profil tambahan, dibaca dari browser setelah halaman tampil
  const [saved, setSaved] = useState<StoredProfile>({ phone: "", title: "", ...data.defaults });
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState("");
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState(data.defaults.language);
  const [timezone, setTimezone] = useState(data.defaults.timezone);
  const [notify, setNotify] = useState(data.defaults.notify);

  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [infoError, setInfoError] = useState<string>();
  const [pwError, setPwError] = useState<string>();
  const [toast, setToast] = useState<string | null>(null);
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(user.photo ?? null);
  const [photoError, setPhotoError] = useState<string>();

  // profil dan preferensi milik pengguna ini dibaca dari server
  useEffect(() => {
    let alive = true;
    sendApi<Partial<StoredProfile> & { name?: string }>("GET", "me").then((res) => {
      if (!alive) return;
      const s = res.ok ? res.data : {};
      const merged: StoredProfile = {
        phone: s.phone ?? "",
        title: s.title ?? "",
        language: s.language ?? data.defaults.language,
        timezone: s.timezone ?? data.defaults.timezone,
        notify: { ...data.defaults.notify, ...s.notify },
      };
      setSaved(merged);
      setPhone(merged.phone);
      setTitle(merged.title);
      setLanguage(merged.language);
      setTimezone(merged.timezone);
      setNotify(merged.notify);
      if (s.name) setName(s.name);
      if ("photo" in s) setPhoto((s as { photo?: string | null }).photo ?? null);
    });
    return () => {
      alive = false;
    };
  }, [user.email, data.defaults]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const infoDirty = photo !== (user.photo ?? null) || name.trim() !== user.name || phone.trim() !== saved.phone || title.trim() !== saved.title;
  const prefDirty = language !== saved.language || timezone !== saved.timezone || (Object.keys(notify) as NotifyKey[]).some((k) => notify[k] !== saved.notify[k]);
  const visibleNotify = data.notifications.filter((n) => !n.perm || can(n.perm));

  async function saveInfo(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!name.trim()) return setInfoError("Enter your name.");
    if (phone.trim() && !/^\+?[\d\s()-]{8,18}$/.test(phone.trim())) return setInfoError("Enter a valid phone number, for example 0812-3456-7890.");
    setInfoError(undefined);
    const res = await sendApi("PATCH", "me/profile", { name: name.trim(), phone: phone.trim(), title: title.trim(), photo });
    if (!res.ok) return setInfoError(res.message);
    updateUser({ name: name.trim() }); // sidebar dan topbar ikut berubah
    setSaved({ ...saved, phone: phone.trim(), title: title.trim() });
    setToast("Profile updated");
    router.push("/dashboard/profile");
    router.refresh();
  }

  async function pickPhoto(f?: File) {
    if (!f) return;
    try {
      setPhoto(await resizeToDataUrl(f));
      setPhotoError(undefined);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Can’t use this image.");
    }
  }

  async function savePrefs() {
    const res = await sendApi("PUT", "me/preferences", { language, timezone, notify });
    if (!res.ok) return setToast(res.message);
    setSaved({ ...saved, language, timezone, notify });
    setToast("Preferences saved");
  }

  async function savePassword(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!cur) return setPwError("Enter your current password.");
    if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) return setPwError("The new password needs at least 8 characters, with a letter and a number.");
    if (next === cur) return setPwError("The new password must be different from the current one.");
    if (next !== again) return setPwError("The two new passwords don’t match.");
    const res = await sendApi("POST", "me/password", { current: cur, next });
    if (!res.ok) return setPwError(res.message);
    setPwError(undefined);
    setCur("");
    setNext("");
    setAgain("");
    setToast("Password changed");
  }

  return (
    <div className="mx-auto grid max-w-[1100px] gap-5">
      <Reveal>
        <div>
          <Link href="/dashboard/profile" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-[color:var(--muted)] hover:text-[color:var(--ink)]">
            <Icon name="arrow" className="h-4 w-4 rotate-180" /> Back to profile
          </Link>
          <h1 className="text-2xl font-black tracking-tight sm:text-4xl">Edit profile</h1>
          <span aria-hidden className="mt-3 block h-1.5 w-14 rounded-full bg-[color:var(--accent)] text-[color:var(--on-accent)]" />
          <p className="mt-3 max-w-xl text-[color:var(--muted)]">Change your photo, personal details, password, and preferences.</p>
        </div>
      </Reveal>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        {/* kartu profil */}
        <Reveal delay={80} className="lg:sticky lg:top-24">
          <aside className={card}>
            <Avatar name={name || user.name} photo={photo} size={96} />
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { void pickPhoto(e.target.files?.[0]); e.target.value = ""; }} aria-label="Choose a profile photo" />
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} className="rounded-full border border-[color:var(--ink)]/15 px-3 py-1.5 text-xs font-bold hover:bg-[color:var(--ink)]/5">
                {photo ? "Change photo" : "Upload photo"}
              </button>
              {photo && (
                <button type="button" onClick={() => setPhoto(null)} className="rounded-full px-3 py-1.5 text-xs font-bold text-[#9f2a20] hover:bg-[#c8362b]/10">
                  Remove
                </button>
              )}
            </div>
            {photoError && <p role="alert" className="mt-2 text-xs font-semibold text-[#9f2a20]">{photoError}</p>}
            <p className="mt-2 text-xs text-[color:var(--muted)]">Photo is saved when you press “Save changes”.</p>
            <h2 className="mt-4 truncate text-xl font-black">{user.name}</h2>
            <p className="truncate text-sm text-[color:var(--muted)]">{user.email}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Chip tone="brown">{roleInfo[role].label}</Chip>
              <span className="truncate text-xs font-semibold text-[color:var(--muted)]">{user.company}</span>
            </div>
            <p className="mt-4 text-sm text-[color:var(--muted)]">{roleInfo[role].description}</p>

          </aside>
        </Reveal>

        <div className="grid gap-5">
          {/* data diri */}
          <Reveal delay={140}>
            <form onSubmit={saveInfo} noValidate className={card}>
              <h2 className="text-lg font-black">Personal information</h2>
              <p className="mb-5 mt-1 text-sm text-[color:var(--muted)]">This is how you appear to your team.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="p-name" label="Full name">
                  <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={fieldCls(!!infoError && !name.trim())} />
                </Field>
                <Field id="p-title" label="Job title (optional)">
                  <input id="p-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Operations Manager" className={fieldCls()} />
                </Field>
                <Field id="p-email" label="Email" hint="Your sign-in ID. Ask an Owner or Admin to change it.">
                  <input id="p-email" value={user.email} readOnly aria-readonly className={`${fieldCls()} cursor-not-allowed bg-[color:var(--ink)]/[0.04] text-[color:var(--muted)]`} />
                </Field>
                <Field id="p-phone" label="Phone (optional)">
                  <input id="p-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="0812-3456-7890" className={fieldCls(!!infoError && !!phone.trim())} />
                </Field>
                <Field id="p-company" label="Company" hint="Managed in Settings.">
                  <input id="p-company" value={user.company} readOnly aria-readonly className={`${fieldCls()} cursor-not-allowed bg-[color:var(--ink)]/[0.04] text-[color:var(--muted)]`} />
                </Field>
                <Field id="p-role" label="Role" hint="Set by an Owner or Admin in Team & Roles.">
                  <input id="p-role" value={roleInfo[role].label} readOnly aria-readonly className={`${fieldCls()} cursor-not-allowed bg-[color:var(--ink)]/[0.04] text-[color:var(--muted)]`} />
                </Field>
              </div>
              {infoError && (
                <p role="alert" className="mt-4 rounded-xl bg-[#c8362b]/10 px-4 py-2.5 text-sm font-semibold text-[#9f2a20]">
                  {infoError}
                </p>
              )}
              <div className="mt-5 flex justify-end">
                <button type="submit" disabled={!infoDirty} className={`${btnPrimary} disabled:pointer-events-none disabled:opacity-40`}>
                  Save changes
                </button>
                <Link href="/dashboard/profile" className={`${btnGhost} order-first mr-2`}>Cancel</Link>
              </div>
            </form>
          </Reveal>

          {/* preferensi */}
          <Reveal delay={200}>
            <section className={card}>
              <h2 className="text-lg font-black">Preferences</h2>
              <p className="mb-5 mt-1 text-sm text-[color:var(--muted)]">Language, time zone, and which email notifications you get.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="p-lang" label="Language">
                  <select id="p-lang" value={language} onChange={(e) => setLanguage(e.target.value)} className={`${fieldCls()} cursor-pointer`}>
                    {data.languages.map((l) => (
                      <option key={l.value} value={l.value}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="p-tz" label="Time zone">
                  <select id="p-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} className={`${fieldCls()} cursor-pointer`}>
                    {data.timezones.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <p className="mb-1 mt-6 text-sm font-black">Email notifications</p>
              <ul className="divide-y divide-[color:var(--ink)]/10">
                {visibleNotify.map((n) => (
                  <li key={n.key} className="flex items-center justify-between gap-4 py-3">
                    <span className="leading-tight">
                      <span className="block text-sm font-semibold">{n.label}</span>
                      <span className="text-xs text-[color:var(--muted)]">{n.hint}</span>
                    </span>
                    <Switch checked={notify[n.key]} onChange={(v) => setNotify({ ...notify, [n.key]: v })} label={n.label} />
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex justify-end">
                <button type="button" onClick={savePrefs} disabled={!prefDirty} className={`${btnPrimary} disabled:pointer-events-none disabled:opacity-40`}>
                  Save preferences
                </button>
              </div>
            </section>
          </Reveal>

          {/* kata sandi */}
          <Reveal delay={260}>
            <form onSubmit={savePassword} noValidate className={card}>
              <h2 className="text-lg font-black">Password</h2>
              <p className="mb-5 mt-1 text-sm text-[color:var(--muted)]">Use at least 8 characters, with a letter and a number.</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field id="pw-cur" label="Current password">
                  <input id="pw-cur" type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" className={fieldCls(!!pwError && !cur)} />
                </Field>
                <Field id="pw-new" label="New password">
                  <input id="pw-new" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" className={fieldCls()} />
                </Field>
                <Field id="pw-again" label="Confirm new password">
                  <input id="pw-again" type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" className={fieldCls()} />
                </Field>
              </div>
              {pwError && (
                <p role="alert" className="mt-4 rounded-xl bg-[#c8362b]/10 px-4 py-2.5 text-sm font-semibold text-[#9f2a20]">
                  {pwError}
                </p>
              )}
              <div className="mt-5 flex justify-end">
                <button type="submit" disabled={!cur && !next && !again} className={`${btnPrimary} disabled:pointer-events-none disabled:opacity-40`}>
                  Update password
                </button>
              </div>
            </form>
          </Reveal>
        </div>
      </div>

      {/* toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-6 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-full bg-[color:var(--brand)] px-5 py-3 text-sm font-semibold text-white shadow-xl transition-all duration-300 ${
          toast ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
        }`}
      >
        <span className="grid h-5 w-5 place-items-center rounded-full bg-[color:var(--accent)] text-[color:var(--on-accent)]">
          <Icon name="check" className="h-3 w-3" />
        </span>
        {toast}
      </div>
    </div>
  );
}
