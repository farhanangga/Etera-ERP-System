import type { Metadata } from "next";
import ProfileEditView from "@/components/profile/ProfileEditView";
import type { ProfileData } from "@/components/profile/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = { title: "Edit profile – ETERA", description: "Change your photo, details, password, and preferences." };

export default async function ProfileEditPage() {
  const data = await fetchDashboard<ProfileData>("profile");
  return <ProfileEditView data={data} />;
}
