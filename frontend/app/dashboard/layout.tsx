// app/dashboard/layout.tsx
import { Suspense } from "react";
import AppShell from "@/components/dashboard/AppShell";
import type { ShellConfig } from "@/components/dashboard/types";
import { fetchDashboard } from "@/lib/api";

async function ShellWithConfig({ children }: { children: React.ReactNode }) {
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
          {process.env.NODE_ENV !== "production" && e instanceof Error && (
            <p className="mt-6 break-words text-xs text-[#5d4a52]/70">{e.message}</p>
          )}
        </div>
      </div>
    );
  }
  return <AppShell config={config}>{children}</AppShell>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <ShellWithConfig>{children}</ShellWithConfig>
    </Suspense>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-[100svh] animate-pulse">
      <div className="hidden w-64 bg-muted md:block" />
      <div className="flex-1 space-y-4 p-6">
        <div className="h-12 rounded bg-muted" />
        <div className="h-64 rounded bg-muted" />
      </div>
    </div>
  );
}