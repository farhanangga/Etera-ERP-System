import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icon";

// Hover sederhana: hanya ganti warna
const variants = {
  orange: "bg-[color:var(--accent)] text-[color:var(--on-accent)] hover:bg-[color:var(--brand)] hover:text-white",
  dark: "bg-[color:var(--brand)] text-white hover:bg-[color:var(--accent)] hover:text-[color:var(--on-accent)]",
  outline: "bg-transparent text-[color:var(--ink)] ring-2 ring-inset ring-[color:var(--ink)] hover:bg-[color:var(--brand)] hover:text-white",
  accent: "bg-[color:var(--accent)] text-[color:var(--on-accent)] hover:bg-[color:var(--surface)]",
  mauve: "bg-[color:var(--muted)] text-white hover:bg-[color:var(--brand)]",
  light: "bg-[color:var(--surface)] text-[color:var(--ink)] hover:bg-[color:var(--brand)] hover:text-white",
} as const;

const sizes = {
  md: "px-8 py-3 text-sm",
  lg: "px-10 py-4 text-base",
} as const;

type Props = {
  href: string;
  children: ReactNode;
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  arrow?: boolean;
  className?: string;
};

/** Tombol pill. Saat hover hanya berganti warna. */
export default function Button({ href, children, variant = "orange", size = "md", arrow = false, className = "" }: Props) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1e7be0] ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
      {arrow && <Icon name="arrow" className="h-4 w-4" />}
    </Link>
  );
}
