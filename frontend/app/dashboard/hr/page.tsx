import type { Metadata } from "next";
import HrView from "@/components/hr/HrView";
import type { HrData } from "@/components/hr/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "HR – ETERA",
  description: "Employees, attendance, leave, and payroll.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/hr
   Sumbernya ada di folder backend: src/data/dashboard/hr.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function HrPage() {
  const data = await fetchDashboard<HrData>("hr");
  return <HrView data={data} />;
}
