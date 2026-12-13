/* Sumber data endpoint GET /api/dashboard/hr. Dipindahkan dari halaman frontend
   (hr/page.tsx); tipe datanya ada di src/types/dashboard/. */
import type { Attendance, Employee, HrData, LeaveRequest } from "../../types/dashboard/hr";
import { TODAY } from "../../store/clock";
import { PAYROLL_RULES } from "../../store/payroll";
import { addDays, isWeekend } from "../../store/util";
import { payrollPaid } from "../../store/payrollState";
import { accounts, effectivePerms, memberStore, roles } from "../../store";
import { currentActor } from "../../store/context";

/** Cuti yang sedang berlangsung (disetujui) untuk karyawan pada tanggal tertentu */
const onLeave = (empId: string, date: string, leaves: LeaveRequest[]) =>
  leaves.find((l) => l.employeeId === empId && l.status === "approved" && l.from <= date && date <= l.to);

/* =====================================================================
   DATA HALAMAN HR (statis) — atur semuanya di sini.
   Sidebar, peran, dan izin ada di app/dashboard/layout.tsx.
   Izin yang dipakai halaman ini:
   - hr:view     → boleh membuka halaman (karyawan, absensi, cuti)
   - hr:manage   → tambah/ubah karyawan, ajukan dan putuskan cuti
   - hr:payroll  → melihat gaji dan tab Payroll
   Perubahan disimpan di memori server lewat POST/PATCH /api/dashboard/hr/*
   (store/actions.ts). Gaji adalah data sensitif: untuk produksi, ambil
   dari API dan cek izin di server, jangan kirim ke peran yang tidak berhak.
   ===================================================================== */

/** Karyawan dan cuti perusahaan yang sedang aktif (diganti oleh activate() di store/index.ts) */
export let employees: Employee[] = [];
export let leaves: LeaveRequest[] = [];
export const setHrData = (e: Employee[], l: LeaveRequest[]) => {
  employees = e;
  leaves = l;
};

// 5 hari kerja terakhir sampai "hari ini"
const lastWorkdays = (end: string, n: number) => {
  const out: string[] = [];
  for (let d = end; out.length < n; d = addDays(d, -1)) if (!isWeekend(d)) out.unshift(d);
  return out;
};
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

function buildAttendance(): Attendance[] {
  const days = lastWorkdays(TODAY, 5);
  const out: Attendance[] = [];
  const actives = employees.filter((e) => e.status === "active");
  days.forEach((date, d) => {
    actives.forEach((e, i) => {
      if (onLeave(e.id, date, leaves)) return;
      const k = (i * 5 + d * 3) % 17;
      if (k === 0) return void out.push({ employeeId: e.id, date, status: "absent" });
      const late = k === 1 || k === 2;
      const inMin = late ? 9 * 60 + 5 + k * 6 : 8 * 60 + 38 + (k % 6) * 3;
      const outMin = 17 * 60 + (k % 4) * 6;
      out.push({ employeeId: e.id, date, status: late ? "late" : "present", in: hhmm(inMin), out: date === TODAY ? undefined : hhmm(outMin) });
    });
  });
  return out;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const PERIOD = TODAY.slice(0, 7); // bulan gaji = bulan berjalan

export default function build(): HrData {
  // gaji hanya dikirim ke peran yang punya izin hr:payroll (mis. HR tanpa izin itu tidak menerima angka gaji sama sekali)
  const actor = currentActor();
  const seesPay = !!actor && effectivePerms(actor.email, actor.role).includes("hr:payroll");
  const hide = <T extends { baseSalary: number; allowance: number }>(e: T): T => (seesPay ? e : { ...e, baseSalary: 0, allowance: 0 });
  return {
    today: TODAY,
    pageSize: 50,
    workStart: "09:00",
    annualQuota: 12, // hari kerja per tahun
    workingDays: PAYROLL_RULES.workingDays,
    socialRate: PAYROLL_RULES.socialRate,
    period: { month: PERIOD, label: `${MONTHS[Number(PERIOD.slice(5)) - 1]} ${PERIOD.slice(0, 4)}` },
    // status gaji bulan ini per karyawan (id karyawan -> pembayaran); karyawan yang belum ada di sini belum dibayar
    payrollPaid: seesPay ? Object.fromEntries(Object.entries(payrollPaid[PERIOD] ?? {}).map(([id, { proof, ...rest }]) => [id, { ...rest, hasProof: !!proof }])) : {},
    payAccounts: accounts.map((a) => ({ id: a.id, name: a.name, type: a.type })),
    // departemen = peran (divisi) + departemen lama yang masih dipakai karyawan
    departments: [...new Set([...roles.map((r) => r.label), ...employees.map((e) => e.department)])],
    // peran akun tiap karyawan (dari data tim); employees di sini bukan salinan master
    employees: employees.map((e) => {
      const m = memberStore.find((x) => x.email.toLowerCase() === e.email.toLowerCase());
      return { ...hide(e), role: m?.role, photo: m?.photo, access: m && m.role !== "owner" && m.role !== "admin" ? effectivePerms(m.email, m.role) : undefined, accountStatus: m?.status };
    }),
    leaves,
    attendance: buildAttendance(),
  };
}
