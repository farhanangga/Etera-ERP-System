import type { Metadata } from "next";
import TeamView from "@/components/team/TeamView";
import type { TeamData } from "@/components/team/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "Team & Roles – ETERA",
  description: "Invite team members and choose what each role can do.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/team
   Sumbernya ada di folder backend: src/data/dashboard/team.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function TeamPage() {
  const data = await fetchDashboard<TeamData>("team");
  return <TeamView data={data} />;
}
