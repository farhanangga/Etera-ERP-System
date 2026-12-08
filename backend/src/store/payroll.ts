/* Hitungan gaji yang SAMA dengan components/hr/helpers.ts (payrollOf) di frontend. */
import { employees, leaves } from "../data/dashboard/hr";
import type { Employee, PayrollRow } from "../types/dashboard/hr";
import { monthBounds, weekdaysBetween } from "./util";

/** Aturan gaji (sama dengan yang dikirim ke halaman HR) */
export const PAYROLL_RULES = {
  workingDays: 22, // hari kerja per bulan (untuk potongan cuti tanpa gaji)
  socialRate: 0.04, // potongan jaminan sosial karyawan. Sesuaikan dengan aturan BPJS yang berlaku.
};

export function payrollOf(e: Employee, month: string): PayrollRow {
  const { start, end } = monthBounds(month);
  const unpaidDays = leaves
    .filter((l) => l.employeeId === e.id && l.type === "unpaid" && l.status === "approved" && l.from <= end && l.to >= start)
    .reduce((s, l) => s + weekdaysBetween(l.from > start ? l.from : start, l.to < end ? l.to : end), 0);
  const gross = e.baseSalary + e.allowance;
  const social = Math.round(e.baseSalary * PAYROLL_RULES.socialRate);
  const unpaid = Math.round(e.baseSalary / PAYROLL_RULES.workingDays) * unpaidDays;
  return { employee: e, gross, social, unpaidDays, unpaid, net: gross - social - unpaid };
}

/** Total gaji bersih semua karyawan aktif untuk satu bulan */
export function payrollTotal(month: string) {
  const rows = employees.filter((e) => e.status === "active").map((e) => payrollOf(e, month));
  return { rows, net: rows.reduce((s, r) => s + r.net, 0) };
}
