/* Tipe halaman Tasks: tugas yang diberikan Owner/Admin (ke siapa saja) atau ketua divisi (ke staf divisinya). */
export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "normal" | "high";

export type TaskUpdate = { at: string; by: string; text: string; progress: number; status: TaskStatus };

export type Task = {
  id: string;
  title: string;
  description: string;
  /** email penerima task (email unik di seluruh aplikasi, dan tidak bisa diubah) */
  assigneeEmail: string;
  assignedByEmail: string;
  assignedByName: string;
  priority: TaskPriority;
  due: string; // YYYY-MM-DD
  status: TaskStatus;
  progress: number; // 0..100
  createdOn: string; // YYYY-MM-DD
  updatedOn: string; // YYYY-MM-DD
  completedOn?: string;
  updates: TaskUpdate[]; // catatan progres terbaru di depan
};

/** Task + info penerima yang sudah dihitung server */
export type TaskView = Task & { assigneeName: string; roleId: string; roleLabel: string; position: string; overdue: boolean; daysLeft: number };

export type PersonProgress = {
  email: string;
  name: string;
  position: string;
  roleId: string;
  roleLabel: string;
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  overdue: number;
  /** rata-rata progres semua task (0..100) */
  avgProgress: number;
  /** done / total (0..100), 0 bila belum ada task */
  completion: number;
};

export type DivisionProgress = {
  roleId: string;
  label: string;
  headName?: string;
  headEmail?: string;
  members: number;
  total: number;
  done: number;
  overdue: number;
  avgProgress: number;
};

/** Seberapa banyak yang boleh dilihat pemilik akun:
    all = semua divisi dan staf (Owner/Admin), division = staf di divisi yang dia pimpin, self = hanya task sendiri */
export type TaskScope = "all" | "division" | "self";

export type TasksData = {
  today: string;
  scope: TaskScope;
  me: { email: string; name: string; roleId: string; roleLabel: string; headOf?: { roleId: string; label: string } };
  /** orang yang boleh diberi task oleh akun ini (kosong = tidak boleh memberi task) */
  assignable: { email: string; name: string; position: string; roleId: string; roleLabel: string }[];
  tasks: TaskView[];
  people: PersonProgress[];
  divisions: DivisionProgress[];
};

/** Status gaji milik sendiri */
export type SalaryData = {
  today: string;
  hasSalary: boolean;
  name: string;
  position: string;
  current: SalarySlip;
  history: SalarySlip[];
  /** tabel gaji bulanan, bulan terbaru di depan */
  months: SalarySlip[];
};

export type SalaryDetail = { slip: SalarySlip; proof: { name: string; type: string; data: string } | null };

export type SalarySlip = {
  month: string; // YYYY-MM
  label: string;
  gross: number;
  social: number;
  unpaid: number;
  unpaidDays: number;
  net: number;
  status: "paid" | "unpaid";
  paidOn?: string;
  /** nama rekening/kas sumber pembayaran */
  paidFrom?: string;
  reference?: string;
  note?: string;
  paidBy?: string;
  hasProof?: boolean;
};
