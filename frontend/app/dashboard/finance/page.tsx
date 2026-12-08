import type { Metadata } from "next";
import { Suspense } from "react";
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

async function FinanceData() {
  const data = await fetchDashboard<FinanceData>("finance");
  return <FinanceView data={data} />;
}

export default function FinancePage() {
  return (
    <Suspense fallback={<FinanceSkeleton />}>
      <FinanceData />
    </Suspense>
  );
}

function FinanceSkeleton() {
  return (
    <div className="p-6 space-y-4 animate-pulse">
      <div className="h-8 w-48 rounded bg-muted" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="h-28 rounded bg-muted" />
        <div className="h-28 rounded bg-muted" />
        <div className="h-28 rounded bg-muted" />
      </div>
      <div className="h-64 rounded bg-muted" />
    </div>
  );
}