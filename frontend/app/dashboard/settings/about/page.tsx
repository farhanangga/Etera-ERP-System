import type { Metadata } from "next";
import AboutView from "@/components/settings/AboutView";
import type { AboutData } from "@/components/settings/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "Website information – Settings – ETERA",
  description: "Version, last update, and general details about this site.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/settings/about
   Sumbernya ada di folder backend: src/data/dashboard/settingsAbout.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function AboutPage() {
  const data = await fetchDashboard<AboutData>("settings/about");
  return <AboutView data={data} />;
}
