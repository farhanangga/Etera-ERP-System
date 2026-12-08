import type { Metadata } from "next";
import NotificationsView from "@/components/settings/NotificationsView";
import type { NotificationsData } from "@/components/settings/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "Notifications – Settings – ETERA",
  description: "Choose which alerts you get in the app and by email.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/settings/notifications
   Sumbernya ada di folder backend: src/data/dashboard/settingsNotifications.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function NotificationsPage() {
  const data = await fetchDashboard<NotificationsData>("settings/notifications");
  return <NotificationsView data={data} />;
}
