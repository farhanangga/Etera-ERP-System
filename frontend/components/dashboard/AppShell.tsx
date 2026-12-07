"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { SESSION_KEY, clearSession, readSession, saveSession } from "@/lib/session";
import { AppContext } from "./app-context";
import Sidebar from "./Sidebar";
import SignOutModal from "./SignOutModal";
import Topbar from "./Topbar";
import type { Permission, Role, SessionUser, ShellConfig } from "./types";

/** Kerangka bersama semua halaman setelah login: sidebar + topbar + konteks peran */
export default function AppShell({ config, children }: { config: ShellConfig; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [role, setRole] = useState<Role>("staff");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmOut, setConfirmOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // pindah halaman (termasuk kembali ke Sign In): pastikan modal tidak tertinggal terbuka
  useEffect(() => {
    setConfirmOut(false);
    setSigningOut(false);
  }, [pathname]);

  // baca sesi dari Sign In
  useEffect(() => {
    const session = readSession();
    if (session) {
      setUser(session);
      const r = session.role.toLowerCase();
      setRole(r in config.roleInfo ? (r as Role) : "staff");
    } else if (config.settings.requireLogin) {
      router.replace(config.settings.signInHref);
    } else {
      setUser(config.settings.fallbackUser);
      const r = config.settings.fallbackUser.role.toLowerCase();
      setRole(r in config.roleInfo ? (r as Role) : "owner");
    }
  }, [config, router]);

  const can = (perm: Permission) => config.permissions[role].includes(perm);

  function updateUser(patch: Partial<SessionUser>) {
    if (!user) return;
    const next = { ...user, ...patch };
    setUser(next);
    try {
      // simpan di tempat yang sama dengan sesi saat ini (ingat saya = localStorage)
      saveSession(next, window.localStorage.getItem(SESSION_KEY) !== null);
    } catch {}
  }

  /** Tombol Sign out hanya membuka konfirmasi; sesi dihapus setelah dikonfirmasi */
  function signOut() {
    setConfirmOut(true);
  }

  async function confirmSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    await new Promise((r) => setTimeout(r, 700));
    clearSession();
    router.replace(config.settings.signInHref);
  }

  if (!user) {
    return (
      <div className="grid min-h-[100svh] place-items-center bg-white">
        <span className="h-8 w-8 animate-spin rounded-full border-4 border-[#ff9d66] border-t-transparent" aria-label="Loading" />
      </div>
    );
  }

  return (
    <AppContext.Provider value={{ role, user, roleInfo: config.roleInfo, can, updateUser, signOut }}>
      <div className="app-shell min-h-[100svh] bg-white text-[#1f1218]">
        <Sidebar
          menu={config.menu}
          adminMenu={config.adminMenu}
          can={can}
          user={user}
          roleLabel={config.roleInfo[role].label}
          collapsed={collapsed}
          open={mobileOpen}
          onToggle={() => setCollapsed(!collapsed)}
          onClose={() => setMobileOpen(false)}
        />

        <div className={`relative transition-[padding] duration-300 ${collapsed ? "lg:pl-[84px]" : "lg:pl-64"}`}>
          {/* latar grid tipis */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[linear-gradient(rgba(31,18,24,.05)_1px,transparent_1px),linear-gradient(90deg,rgba(31,18,24,.05)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_80%_90%_at_80%_0%,black,transparent)]"
          />

          <Topbar
            notifications={config.notifications}
            onMenu={() => setMobileOpen(true)}
          />

          <main className="relative px-4 pb-12 pt-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>

      {confirmOut && <SignOutModal name={user.name} busy={signingOut} onCancel={() => setConfirmOut(false)} onConfirm={confirmSignOut} />}
    </AppContext.Provider>
  );
}
