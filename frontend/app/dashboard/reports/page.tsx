import type { Metadata } from "next";
import ReportsView from "@/components/reports/ReportsView";
import type { ReportData } from "@/components/reports/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "Reports – ETERA",
  description: "Sales, purchasing, and inventory reports.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/reports
   Sumbernya ada di folder backend: src/data/dashboard/reports.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function ReportsPage() {
  const data = await fetchDashboard<ReportData>("reports");
  return <ReportsView data={data} />;
}
