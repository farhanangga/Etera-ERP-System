/* Data halaman Finance (GET /api/dashboard/finance).
   - Invoice  = order penjualan yang sudah berjalan (dari store, pelanggan tetap saja)
   - Bill     = purchase order yang sudah dipesan
   - Transaksi kas = pembayaran order dan PO + biaya bulanan (sewa, gaji, dll)
   Jadi jumlah yang sudah dibayar di sini selalu sama dengan di halaman Sales dan Purchasing.
   Rekening dan kategori: src/store/seed/finance.ts. */
import type { FinanceData } from "../../types/dashboard/finance";
import seed from "../../store/seed/finance";
import { TODAY, accounts, bills, invoices, txns } from "../../store";

export default function build(): FinanceData {
  return {
    today: TODAY,
    pageSize: seed.pageSize,
    accounts,
    categories: seed.categories,
    docs: [...invoices, ...bills],
    txns,
  };
}
