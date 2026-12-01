import type { Metadata } from "next";
import ThemeView from "@/components/settings/ThemeView";
import type { ThemeData } from "@/components/settings/types";

export const metadata: Metadata = {
  title: "Theme color – Settings – ETERA",
  description: "Brand colors and dark mode.",
};

/* DATA HALAMAN THEME COLOR (statis dulu). Izin halaman: settings:view.
   Tiga warna utama: coklat (primary), orange (accent), putih (background).
   Pilihan warna dan dark mode baru mengubah pratinjau di halaman ini,
   belum diterapkan ke seluruh aplikasi. */
const data: ThemeData = {
  colors: [
    { id: "primary", label: "Primary (brown)", hint: "Sidebar, buttons, and headings.", value: "#1f1218" },
    { id: "accent", label: "Accent (orange)", hint: "Highlights, active menu, and hover.", value: "#ff9d66" },
    { id: "background", label: "Background (white)", hint: "Pages and cards.", value: "#ffffff" },
  ],
  darkMode: false,
};

export default function ThemePage() {
  return <ThemeView data={data} />;
}
