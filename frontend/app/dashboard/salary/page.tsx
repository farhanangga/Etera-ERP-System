import type { Metadata } from "next";
import SalaryView from "@/components/salary/SalaryView";
import type { SalaryData } from "@/components/tasks/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = { title: "My salary – ETERA", description: "See whether your salary has been sent." };

/* Data dari backend: GET /api/dashboard/salary (hanya data milik akun yang login). */
export default async function SalaryPage() {
  const data = await fetchDashboard<SalaryData>("salary");
  return <SalaryView data={data} />;
}
