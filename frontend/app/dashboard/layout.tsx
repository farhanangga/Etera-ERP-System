import AppShell from "@/components/dashboard/AppShell";
import type { ShellConfig } from "@/components/dashboard/types";
import { fetchDashboard } from "@/lib/api";

/* Layout ini membungkus semua halaman di app/dashboard/*, jadi sidebar tidak
   dimuat ulang saat pindah halaman. Sidebar, topbar, dan izin per peran
   diambil dari backend (GET /api/dashboard/config; sumbernya
   src/data/dashboard/config.ts di folder backend). */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  let config: ShellConfig;
  try {
    config = await fetchDashboard<ShellConfig>("config");
  } catch (e) {
    return (
      <div className="grid min-h-[100svh] place-items-center bg-white px-6 text-center text-[#1f1218]">
        <div className="max-w-sm">
          <h1 className="text-2xl font-black tracking-tight">Can’t load the dashboard</h1>
          <p className="mt-3 text-sm text-[#5d4a52]">
            The server isn’t responding right now. Make sure the backend is running, then try again.
          </p>
          <a
            href=""
            className="mt-6 inline-flex items-center justify-center rounded-full bg-[#1f1218] px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#ff9d66] hover:text-[#1f1218]"
          >
            Try again
          </a>
          {process.env.NODE_ENV !== "production" && e instanceof Error && <p className="mt-6 break-words text-xs text-[#5d4a52]/70">{e.message}</p>}
        </div>
      </div>
    );
  }
  return <AppShell config={config}>{children}</AppShell>;
}
