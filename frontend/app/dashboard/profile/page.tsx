import type { Metadata } from "next";
import ProfileView from "@/components/profile/ProfileView";
import type { MeData, ProfileData } from "@/components/profile/types";
import type { ShellConfig } from "@/components/dashboard/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = { title: "My profile – ETERA", description: "Your personal details and the pages you can open." };

/* Profil biasa (hanya lihat). Mengubah data ada di /dashboard/profile/edit. */
export default async function ProfilePage() {
  const [me, data, config] = await Promise.all([fetchDashboard<MeData>("me"), fetchDashboard<ProfileData>("profile"), fetchDashboard<ShellConfig>("config")]);
  const mine = { language: data.defaults.language, timezone: data.defaults.timezone, ...me } as MeData & { language: string; timezone: string };
  return <ProfileView me={mine} data={data} company={config.me.company} myPermissions={config.myPermissions} />;
}
