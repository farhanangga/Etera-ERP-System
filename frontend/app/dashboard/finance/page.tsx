import type { Metadata } from "next";
import FinanceView from "@/components/finance/FinanceView";
import type { FinanceData } from "@/components/finance/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "Finance – ETERA",
  description: "Invoices, supplier bills, cash, and bank accounts.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/finance
   Sumbernya ada di folder backend: src/data/dashboard/finance.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function FinancePage() {
  const data = await fetchDashboard<FinanceData>("finance");
  return <FinanceView data={data} />;
}
