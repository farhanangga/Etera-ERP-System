import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SalaryDetailView from "@/components/salary/SalaryDetailView";
import type { SalaryDetail } from "@/components/tasks/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = { title: "Salary details – ETERA" };

export default async function SalaryMonthPage({ params }: { params: Promise<{ month: string }> }) {
  const { month } = await params;
  if (!/^\d{4}-\d{2}$/.test(month)) notFound();
  const detail = await fetchDashboard<SalaryDetail>(`salary/${month}`);
  return <SalaryDetailView detail={detail} />;
}
