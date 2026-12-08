import type { Metadata } from "next";
import SettingsView from "@/components/settings/SettingsView";
import type { SettingsItem } from "@/components/settings/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "Settings – ETERA",
  description: "Company details, notifications, activity log, theme color, and website information.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/settings
   Sumbernya ada di folder backend: src/data/dashboard/settings.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function SettingsPage() {
  const items = await fetchDashboard<SettingsItem[]>("settings");
  return <SettingsView items={items} />;
}
