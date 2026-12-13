import { Router, type Request, type Response } from "express";
import { config } from "../data/dashboard/config";
import { activate, findMemberAnywhere } from "../store";
import { currentActor, setCurrentActor } from "../store/context";
import * as act from "../store/actions";
import type { Actor, Result } from "../store/actions";
import type { Permission, Role } from "../types/dashboard/shell";
import main from "../data/dashboard/main";
import finance from "../data/dashboard/finance";
import hr from "../data/dashboard/hr";
import inventory from "../data/dashboard/inventory";
import purchasing from "../data/dashboard/purchasing";
import reports from "../data/dashboard/reports";
import sales from "../data/dashboard/sales";
import team from "../data/dashboard/team";
import tasksData from "../data/dashboard/tasks";
import salary, { salaryDetail } from "../data/dashboard/salary";
import profile from "../data/dashboard/profile";
import settings from "../data/dashboard/settings";
import settingsAbout from "../data/dashboard/settingsAbout";
import settingsActivity from "../data/dashboard/settingsActivity";
import settingsCompany from "../data/dashboard/settingsCompany";
import settingsNotifications from "../data/dashboard/settingsNotifications";
import settingsTheme from "../data/dashboard/settingsTheme";

const router = Router();

/* =====================================================================
   DATA HALAMAN DASHBOARD.
   - GET  : membaca data (dihitung ulang dari src/store setiap diminta) dan membalas { success, data }.
   - POST/PATCH/PUT/DELETE : mengubah data lewat src/store/actions.ts. Pelaku diketahui dari header
     x-user-email (diteruskan server Next.js dari sesi login), lalu izinnya dicek di sini.
   Dilindungi x-api-key (lihat middlewares/apiKeyMiddleware.ts), jadi hanya dipanggil dari
   server Next.js, bukan langsung dari browser.
   Catatan: header x-user-email belum dibuktikan dengan token. Saat memakai database,
   ganti dengan sesi/JWT yang ditandatangani server.
   ===================================================================== */

/* ---------- perusahaan aktif + pelaku (SEBELUM semua route di bawah) ----------
   Email dari header x-user-email menentukan perusahaan mana yang datanya dibaca/diubah, jadi satu
   perusahaan tidak pernah melihat data perusahaan lain. Tanpa akun aktif: 401. */
router.use((req, res, next) => {
  const email = String(req.headers["x-user-email"] ?? "").trim();
  const hit = email ? findMemberAnywhere(email) : undefined;
  if (!hit || hit.member.status !== "active" || !activate(hit.workspaceId)) {
    setCurrentActor(undefined);
    return res.status(401).json({ success: false, message: "Please sign in again." });
  }
  setCurrentActor({ name: hit.member.name || hit.member.email, email: hit.member.email, role: hit.member.role as Role });
  next();
});

type Builder = unknown | (() => unknown);
const endpoints: Record<string, Builder> = {
  "config": config,
  "main": main,
  "finance": finance,
  "hr": hr,
  "inventory": inventory,
  "purchasing": purchasing,
  "reports": reports,
  "sales": sales,
  "team": team,
  "tasks": tasksData,
  "salary": salary,
  "profile": profile,
  "settings": settings,
  "settings/about": settingsAbout,
  "settings/activity": settingsActivity,
  "settings/company": settingsCompany,
  "settings/notifications": settingsNotifications,
  "settings/theme": settingsTheme,
};

/** Halaman → izin yang dibutuhkan untuk membaca datanya (akses per akun benar-benar ditegakkan di server) */
const VIEW_PERM: Record<string, Permission> = {
  inventory: "inventory:view", sales: "sales:view", purchasing: "purchasing:view", finance: "finance:view",
  hr: "hr:view", reports: "reports:view", team: "team:manage", tasks: "tasks:view", salary: "salary:view",
};
for (const [path, data] of Object.entries(endpoints)) {
  router.get(`/${path}`, (_req, res) => {
    const need = VIEW_PERM[path] ?? (path.startsWith("settings") ? "settings:view" : path === "main" ? "dashboard:view" : undefined);
    const actor = currentActor();
    if (need && actor && !act.can(actor, need)) return res.status(403).json({ success: false, message: "You don’t have access to this page." });
    res.json({ success: true, data: typeof data === "function" ? (data as () => unknown)() : data });
  });
}

/* ---------- pelaku + izin ---------- */
function actorOf(_req: Request): Actor | undefined {
  return currentActor(); // sudah diisi middleware di atas
}

type Handler = (actor: Actor, req: Request) => Result<unknown>;
const body = (req: Request) => (req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {});

function mutation(method: "post" | "patch" | "put" | "delete", path: string, perm: Permission | null, run: Handler) {
  router[method](`/${path}`, (req: Request, res: Response) => {
    const actor = actorOf(req);
    if (!actor) return res.status(403).json({ success: false, message: "Your account isn’t an active member of this workspace." });
    if (perm && !act.can(actor, perm)) return res.status(403).json({ success: false, message: "Your role doesn’t have permission to do this." });
    const r = run(actor, req);
    if (!r.ok) return res.status(r.status).json({ success: false, message: r.message });
    res.json({ success: true, data: r.data });
  });
}

