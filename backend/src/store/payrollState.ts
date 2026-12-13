/* Gaji yang sudah dibayar, per bulan dan per karyawan, untuk perusahaan yang sedang aktif. Dipisah dari
   index.ts supaya data/dashboard/hr.ts bisa membacanya tanpa saling impor. Objek diganti saat
   perusahaan aktif berpindah (lihat activate() di store/index.ts) dan diisi lewat store/actions.ts.
   Tiap pembayaran menjadi satu transaksi "Salaries" di Finance (lihat rebuild() di store/index.ts),
   kecuali riwayat contoh yang bertanda ledger:false. */
export type PayProof = { name: string; type: string; data: string }; // data = data URL (gambar atau PDF)
export type PayEntry = {
  date: string;
  by: string;
  amount: number;
  accountId: string;
  /** nomor referensi transfer */
  reference?: string;
  note?: string;
  /** bukti pembayaran (satu bukti bisa dipakai untuk beberapa karyawan dalam satu pembayaran) */
  proof?: PayProof;
  /** false = riwayat contoh: tidak dibuat transaksi baru di Finance */
  ledger?: boolean;
};
/** bulan (YYYY-MM) -> id karyawan -> pembayaran */
export type PayrollPaid = Record<string, Record<string, PayEntry>>;
export let payrollPaid: PayrollPaid = {};
export const setPayrollPaid = (p: PayrollPaid) => {
  payrollPaid = p;
};
