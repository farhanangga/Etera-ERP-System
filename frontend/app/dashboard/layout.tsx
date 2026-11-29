import AppShell from "@/components/dashboard/AppShell";
import { config } from "@/lib/dashboard-config";

/* Layout ini membungkus semua halaman di app/dashboard/*, jadi sidebar tidak
   dimuat ulang saat pindah halaman. Sidebar, topbar, dan izin per peran
   diatur di lib/dashboard-config.ts. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell config={config}>{children}</AppShell>;
}
