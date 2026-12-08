import type { Metadata } from "next";
import InventoryView from "@/components/inventory/InventoryView";
import type { InventoryData } from "@/components/inventory/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = {
  title: "Inventory – ETERA",
  description: "Products, stock levels, and stock movements.",
};

/* Data halaman ini diambil dari backend: GET /api/dashboard/inventory
   Sumbernya ada di folder backend: src/data/dashboard/inventory.ts
   (di sana juga ada penjelasan izin yang dipakai halaman ini). */

export default async function InventoryPage() {
  const data = await fetchDashboard<InventoryData>("inventory");
  return <InventoryView data={data} />;
}
