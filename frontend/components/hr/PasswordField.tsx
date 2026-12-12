"use client";

import { useState } from "react";
import { Field, fieldCls } from "@/components/ui/Modal";

/** Password acak 12 karakter (huruf besar, huruf kecil, dan angka; tanpa karakter yang mudah tertukar) */
export function generatePassword(): string {
  const sets = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnpqrstuvwxyz", "23456789"];
  const all = sets.join("");
  const rand = (n: number) => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0]! % n;
  };
  const chars = [...sets.map((s) => s[rand(s.length)]!), ...Array.from({ length: 9 }, () => all[rand(all.length)]!)];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join("");
}

/** Aturan yang sama dengan server: minimal 8 karakter, ada huruf dan angka */
export const passwordProblem = (pw: string) => (pw.length < 8 || pw.length > 100 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw) ? "Use at least 8 characters with a letter and a number." : undefined);

export default function PasswordField({ id, label, value, onChange, error, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string }) {
  const [show, setShow] = useState(false);
  const small = "shrink-0 rounded-full border border-[color:var(--ink)]/15 px-3.5 py-1.5 text-xs font-bold transition-colors duration-200 hover:bg-[color:var(--accent)]/30";
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <div className="flex items-center gap-2">
        <input id={id} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="new-password" spellCheck={false} className={fieldCls(!!error)} />
        <button type="button" onClick={() => setShow((s) => !s)} className={small} aria-pressed={show}>
          {show ? "Hide" : "Show"}
        </button>
        <button
          type="button"
          onClick={() => {
            onChange(generatePassword());
            setShow(true);
          }}
          className={small}
        >
          Generate
        </button>
      </div>
    </Field>
  );
}
