import type { Metadata } from "next";
import CompanyView from "@/components/settings/CompanyView";
import type { CompanyData } from "@/components/settings/types";

export const metadata: Metadata = {
  title: "Company – Settings – ETERA",
  description: "Your business details and billing defaults.",
};

/* DATA HALAMAN COMPANY (statis). Izin: settings:company (Owner, Admin).
   Catatan: hanya untuk prototipe. Perubahan tidak tersimpan (hilang saat
   halaman dimuat ulang). Untuk produksi, simpan lewat API dan cek izin di server. */
const data: CompanyData = {
  company: {
    name: "Toko Rina",
    address: "Jl. Braga No. 21, Bandung, Jawa Barat 40111",
    phone: "022-1234-5678",
    email: "hello@tokorina.id",
    taxId: "",
    timezone: "Asia/Jakarta",
    taxRate: 11,
    invoicePrefix: "INV",
    currency: "IDR",
  },
  timezones: [
    { value: "Asia/Jakarta", label: "WIB – Jakarta (UTC+7)" },
    { value: "Asia/Makassar", label: "WITA – Makassar (UTC+8)" },
    { value: "Asia/Jayapura", label: "WIT – Jayapura (UTC+9)" },
  ],
};

export default function CompanyPage() {
  return <CompanyView data={data} />;
}
