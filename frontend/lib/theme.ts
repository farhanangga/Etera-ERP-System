import type { ThemeConfig } from "@/components/dashboard/types";

/* Mengubah tema perusahaan (3 warna dari backend: primary, accent, background) menjadi variabel CSS
   yang dipakai semua komponen (lihat app/globals.css untuk arti tiap variabel).
   - Mode terang: primary = teks dan sidebar/tombol, background = latar halaman, kartu putih.
   - Mode gelap: background = latar halaman, primary = kartu, teks terang.
   Tema "Brown & Orange" memakai nilai asli desain; tema lain menurunkan warna pendampingnya
   dengan color-mix supaya tetap serasi. */

const HEX = /^#[0-9a-fA-F]{6}$/;
const FALLBACK = { primary: "#1f1218", accent: "#ff9d66", background: "#ffffff" };

export function themeVars(theme: ThemeConfig): Record<string, string> {
  const ok = HEX.test(theme.colors.primary) && HEX.test(theme.colors.accent) && HEX.test(theme.colors.background);
  const { primary: P, accent: A, background: B } = ok ? theme.colors : FALLBACK;
  const mix = (a: string, pct: number, b: string) => `color-mix(in srgb, ${a} ${pct}%, ${b})`;

  if (theme.mode === "dark") {
    return {
      "--ink": "#f4eef1",
      "--brand": mix(P, 80, "#ffffff"),
      "--muted": mix("#ffffff", 62, P),
      "--accent": A,
      "--accent-strong": mix(A, 80, "#ffffff"),
      "--accent-hover": mix(A, 88, "#000000"),
      "--accent-light": mix(A, 75, "#ffffff"),
      "--on-accent": B,
      "--surface": P,
      "--page": B,
      "--line": mix("#ffffff", 16, P),
      "--line-soft": mix("#ffffff", 6, P),
    };
  }
  const legacy = theme.id === "brown-orange";
  return {
    "--ink": P,
    "--brand": P,
    "--muted": legacy ? "#5d4a52" : mix(P, 78, "#ffffff"),
    "--accent": A,
    "--accent-strong": legacy ? "#e8641f" : mix(A, 70, "#000000"),
    "--accent-hover": legacy ? "#f27f45" : mix(A, 88, "#000000"),
    "--accent-light": legacy ? "#ffb184" : mix(A, 75, "#ffffff"),
    "--on-accent": P,
    "--surface": "#ffffff",
    "--page": B,
    "--line": legacy ? "#e3cdd4" : mix(P, 18, "#ffffff"),
    "--line-soft": legacy ? "#f6eef1" : mix(P, 6, "#ffffff"),
  };
}

/** CSS yang dipasang selama dashboard tampil (otomatis hilang saat keluar dari dashboard) */
export function themeCss(theme: ThemeConfig): string {
  const body = Object.entries(themeVars(theme))
    .map(([k, v]) => `${k}:${v}`)
    .join(";");
  return `:root{${body};color-scheme:${theme.mode}}body{background:var(--page);color:var(--ink)}`;
}
