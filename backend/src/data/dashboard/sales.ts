/* Data halaman Sales (GET /api/dashboard/sales).
   Tidak ditulis di sini: order, pembayaran, pelanggan, dan stok produk dibaca dari
   src/store (satu sumber untuk semua halaman). Catatan tulisan tangan: src/store/seed/sales.ts.

   Izin yang dipakai halaman ini:
   - sales:view     melihat halaman Sales
   - sales:create   membuat order baru (tanpa sales:manage, order baru tetap draft)
   - sales:manage   konfirmasi, kirim, selesaikan, batalkan order
   - sales:payment  mencatat pembayaran pelanggan
   - sales:all      melihat order dan pelanggan semua orang (tanpa ini, hanya order buatan sendiri) */
import type { SalesData } from "../../types/dashboard/sales";
import seed from "../../store/seed/sales";
import { TODAY, customers, methods, orders, products, salesPayments, stockOf, taxRate } from "../../store";

export default function build(): SalesData {
  return {
    today: TODAY,
    taxRate,
    pageSize: seed.pageSize,
    methods,
    customers,
    products: products.map((p) => ({ id: p.id, sku: p.sku, name: p.name, unit: p.unit, price: p.price, stock: stockOf(p) })),
    orders,
    payments: salesPayments,
  };
}
