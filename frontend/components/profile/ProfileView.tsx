import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import Chip from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import Reveal from "@/components/ui/Reveal";
import type { MeData, ProfileData } from "./types";
import type { Permission } from "@/components/dashboard/types";

const card = "rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-5 shadow-sm sm:p-6";
const fmtDate = (iso: string) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" }) : "");

function Item({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wider text-[color:var(--muted)]">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold">{value || <span className="font-normal text-[color:var(--muted)]">Not set</span>}</dd>
    </div>
  );
}

/* Profil biasa (hanya lihat). Mengubah data dilakukan di halaman Edit profile. */
export default function ProfileView({ me, data, company, myPermissions }: { me: MeData; data: ProfileData; company: string; myPermissions: Permission[] }) {
  const langLabel = data.languages.find((l) => l.value === me.language)?.label ?? me.language;
  const tzLabel = data.timezones.find((t) => t.value === me.timezone)?.label ?? me.timezone;
  return (
    <div className="mx-auto grid max-w-[1000px] gap-5">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight sm:text-4xl">My profile</h1>
            <span aria-hidden className="mt-3 block h-1.5 w-14 rounded-full bg-[color:var(--accent)]" />
          </div>
          <Link href="/dashboard/profile/edit" className="inline-flex items-center gap-2 rounded-full bg-[color:var(--brand)] px-5 py-2.5 text-sm font-bold text-white transition-transform hover:-translate-y-0.5">
            <Icon name="edit" className="h-4 w-4" /> Edit profile
          </Link>
        </div>
      </Reveal>

      <Reveal delay={80}>
        <section className={`${card} flex flex-wrap items-center gap-5`}>
          <Avatar name={me.name} photo={me.photo} size={96} />
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-black">{me.name}</h2>
            <p className="truncate text-sm text-[color:var(--muted)]">{me.title || me.roleLabel}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Chip tone="brown">{me.roleLabel}</Chip>
              <span className="text-xs font-semibold text-[color:var(--muted)]">{company}</span>
            </div>
          </div>
        </section>
      </Reveal>

      <div className="grid gap-5 md:grid-cols-2">
        <Reveal delay={140}>
          <section className={card}>
            <h2 className="mb-4 text-lg font-black">Personal information</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Item label="Full name" value={me.name} />
              <Item label="Job title" value={me.title} />
              <Item label="Email" value={me.email} />
              <Item label="Phone" value={me.phone} />
            </dl>
          </section>
        </Reveal>
        <Reveal delay={180}>
          <section className={card}>
            <h2 className="mb-4 text-lg font-black">Work</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Item label="Role / division" value={me.roleLabel} />
              <Item label="Employee ID" value={me.employeeId} />
              <Item label="Joined" value={fmtDate(me.joined)} />
              <Item label="Company" value={company} />
            </dl>
          </section>
        </Reveal>
        <Reveal delay={220}>
          <section className={card}>
            <h2 className="mb-4 text-lg font-black">Preferences</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Item label="Language" value={langLabel} />
              <Item label="Time zone" value={tzLabel} />
            </dl>
          </section>
        </Reveal>
        <Reveal delay={260}>
          <section className={card}>
            <h2 className="mb-3 text-lg font-black">Pages you can open</h2>
            <ul className="flex flex-wrap gap-2">
              {data.modules.map((m) => {
                const on = myPermissions.includes(m.perm);
                return (
                  <li key={m.label} className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${on ? "bg-[color:var(--brand)] text-white" : "bg-[color:var(--ink)]/[0.06] text-[color:var(--muted)] line-through decoration-[color:var(--ink)]/30"}`}>
                    {on && <Icon name="check" className="h-3 w-3 text-[color:var(--accent)]" />}
                    {m.label}
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-[color:var(--muted)]">Set by your Owner or Admin.</p>
          </section>
        </Reveal>
      </div>
    </div>
  );
}
