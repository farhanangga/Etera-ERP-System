/* Sumber data endpoint GET /api/dashboard/salary: status gaji milik akun yang sedang melihat
   (sudah dikirim atau belum), untuk SEMUA peran. Hanya data milik sendiri yang dikirim. */
import type { SalaryData, SalarySlip } from "../../types/dashboard/tasks";
import { TODAY, accounts, employees, monthLabel } from "../../store";
import { currentActor } from "../../store/context";
import { payrollOf } from "../../store/payroll";
import { payrollPaid } from "../../store/payrollState";
import { sameEmail } from "../../store/taskAccess";

export default function build(): SalaryData {
  const actor = currentActor();
  const emp = actor ? employees.find((e) => sameEmail(e.email, actor.email)) : undefined;
  const month = TODAY.slice(0, 7);

  const slip = (m: string): SalarySlip => {
    const paid = emp ? payrollPaid[m]?.[emp.id] : undefined;
    const row = emp ? payrollOf(emp, m) : undefined;
    return {
      month: m,
      label: monthLabel(m),
      gross: row?.gross ?? 0,
      social: row?.social ?? 0,
      unpaid: row?.unpaid ?? 0,
      unpaidDays: row?.unpaidDays ?? 0,
      // bila sudah dibayar, jumlah yang dikirim sama dengan yang tercatat saat dibayar
      net: paid?.amount ?? row?.net ?? 0,
      status: paid ? "paid" : "unpaid",
      ...(paid ? { paidOn: paid.date, paidFrom: accounts.find((a) => a.id === paid.accountId)?.name ?? "" } : {}),
    };
  };

  const history = emp
    ? Object.keys(payrollPaid)
        .filter((m) => m !== month && payrollPaid[m]?.[emp.id])
        .sort((a, b) => b.localeCompare(a))
        .map(slip)
    : [];

  return {
    today: TODAY,
    hasSalary: !!emp && emp.baseSalary + emp.allowance > 0,
    name: emp?.name ?? actor?.name ?? "",
    position: emp?.position ?? "",
    current: slip(month),
    history,
  };
}
