import type { Metadata } from "next";
import Overview from "@/components/dashboard/Overview";
import type { DashboardData } from "@/components/dashboard/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "Dashboard – ETERA",
  description: "Your company at a glance.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/main
   Sumbernya ada di folder backend: src/data/dashboard/main.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function DashboardPage() {
  const data = await fetchDashboard<DashboardData>("main");
  return <Overview data={data} />;
}
