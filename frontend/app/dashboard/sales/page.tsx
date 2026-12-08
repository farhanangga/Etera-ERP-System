import type { Metadata } from "next";
import SalesView from "@/components/sales/SalesView";
import type { SalesData } from "@/components/sales/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "Sales – ETERA",
  description: "Sales orders, customers, and payments.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/sales
   Sumbernya ada di folder backend: src/data/dashboard/sales.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function SalesPage() {
  const data = await fetchDashboard<SalesData>("sales");
  return <SalesView data={data} />;
}
