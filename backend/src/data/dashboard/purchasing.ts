/* Data halaman Purchasing (GET /api/dashboard/purchasing).
   PO, penerimaan barang, dan pembayaran supplier dibaca dari src/store; harga modal,
   stok, dan batas minimum produk dari master produk yang sama dengan Inventory dan Sales.
   Catatan tulisan tangan: src/store/seed/purchasing.ts. */
import type { PurchasingData } from "../../types/dashboard/purchasing";
import seed from "../../store/seed/purchasing";
import { TODAY, methods, products, purchaseOrders, receipts, stockOf, supplierPayments, suppliers, taxRate, warehouses } from "../../store";

export default function build(): PurchasingData {
  return {
    today: TODAY,
    taxRate,
    pageSize: seed.pageSize,
    methods,
    warehouses,
    suppliers,
    products: products.map((p) => ({ id: p.id, sku: p.sku, name: p.name, unit: p.unit, cost: p.cost, stock: stockOf(p), min: p.min })),
    orders: purchaseOrders,
    receipts,
    payments: supplierPayments,
  };
}
