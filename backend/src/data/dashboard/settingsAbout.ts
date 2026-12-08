/* Sumber data endpoint GET /api/dashboard/settings/about. Dipindahkan dari halaman frontend
   (about/page.tsx); tipe datanya ada di src/types/dashboard/. */
import type { AboutData } from "../../types/dashboard/settings";

const brand = { name: "ETERA", email: "hello@etera.app" };

/* DATA HALAMAN WEBSITE INFORMATION (statis). Izin halaman: settings:view.
   Ubah `version` dan `lastUpdated` (YYYY-MM-DD) tiap rilis, lalu tambahkan
   satu entri di paling atas `releases`. */
const data: AboutData = {
  version: "1.0.0",
  lastUpdated: "2026-12-01",
  details: [
    { label: "Application", value: "ETERA ERP" },
    { label: "Release channel", value: "Prototype" },
    { label: "Specification", value: "PRD ETERA v1.0" },
    { label: "Modules", value: "Inventory, Sales, Purchasing, Finance, HR, Reports, Team & Roles, Settings" },
    { label: "Support", value: brand.email },
  ],
  releases: [
    {
      version: "1.0.0",
      date: "2026-12-01",
      notes: [
        "Settings is now a list of separate pages",
        "Added activity log, theme color, and website information",
        "Sidebar can collapse to icons",
      ],
    },
  ],
};

export default data;
