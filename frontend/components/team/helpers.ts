import type { ChipTone } from "@/components/ui/Chip";
import type { Role } from "@/components/dashboard/types";
import type { MemberStatus } from "./types";

export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

export const fmtDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

const dayDiff = (a: string, b: string) =>
  Math.round((new Date(`${b.slice(0, 10)}T00:00:00`).getTime() - new Date(`${a.slice(0, 10)}T00:00:00`).getTime()) / 86_400_000);

/** "Today, 08:41", "Yesterday", "3 days ago", atau tanggal bila sudah lama */
export function relTime(iso: string | undefined, today: string) {
  if (!iso) return "Never";
  const d = dayDiff(iso, today);
  if (d <= 0) return `Today${iso.length > 10 ? `, ${iso.slice(11, 16)}` : ""}`;
  if (d === 1) return "Yesterday";
  if (d <= 7) return `${d} days ago`;
  return fmtDate(iso);
}

export const daysAgo = (iso: string, today: string) => Math.max(dayDiff(iso, today), 0);

/** Owner dan Admin berwarna; peran lain (termasuk yang dibuat sendiri) memakai warna lembut */
export const roleTone: Record<Role, ChipTone | undefined> = { owner: "brown", admin: "orange" };

export const statusMeta: Record<MemberStatus, { label: string; tone: ChipTone }> = {
  active: { label: "Active", tone: "brown" },
  invited: { label: "Invited", tone: "orange" },
  suspended: { label: "Deactivated", tone: "red" },
};
