import type { Metadata } from "next";
import EmployeeForm from "@/components/hr/EmployeeForm";
import type { HrData } from "@/components/hr/types";
import type { TeamData } from "@/components/team/types";
import { fetchDashboard } from "@/lib/api";
import NoAccess from "@/components/hr/NoAccess";

export const metadata: Metadata = { title: "Add employee – ETERA" };

export default async function NewEmployeePage() {
  let hr: HrData, team: TeamData;
  try {
    [hr, team] = await Promise.all([fetchDashboard<HrData>("hr"), fetchDashboard<TeamData>("team")]);
  } catch {
    return <NoAccess text="Only an Owner or Admin can add employees." />;
  }
  const domain = (hr.employees.find((x) => x.role === "owner")?.email.split("@")[1] ?? "company.etera").replace(/\.etera$/, "");
  return <EmployeeForm today={hr.today} roleDefs={team.roleDefs} rolePerms={team.permissions} catalog={team.catalog} emailDomain={domain} />;
}
