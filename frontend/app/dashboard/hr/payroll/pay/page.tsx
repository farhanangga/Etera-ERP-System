import type { Metadata } from "next";
import NoAccess from "@/components/hr/NoAccess";
import PayPage from "@/components/hr/PayPage";
import type { HrData } from "@/components/hr/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = { title: "Pay salaries – ETERA" };

export default async function PaySalariesPage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids } = await searchParams;
  let data: HrData;
  try {
    data = await fetchDashboard<HrData>("hr");
  } catch {
    return <NoAccess text="You don’t have access to HR." />;
  }
  // gaji hanya dikirim server ke yang punya izin payroll
  if (!data.payAccounts.length || data.employees.every((e) => e.baseSalary + e.allowance === 0)) {
    return <NoAccess text="You need payroll access to pay salaries." />;
  }
  const pre = !ids || ids === "all" ? "all" : ids.split(",").filter((x) => /^[A-Za-z0-9_-]+$/.test(x));
  return <PayPage data={data} preselect={pre} />;
}
