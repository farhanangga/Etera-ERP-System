/* Penggajian yang sudah dibayar, per bulan. Dipisah dari index.ts supaya data/dashboard/hr.ts
   bisa membacanya tanpa saling impor. Diisi lewat store/actions.ts (halaman HR > Payroll). */
export const payrollPaid: Record<string, { date: string; by: string; amount: number }> = {};
