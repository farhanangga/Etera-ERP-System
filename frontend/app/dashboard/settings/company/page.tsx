import type { Metadata } from "next";
import CompanyView from "@/components/settings/CompanyView";
import type { CompanyData } from "@/components/settings/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "Company – Settings – ETERA",
  description: "Your business details and billing defaults.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/settings/company
   Sumbernya ada di folder backend: src/data/dashboard/settingsCompany.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function CompanyPage() {
  const data = await fetchDashboard<CompanyData>("settings/company");
  return <CompanyView data={data} />;
}
