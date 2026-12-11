/* Sumber data endpoint GET /api/dashboard/settings/theme. Dipindahkan dari halaman frontend
   (theme/page.tsx); tipe datanya ada di src/types/dashboard/. */
import type { ThemeData } from "../../types/dashboard/settings";
import { theme } from "../../store";

/* DATA HALAMAN THEME COLOR (statis dulu). Izin halaman: settings:view.
   Pengguna hanya memilih kelompok warna yang sudah ditentukan di sini
   (tidak ada pilihan warna bebas). Tiap kelompok punya tiga warna:
   - primary    → sidebar, tombol, judul
   - accent     → sorotan, menu aktif, hover
   - background → latar halaman
   Tambah atau ubah kelompok dengan mengedit `light` dan `dark`.
   `selected` = pilihan perusahaan (id kelompok dan status dark mode), disimpan lewat
   PUT /api/dashboard/settings/theme dan langsung diterapkan ke seluruh aplikasi
   (warnanya dikirim lewat GET /config -> theme, lalu dijadikan variabel CSS). */
const data: ThemeData = {
  light: [
    { id: "brown-orange", name: "Brown & Orange", description: "The ETERA default.", colors: { primary: "#1f1218", accent: "#ff9d66", background: "#ffffff" } },
    { id: "ocean", name: "Ocean", description: "Deep blue with a cool aqua accent.", colors: { primary: "#0f2a43", accent: "#4cc3d9", background: "#ffffff" } },
    { id: "forest", name: "Forest", description: "Dark green with a fresh leaf accent.", colors: { primary: "#14281d", accent: "#8bd17c", background: "#ffffff" } },
    { id: "plum", name: "Plum", description: "Deep purple with a soft orchid accent.", colors: { primary: "#2a1033", accent: "#e58cff", background: "#ffffff" } },
  ],
  dark: [
    { id: "dark-brown", name: "Dark Brown", description: "The default dark look.", colors: { primary: "#2b1a21", accent: "#ff9d66", background: "#170d12" } },
    { id: "dark-ocean", name: "Dark Ocean", description: "Night blue with an aqua accent.", colors: { primary: "#12283a", accent: "#4cc3d9", background: "#0b1620" } },
    { id: "dark-forest", name: "Dark Forest", description: "Deep green with a leaf accent.", colors: { primary: "#162b1e", accent: "#8bd17c", background: "#0d1a12" } },
    { id: "dark-plum", name: "Dark Plum", description: "Midnight purple with an orchid accent.", colors: { primary: "#2a1433", accent: "#e58cff", background: "#170b1c" } },
  ],
  // pilihan perusahaan yang sedang aktif (disimpan per perusahaan, lihat store/factories.ts)
  get selected() {
    return theme;
  },
};

export default data;
