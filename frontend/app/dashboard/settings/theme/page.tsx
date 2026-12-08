import type { Metadata } from "next";
import ThemeView from "@/components/settings/ThemeView";
import type { ThemeData } from "@/components/settings/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "Theme color – Settings – ETERA",
  description: "Choose a ready-made color group, for light and dark mode.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/settings/theme
   Sumbernya ada di folder backend: src/data/dashboard/settingsTheme.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function ThemePage() {
  const data = await fetchDashboard<ThemeData>("settings/theme");
  return <ThemeView data={data} />;
}
