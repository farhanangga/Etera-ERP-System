import type { Metadata } from "next";
import HrView, { type Tab } from "@/components/hr/HrView";
import type { HrData } from "@/components/hr/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "HR – ETERA",
  description: "Employees, attendance, leave, and payroll.",
};

/* Data dari backend: GET /api/dashboard/hr (src/data/dashboard/hr.ts). ?tab=payroll membuka tab Payroll. */
export default async function HrPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const data = await fetchDashboard<HrData>("hr");
  const initialTab = (["employees", "attendance", "leave", "payroll"] as const).find((t) => t === tab) as Tab | undefined;
  return <HrView data={data} initialTab={initialTab} />;
}