/* ---------- Sales ---------- */
mutation("post", "sales/customers", "sales:manage", (a, r) => act.createCustomer(a, body(r)));
mutation("post", "sales/orders", "sales:create", (a, r) => act.createOrder(a, body(r)));
mutation("patch", "sales/orders/:id/status", "sales:manage", (a, r) => act.setOrderStatus(a, String(r.params.id), body(r).to));
mutation("post", "sales/orders/:id/payments", "sales:payment", (a, r) => act.recordOrderPayment(a, String(r.params.id), body(r)));

/* ---------- Purchasing ---------- */
mutation("post", "purchasing/suppliers", "purchasing:manage", (a, r) => act.createSupplier(a, body(r)));
mutation("post", "purchasing/orders", "purchasing:create", (a, r) => act.createPurchaseOrder(a, body(r)));
mutation("patch", "purchasing/orders/:id/status", "purchasing:manage", (a, r) => act.setPurchaseStatus(a, String(r.params.id), body(r).to));
mutation("post", "purchasing/orders/:id/receipts", "purchasing:receive", (a, r) => act.receiveGoods(a, String(r.params.id), body(r)));
mutation("post", "purchasing/orders/:id/payments", "purchasing:payment", (a, r) => act.recordPoPayment(a, String(r.params.id), body(r)));

/* ---------- Inventory ---------- */
mutation("post", "inventory/products", "inventory:manage", (a, r) => act.createProduct(a, body(r)));
mutation("patch", "inventory/products/:id", "inventory:manage", (a, r) => act.updateProduct(a, String(r.params.id), body(r)));
mutation("post", "inventory/adjustments", "inventory:adjust", (a, r) => act.adjustStock(a, body(r)));

/* ---------- Finance ---------- */
mutation("post", "finance/payments", "finance:receivables", (a, r) => act.recordDocPayment(a, body(r)));
mutation("post", "finance/transactions", "finance:cashflow", (a, r) => act.addTransaction(a, body(r)));

/* ---------- HR ---------- */
mutation("post", "hr/employees", "hr:manage", (a, r) => act.createEmployee(a, body(r)));
mutation("patch", "hr/employees/:id", "hr:manage", (a, r) => act.updateEmployee(a, String(r.params.id), body(r)));
mutation("post", "hr/employees/:id/reset-password", "hr:manage", (a, r) => act.resetEmployeePassword(a, String(r.params.id), body(r)));
mutation("post", "hr/leaves", "hr:manage", (a, r) => act.requestLeave(a, body(r)));
mutation("patch", "hr/leaves/:id", "hr:manage", (a, r) => act.decideLeave(a, String(r.params.id), body(r).status));
mutation("post", "hr/payroll/pay", "hr:payroll", (a, r) => act.payEmployees(a, body(r)));

/* ---------- Team & Roles ---------- */
mutation("patch", "team/members/:id", "team:manage", (a, r) => act.changeMember(a, String(r.params.id), body(r)));
mutation("delete", "team/members/:id", "team:manage", (a, r) => act.removeMember(a, String(r.params.id)));
mutation("put", "team/permissions", "team:roles", (a, r) => act.savePermissions(a, body(r)));
mutation("post", "team/roles", "team:roles", (a, r) => act.createRole(a, body(r)));
mutation("patch", "team/roles/:id", "team:roles", (a, r) => act.updateRole(a, String(r.params.id), body(r)));
mutation("delete", "team/roles/:id", "team:roles", (a, r) => act.deleteRole(a, String(r.params.id)));

/* ---------- Tasks (aturan siapa boleh apa ada di store/taskAccess.ts, diperiksa di dalam aksinya) ---------- */
mutation("post", "tasks", "tasks:view", (a, r) => act.createTask(a, body(r)));
mutation("patch", "tasks/:id", "tasks:view", (a, r) => act.updateTask(a, String(r.params.id), body(r)));
mutation("delete", "tasks/:id", "tasks:view", (a, r) => act.deleteTask(a, String(r.params.id)));

/* ---------- Settings ---------- */
mutation("put", "settings/company", "settings:company", (a, r) => act.saveCompany(a, body(r)));

/* ---------- Akun sendiri (Profile, Notifications) ---------- */
mutation("put", "me/theme", null, (a, r) => act.saveTheme(a, body(r)));
mutation("put", "me/notifications", "settings:view", (a, r) => act.saveNotificationPrefs(a, body(r)));
mutation("patch", "me/profile", null, (a, r) => act.saveProfile(a, body(r)));
mutation("put", "me/preferences", null, (a, r) => act.savePreferences(a, body(r)));
mutation("post", "me/password", null, (a, r) => act.changePassword(a, body(r)));
router.get("/salary/:month", (req, res) => {
  const actor = actorOf(req);
  if (!actor) return res.status(403).json({ success: false, message: "Your account isn’t an active member of this workspace." });
  const m = String(req.params.month);
  if (!/^\d{4}-\d{2}$/.test(m)) return res.status(400).json({ success: false, message: "Invalid month." });
  res.json({ success: true, data: salaryDetail(m) });
});
router.get("/me", (req, res) => {
  const actor = actorOf(req);
  if (!actor) return res.status(403).json({ success: false, message: "Your account isn’t an active member of this workspace." });
  res.json({ success: true, data: act.getMe(actor) });
});

export default router;
