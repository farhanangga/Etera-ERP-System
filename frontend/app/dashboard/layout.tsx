// app/dashboard/layout.tsx
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AppShell from "@/components/dashboard/AppShell";
import type { ShellConfig } from "@/components/dashboard/types";
import { ApiError, fetchDashboard } from "@/lib/api";
import { sessionEmail } from "@/lib/auth";

const SIGN_IN = "/auth/signIn";

async function ShellWithConfig({ children }: { children: React.ReactNode }) {
  // belum login (tidak ada cookie sesi yang sah): ke halaman Sign In
  if (!(await sessionEmail())) redirect(SIGN_IN);

  let config: ShellConfig | undefined;
  let failure: unknown;
  try {
    config = await fetchDashboard<ShellConfig>("config");
  } catch (e) {
    failure = e;
  }
  // akun sudah tidak aktif / dihapus dari tim: sesi tidak berlaku lagi
  if (failure instanceof ApiError && failure.status === 401) redirect(SIGN_IN);

  if (!config) {
    const e = failure;
    return (
      <div className="grid min-h-[100svh] place-items-center bg-[color:var(--surface)] px-6 text-center text-[color:var(--ink)]">
        <div className="max-w-sm">
          <h1 className="text-2xl font-black tracking-tight">Can’t load the dashboard</h1>
          <p className="mt-3 text-sm text-[color:var(--muted)]">
            The server isn’t responding right now. Make sure the backend is running, then try again.
          </p>
          <a
            href=""
            className="mt-6 inline-flex items-center justify-center rounded-full bg-[color:var(--brand)] px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[color:var(--accent)] hover:text-[color:var(--on-accent)]"
          >
            Try again
          </a>
          {process.env.NODE_ENV !== "production" && e instanceof Error && (
            <p className="mt-6 break-words text-xs text-[color:var(--muted)]/70">{e.message}</p>
          )}
        </div>
      </div>
    );
  }
  return <AppShell config={config}>{children}</AppShell>;
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // dicek sebelum apa pun dikirim ke browser, jadi tanpa sesi yang sah hasilnya redirect sungguhan (307)
  if (!(await sessionEmail())) redirect(SIGN_IN);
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