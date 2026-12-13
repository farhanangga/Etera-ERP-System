/* Data contoh tambahan untuk workspace demo: task (judul + deskripsi) untuk SETIAP karyawan
   dan riwayat gaji 5 bulan terakhir (sudah dibayar, lengkap dengan nomor referensi). */
import type { Task } from "../types/dashboard/tasks";
import type { Workspace } from "./factories";
import { TODAY } from "./clock";
import { addDays } from "./util";
import { payrollOf } from "./payroll";

type Tpl = [title: string, description: string];

const BY_ROLE: Record<string, Tpl[]> = {
  sales: [
    ["Follow up open quotations", "Call every customer with a quotation older than 5 days and record the answer in the order notes."],
    ["Visit two key accounts", "Check shelf stock, take reorders, and note any complaints for the weekly meeting."],
    ["Update the customer list", "Fix missing phone numbers and mark customers who have not ordered in 90 days."],
  ],
  warehouse: [
    ["Stock count for one shelf row", "Count the physical stock and record any difference in Inventory › Stock count."],
    ["Prepare outgoing deliveries", "Pack the orders due this week and attach the delivery notes."],
    ["Tidy the receiving area", "Re-label pallets and clear the aisle before the next supplier delivery."],
  ],
  finance: [
    ["Reconcile the bank statement", "Match every line of this month’s bank statement with the Finance transactions."],
    ["Chase overdue invoices", "Send a reminder to customers with invoices more than 14 days overdue."],
    ["Prepare the monthly expense summary", "List expenses by category and flag anything above the usual range."],
  ],
  hr: [
    ["Update employee records", "Check phone numbers, positions and salary data are current for every employee."],
    ["Review pending leave requests", "Approve or reject open leave requests and tell the employees."],
    ["Prepare the monthly payroll", "Check unpaid-leave days, then pay salaries from the Payroll tab with the payment proof."],
  ],
  manager: [
    ["Weekly operations review", "Review sales, stock and cash, then share three action points with the team."],
    ["Supplier price comparison", "Compare the main suppliers on price and lead time and recommend one."],
    ["Set next month’s targets", "Agree on sales and cost targets with each division head."],
  ],
  staff: [
    ["Keep the display and price tags up to date", "Walk through the store every morning and fix missing or wrong price tags."],
    ["Help with the weekly stock check", "Support the warehouse team and report any damaged items."],
    ["Write the daily shift report", "Short summary of sales, issues and requests from customers."],
  ],
  admin: [
    ["Review team access", "Check that every employee has only the pages they need."],
    ["Check the company settings", "Confirm the company address, tax rate and invoice prefix are correct."],
  ],
  owner: [
    ["Review the monthly report", "Read the sales, finance and HR reports and note questions for each division head."],
    ["Approve next month’s budget", "Check the draft budget with Finance and approve it."],
  ],
};
const GENERIC: Tpl[] = [
  ["Weekly progress note", "Write a short note on what was finished this week and what is blocked."],
  ["Support the team on a shared task", "Ask your division head where help is needed most and take one item."],
  ["Update your working documents", "Clean up files and notes so a colleague can take over if needed."],
];

export function withDemoData(w: Workspace): Workspace {
  const emails = new Set(w.tasks.map((t) => t.assigneeEmail.toLowerCase()));
  const owner = w.members.find((m) => m.role === "owner") ?? w.members[0];
  if (!owner) return w;
  const headOf = (roleId: string) => {
    const h = w.roles.find((r) => r.id === roleId)?.headEmail;
    return w.members.find((m) => m.email.toLowerCase() === h?.toLowerCase());
  };
  const tasks: Task[] = [...w.tasks];
  let n = 1;
  w.members.forEach((m, mi) => {
    if (m.status !== "active" || emails.has(m.email.toLowerCase())) return;
    const tpls = BY_ROLE[m.role] ?? GENERIC;
    const count = 2 + (mi % 2);
    for (let i = 0; i < count; i++) {
      const [title, description] = tpls[(i + mi) % tpls.length] ?? GENERIC[0]!;
      const head = headOf(m.role);
      const by = head && head.email.toLowerCase() !== m.email.toLowerCase() ? head : owner;
      const state = (mi + i) % 4; // campuran: belum mulai, berjalan, hampir selesai, selesai
      const progress = [0, 35, 80, 100][state]!;
      const status: Task["status"] = progress >= 100 ? "done" : progress > 0 ? "in_progress" : "todo";
      const dueIn = [9, 4, 2, -1][state]! + i * 3;
      const created = addDays(TODAY, -(4 + i * 2));
      tasks.push({
        id: `tk-demo-${n++}`,
        title,
        description,
        assigneeEmail: m.email,
        assignedByEmail: by.email,
        assignedByName: by.name,
        priority: (["normal", "high", "low"] as const)[(mi + i) % 3]!,
        due: addDays(TODAY, dueIn),
        status,
        progress,
        createdOn: created,
        updatedOn: progress > 0 ? addDays(TODAY, -1) : created,
        ...(status === "done" ? { completedOn: addDays(TODAY, -1) } : {}),
        updates: progress > 0 ? [{ at: `${addDays(TODAY, -1)}T15:30:00+07:00`, by: m.name, text: status === "done" ? "Finished and checked." : "Working on it, on track.", progress, status }] : [],
      });
    }
  });

  // riwayat gaji 5 bulan terakhir (sudah dibayar; bukan transaksi baru di Finance)
  const cur = TODAY.slice(0, 7);
  const months: string[] = [];
  for (let k = 5; k >= 1; k--) months.push(addDays(`${cur}-01`, -k * 30).slice(0, 7));
  const uniq = [...new Set(months)].filter((x) => x < cur);
  const payrollPaid = { ...w.payrollPaid };
  const acct = w.accounts.find((a) => a.id === "a2") ?? w.accounts[0];
  uniq.forEach((mo) => {
    const bucket = { ...(payrollPaid[mo] ?? {}) };
    w.employees.forEach((e, ei) => {
      if (e.status !== "active" || e.joined.slice(0, 7) > mo || bucket[e.id]) return;
      const day = 25 + (ei % 3);
      bucket[e.id] = {
        date: `${mo}-${String(day).padStart(2, "0")}`,
        by: owner.name,
        amount: payrollOf(e, mo, w.leaves).net,
        accountId: acct?.id ?? "",
        reference: `TRF-${mo.slice(2, 4)}${mo.slice(5, 7)}-${String(1000 + ei * 7)}`,
        ledger: false,
      };
    });
    payrollPaid[mo] = bucket;
  });
  return { ...w, tasks, payrollPaid };
}
