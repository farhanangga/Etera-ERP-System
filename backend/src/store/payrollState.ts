/* Penggajian yang sudah dibayar, per bulan, untuk perusahaan yang sedang aktif. Dipisah dari
   index.ts supaya data/dashboard/hr.ts bisa membacanya tanpa saling impor. Objek diganti saat
   perusahaan aktif berpindah (lihat activate() di store/index.ts) dan diisi lewat store/actions.ts. */
export type PayrollPaid = Record<string, { date: string; by: string; amount: number }>;
export let payrollPaid: PayrollPaid = {};
export const setPayrollPaid = (p: PayrollPaid) => {
  payrollPaid = p;
};
