/* Skala usaha. Data contoh awalnya terlalu kecil untuk usaha yang punya 11 karyawan: penjualan
   hanya sekitar Rp 22 jt per bulan, sedangkan gaji saja sekitar Rp 89 jt, sehingga kas bulanan
   pasti minus. Di sini semua JUMLAH BARANG pada catatan seed dikalikan VOLUME (stok, stok
   minimum, qty order dan PO, penerimaan, pergerakan stok), dan nilai uang yang berasal dari
   jumlah itu (diskon dan pembayaran) ikut dikalikan. Harga satuan tidak berubah, jadi pembayaran
   yang tadinya lunas tetap lunas dan yang sebagian tetap sebagian.
   Dijalankan sekali saat server mulai (sebelum riwayat dibuat). */
import seedSales from "./seed/sales";
import seedPur from "./seed/purchasing";
import seedInv from "./seed/inventory";

export const VOLUME = 18;
/** PO tulisan tangan dikalikan lebih kecil: pembelian harus sekitar harga pokok penjualan (±65% omzet), bukan sebesar omzet */
export const PO_VOLUME = 11;

let applied = false;
export function applyVolume() {
  if (applied) return;
  applied = true;
  const k = VOLUME;

  for (const p of seedInv.products) {
    p.min *= k;
    for (const w of Object.keys(p.stock)) p.stock[w] = p.stock[w]! * k;
  }
  for (const m of seedInv.movements) m.qty *= k;

  for (const o of seedSales.orders) {
    for (const i of o.items) i.qty *= k;
    o.discount *= k;
  }
  for (const p of seedSales.payments) p.amount *= k;

  const kp = PO_VOLUME;
  for (const o of seedPur.orders) {
    for (const i of o.items) i.qty *= kp;
    o.discount *= kp;
  }
  for (const r of seedPur.receipts) for (const l of r.lines) l.qty *= kp;
  for (const p of seedPur.payments) p.amount *= kp;
}
