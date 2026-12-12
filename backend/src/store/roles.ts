/* Peran (divisi). Peran bawaan selalu ada; Owner/Admin bisa menambah peran baru dan menunjuk ketua divisinya.
   Nama jabatan tiap karyawan boleh berbeda-beda, tetapi karyawan dengan peran yang sama berada dalam satu
   kelompok/divisi (itulah yang dipantau ketua divisi di halaman Tasks). */
import type { RoleDef } from "../types/dashboard/team";

export const BUILTIN_ROLE_DEFS: Omit<RoleDef, "builtin">[] = [
  { id: "owner", label: "Owner", description: "Full view of your business: sales, cash, stock, team, and subscription." },
  { id: "admin", label: "Admin", description: "Same access as the Owner: run the business, manage people, roles, and payroll." },
  { id: "hr", label: "HR", description: "Look after employees, attendance, and leave requests." },
  { id: "manager", label: "Manager", description: "Track sales, purchasing, and stock, and keep orders moving." },
  { id: "finance", label: "Finance", description: "Keep receivables, invoices, cash flow, and payroll under control." },
  { id: "staff", label: "Staff", description: "Your tasks, orders, and stock alerts for today." },
];

export const baseRoles = (): RoleDef[] => BUILTIN_ROLE_DEFS.map((r) => ({ ...r, builtin: true }));

/** "Sales Team" -> "salesteam" (huruf kecil dan angka saja, supaya aman dipakai sebagai id dan di sesi login) */
export const roleIdOf = (label: string) =>
  label
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 24);
