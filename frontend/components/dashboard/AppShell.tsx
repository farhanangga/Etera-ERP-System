"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { clearSession } from "@/lib/session";
import { themeCss } from "@/lib/theme";
import { AppContext } from "./app-context";
import Sidebar from "./Sidebar";
import SignOutModal from "./SignOutModal";
import Topbar from "./Topbar";
import type { Permission, Role, SessionUser, ShellConfig } from "./types";

/** Kerangka bersama semua halaman setelah login: sidebar + topbar + konteks peran */
export default function AppShell({ config, children }: { config: ShellConfig; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  // akun yang login datang dari server (cookie sesi), bukan dari penyimpanan browser
  const user: SessionUser = config.me;
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmOut, setConfirmOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // pindah halaman (termasuk kembali ke Sign In): pastikan modal tidak tertinggal terbuka
  useEffect(() => {
    setConfirmOut(false);
    setSigningOut(false);
  }, [pathname]);

  // peran akun yang login; izin yang dipakai = izin peran ini milik perusahaannya
  const role: Role = user.role.toLowerCase() in config.roleInfo ? (user.role.toLowerCase() as Role) : "staff";

  const can = (perm: Permission) => (config.myPermissions ?? config.permissions[role] ?? []).includes(perm);

  /** Data akun sudah disimpan di server; ambil ulang supaya nama/perusahaan di sidebar ikut berubah */
  function updateUser(_patch: Partial<SessionUser>) {
    router.refresh();
  }

  /** Tombol Sign out hanya membuka konfirmasi; sesi dihapus setelah dikonfirmasi */
  function signOut() {
    setConfirmOut(true);
  }

  async function confirmSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    await new Promise((r) => setTimeout(r, 700));
    try {
      await fetch("/api/auth/signOut", { method: "POST" }); // hapus cookie sesi di server
    } catch {}
    clearSession();
    // muat ulang penuh: tidak ada data atau tema akun ini yang tertinggal untuk akun berikutnya
    window.location.replace(config.settings.signInHref);
  }

  const css = useMemo(() => themeCss(config.theme), [config.theme]);

  /* Tema hanya untuk dashboard. Next.js menyimpan halaman sebelumnya secara tersembunyi (tidak dihapus),
     dan <style> yang tersembunyi tetap berlaku. Jadi matikan saat dashboard disembunyikan, supaya
     landing page, Sign In, dan Sign Up selalu memakai warna bawaan. */
  const styleRef = useRef<HTMLStyleElement>(null);
  useLayoutEffect(() => {
    const el = styleRef.current;
    if (!el) return;
    el.media = "all";
    return () => {
      el.media = "not all";
    };
  }, []);

  return (
    <AppContext.Provider value={{ role, user, roleInfo: config.roleInfo, can, updateUser, signOut }}>
      <style ref={styleRef} dangerouslySetInnerHTML={{ __html: css }} />
      <div className="app-shell min-h-[100svh] bg-[color:var(--page)] text-[color:var(--ink)]">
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
