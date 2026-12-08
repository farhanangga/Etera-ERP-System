/* Sumber data endpoint GET /api/dashboard/settings/notifications. Dipindahkan dari halaman frontend
   (notifications/page.tsx); tipe datanya ada di src/types/dashboard/. */
import type { NotificationsData } from "../../types/dashboard/settings";

/* DATA HALAMAN NOTIFICATIONS (statis). Izin halaman: settings:view.
   Jenis pemberitahuan hanya tampil bila peran punya izin `perm` di tiap item.
   Catatan: hanya untuk prototipe. Perubahan tidak tersimpan. */
const data: NotificationsData = {
  notifications: [
    { id: "low-stock", label: "Low stock", description: "A product falls below its minimum stock.", perm: "stock:low", defaults: { inApp: true, email: true } },
    { id: "new-order", label: "New orders", description: "A customer order is created or needs attention.", perm: "orders:pending", defaults: { inApp: true, email: false } },
    { id: "overdue-invoice", label: "Overdue invoices", description: "A customer invoice passes its due date.", perm: "invoices:unpaid", defaults: { inApp: true, email: true } },
    { id: "supplier-payment", label: "Supplier bills due", description: "A purchase bill is about to fall due.", perm: "purchasing:payment", defaults: { inApp: true, email: true } },
    { id: "leave-request", label: "Leave requests", description: "An employee submits a leave request to decide.", perm: "hr:manage", defaults: { inApp: true, email: true } },
    { id: "weekly-summary", label: "Weekly summary", description: "A recap of sales, purchases, and cash every Monday.", perm: "kpi:business", defaults: { inApp: false, email: true } },
  ],
};

export default data;
