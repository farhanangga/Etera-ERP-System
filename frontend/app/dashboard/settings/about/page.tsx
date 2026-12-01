import type { Metadata } from "next";
import AboutView from "@/components/settings/AboutView";
import type { AboutData } from "@/components/settings/types";
import { brand } from "@/lib/content";

export const metadata: Metadata = {
  title: "Website information – Settings – ETERA",
  description: "Version, last update, and general details about this site.",
};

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

export default function AboutPage() {
  return <AboutView data={data} />;
}
