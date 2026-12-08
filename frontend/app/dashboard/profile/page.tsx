import type { Metadata } from "next";
import ProfileView from "@/components/profile/ProfileView";
import type { ProfileData } from "@/components/profile/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "My profile – ETERA",
  description: "Your personal details, password, and preferences.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/profile
   Sumbernya ada di folder backend: src/data/dashboard/profile.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function ProfilePage() {
  const data = await fetchDashboard<ProfileData>("profile");
  return <ProfileView data={data} />;
}
