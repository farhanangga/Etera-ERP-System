"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";

type Props = {
  notifications: { text: string; time: string }[];
  onMenu: () => void;
};

export default function Topbar({ notifications, onMenu }: Props) {
  const [notifOpen, setNotifOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // tutup panel saat klik di luar
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const iconBtn =
    "relative grid h-10 w-10 place-items-center rounded-full border border-[color:var(--ink)]/10 bg-[color:var(--surface)] text-[color:var(--ink)] transition-colors duration-200 hover:bg-[color:var(--accent)]";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-[color:var(--ink)]/10 bg-[color:var(--surface)]/85 px-4 backdrop-blur sm:px-6 lg:px-8">
      <button type="button" onClick={onMenu} aria-label="Open menu" className={`${iconBtn} lg:hidden`}>
        <Icon name="menu" className="h-5 w-5" />
      </button>

      <div ref={ref} className="ml-auto flex items-center gap-2 sm:gap-3">
        {/* notifikasi */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen(!notifOpen)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className={iconBtn}
          >
            <Icon name="bell" className="h-5 w-5" />
            <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[color:var(--accent-strong)] ring-2 ring-[color:var(--surface)]" />
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-12 w-80 max-w-[85vw] rounded-2xl border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-2 shadow-[0_24px_48px_-20px_rgba(31,18,24,.45)]">
              <p className="px-3 py-2 text-sm font-black">Notifications</p>
              <ul>
                {notifications.map((n) => (
                  <li key={n.text} className="rounded-xl px-3 py-2.5 transition-colors hover:bg-[color:var(--accent)]/15">
                    <p className="text-sm font-semibold leading-snug">{n.text}</p>
                    <p className="mt-0.5 text-xs text-[color:var(--muted)]">{n.time}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}