/* Sumber data endpoint GET /api/dashboard/settings/theme. Tipe datanya ada di src/types/dashboard/. */
import type { ThemeData } from "../../types/dashboard/settings";
import { themeOf } from "../../store/accountTheme";
import { currentActor } from "../../store/context";

/* DATA HALAMAN THEME COLOR. Izin halaman: settings:view.
   Tema berlaku per akun, jadi setiap akun boleh mengubah temanya sendiri.
   Pengguna hanya memilih salah satu dari 12 kelompok warna (6 terang + 6 gelap); memilih
   kelompok gelap otomatis menjadikan aplikasi bermode gelap. Tiap kelompok punya tiga warna:
   - primary    → mode terang: teks, sidebar, tombol.  Mode gelap: kartu.
   - accent     → sorotan, menu aktif, hover
   - background → latar halaman
   Tambah tema dengan menambah satu baris di `light` atau `dark`. Pilihan disimpan per akun
   lewat PUT /api/dashboard/me/theme, lalu dikirim lewat GET /config -> theme dan dijadikan
   variabel CSS oleh frontend. */
export const THEMES: Omit<ThemeData, "selected"> = {
  light: [
    { id: "brown-orange", name: "Brown & Orange", description: "The ETERA default.", colors: { primary: "#1f1218", accent: "#ff9d66", background: "#ffffff" } },
    { id: "ocean", name: "Ocean", description: "Deep blue with a cool aqua accent.", colors: { primary: "#0f2a43", accent: "#4cc3d9", background: "#ffffff" } },
    { id: "forest", name: "Forest", description: "Dark green with a fresh leaf accent.", colors: { primary: "#14281d", accent: "#8bd17c", background: "#ffffff" } },
    { id: "plum", name: "Plum", description: "Deep purple with a soft orchid accent.", colors: { primary: "#2a1033", accent: "#e58cff", background: "#ffffff" } },
    { id: "rose", name: "Rose", description: "Wine red with a warm pink accent.", colors: { primary: "#33101f", accent: "#ff8fa8", background: "#ffffff" } },
    { id: "graphite", name: "Graphite", description: "Charcoal with a sharp lime accent.", colors: { primary: "#1b1f24", accent: "#b6e04a", background: "#ffffff" } },
  ],
  dark: [
    { id: "dark-brown", name: "Dark Brown", description: "The default dark look.", colors: { primary: "#2b1a21", accent: "#ff9d66", background: "#170d12" } },
    { id: "dark-ocean", name: "Dark Ocean", description: "Night blue with an aqua accent.", colors: { primary: "#12283a", accent: "#4cc3d9", background: "#0b1620" } },
    { id: "dark-forest", name: "Dark Forest", description: "Deep green with a leaf accent.", colors: { primary: "#162b1e", accent: "#8bd17c", background: "#0d1a12" } },
    { id: "dark-plum", name: "Dark Plum", description: "Midnight purple with an orchid accent.", colors: { primary: "#2a1433", accent: "#e58cff", background: "#170b1c" } },
    { id: "dark-rose", name: "Dark Rose", description: "Deep wine with a pink accent.", colors: { primary: "#35121f", accent: "#ff8fa8", background: "#1c0a12" } },
    { id: "dark-graphite", name: "Dark Graphite", description: "Near-black steel with a lime accent.", colors: { primary: "#1f242b", accent: "#b6e04a", background: "#111418" } },
  ],
};

export default function build(): ThemeData {
  return { ...THEMES, selected: themeOf(currentActor()?.email ?? "") };
}
