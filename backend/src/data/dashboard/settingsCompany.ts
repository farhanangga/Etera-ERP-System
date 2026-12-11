/* Sumber data endpoint GET /api/dashboard/settings/company. Dipindahkan dari halaman frontend
   (company/page.tsx); tipe datanya ada di src/types/dashboard/. */
import type { CompanyData } from "../../types/dashboard/settings";
import { company } from "../../store";

/* DATA HALAMAN COMPANY (statis). Izin: settings:company (Owner, Admin).
   Disimpan per perusahaan lewat PUT /api/dashboard/settings/company. */
export default function build(): CompanyData {
  return {
    company, // data perusahaan yang sedang aktif
    timezones: [
      { value: "Asia/Jakarta", label: "WIB – Jakarta (UTC+7)" },
      { value: "Asia/Makassar", label: "WITA – Makassar (UTC+8)" },
      { value: "Asia/Jayapura", label: "WIT – Jayapura (UTC+9)" },
    ],
  };
}
