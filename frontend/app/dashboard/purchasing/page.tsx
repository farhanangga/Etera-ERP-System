import type { Metadata } from "next";
import PurchasingView from "@/components/purchasing/PurchasingView";
import type { PurchasingData } from "@/components/purchasing/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "Purchasing – ETERA",
  description: "Purchase orders, goods receipts, suppliers, and supplier bills.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/purchasing
   Sumbernya ada di folder backend: src/data/dashboard/purchasing.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function PurchasingPage() {
  const data = await fetchDashboard<PurchasingData>("purchasing");
  return <PurchasingView data={data} />;
}
