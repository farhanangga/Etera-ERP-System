import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EmployeeForm from "@/components/hr/EmployeeForm";
import NoAccess from "@/components/hr/NoAccess";
import type { HrData } from "@/components/hr/types";
import type { TeamData } from "@/components/team/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = { title: "Edit employee – ETERA" };

export default async function EditEmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let hr: HrData, team: TeamData;
  try {
    [hr, team] = await Promise.all([fetchDashboard<HrData>("hr"), fetchDashboard<TeamData>("team")]);
  } catch {
    return <NoAccess text="Only an Owner or Admin can edit employees." />;
  }
  const employee = hr.employees.find((e) => e.id === id);
  if (!employee) notFound();
  const domain = (hr.employees.find((x) => x.role === "owner")?.email.split("@")[1] ?? "company.etera").replace(/\.etera$/, "");
  return <EmployeeForm key={employee.id} employee={employee} today={hr.today} roleDefs={team.roleDefs} rolePerms={team.permissions} catalog={team.catalog} emailDomain={domain} />;
}
