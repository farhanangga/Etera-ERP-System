/* Data halaman Reports (GET /api/dashboard/reports).
   Semua angka dihitung dari catatan di src/store, tidak ada angka tulisan tangan:
   - unit terjual dan jumlah order per bulan = order penjualan yang sudah berjalan
   - porsi pendapatan pelanggan = pendapatan bersih tiap pelanggan dibanding total
   - pembelian per supplier = total PO yang sudah dipesan (sama dengan bill di Finance)
   Pendapatan di layar = unit x harga jual produk (sebelum PPN). */
import type { ReportData } from "../../types/dashboard/reports";
import seedInv from "../../store/seed/inventory";
import { TODAY, billedPoRows, bookedRows, customerOf, products, stockOf, suppliers } from "../../store";
import { monthsBetween } from "../../store/util";

export default function build(): ReportData {
  const months = monthsBetween("2026-06", TODAY.slice(0, 7));
  const zeros = () => months.map(() => 0);

  const unitsSold: Record<string, number[]> = Object.fromEntries(products.map((p) => [p.id, zeros()]));
  const orderCount = zeros();
  const revenueByCustomer = new Map<string, number>();
  let revenue = 0;
  for (const r of bookedRows) {
    const idx = months.indexOf(r.order.date.slice(0, 7));
    if (idx < 0) continue;
    orderCount[idx]! += 1;
    for (const i of r.order.items) {
      const row = unitsSold[i.productId];
      if (row) row[idx]! += i.qty;
    }
    revenue += r.net;
    if (!r.walkIn) revenueByCustomer.set(r.order.customerId, (revenueByCustomer.get(r.order.customerId) ?? 0) + r.net);
  }

  const purchases: Record<string, number[]> = Object.fromEntries(suppliers.map((s) => [s.id, zeros()]));
  for (const r of billedPoRows) {
    const idx = months.indexOf(r.po.date.slice(0, 7));
    if (idx >= 0) purchases[r.po.supplierId]![idx]! += r.total;
  }

  const data: ReportData = {
    today: TODAY,
    months,
    pageSize: 50,
    categories: seedInv.categories,
    products: products.map((p) => ({ id: p.id, sku: p.sku, name: p.name, category: p.category, unit: p.unit, cost: p.cost, price: p.price, stock: stockOf(p), min: p.min })),
    unitsSold,
    orders: orderCount,
    customers: [...revenueByCustomer.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id, rev]) => ({ name: customerOf(id)?.name ?? id, share: Math.round((rev / revenue) * 1000) / 1000 })),
    suppliers: suppliers.map((s) => ({ id: s.id, name: s.name })),
    purchases,
  };

  return data;
}
