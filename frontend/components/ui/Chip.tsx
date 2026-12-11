import type { ReactNode } from "react";

const tones = {
  orange: "bg-[color:var(--accent)]/25 text-[color:var(--ink)]",
  brown: "bg-[color:var(--brand)] text-white",
  red: "bg-[#c8362b]/10 text-[#9f2a20]",
  soft: "bg-[color:var(--ink)]/[0.08] text-[color:var(--ink)]",
} as const;

export type ChipTone = keyof typeof tones;

export default function Chip({ tone = "soft", children }: { tone?: ChipTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ${tones[tone]}`}>
      {children}
    </span>
  );
}
