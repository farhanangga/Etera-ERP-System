import type { Metadata } from "next";
import ActivityLogView from "@/components/settings/ActivityLogView";
import type { ActivityData } from "@/components/settings/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "Activity log – Settings – ETERA",
  description: "A record of who did what across your workspace.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/settings/activity
   Sumbernya ada di folder backend: src/data/dashboard/settingsActivity.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function ActivityPage() {
  const data = await fetchDashboard<ActivityData>("settings/activity");
  return <ActivityLogView data={data} />;
}
