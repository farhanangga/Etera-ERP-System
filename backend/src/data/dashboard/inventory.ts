/* Data halaman Inventory (GET /api/dashboard/inventory).
   Produk (harga, modal, minimum, stok per gudang) adalah master yang sama dengan Sales,
   Purchasing, dan Reports. Pergerakan stok diturunkan dari penerimaan barang (masuk),
   order terkirim (keluar), dan penyesuaian stok manual. Seed: src/store/seed/inventory.ts */
import type { InventoryData } from "../../types/dashboard/inventory";
import seed from "../../store/seed/inventory";
import { categories, products, recentMovements, units, warehouses } from "../../store";

export default function build(): InventoryData {
  return {
    pageSize: seed.pageSize,
    categories, // kategori dan satuan milik perusahaan yang aktif
    units,
    warehouses,
    products,
    movements: recentMovements,
  };
}
