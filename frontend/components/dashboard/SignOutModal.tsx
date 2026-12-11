"use client";

import { useCallback } from "react";
import { Icon } from "@/components/ui/Icon";
import Modal, { btnGhost } from "@/components/ui/Modal";

/** Konfirmasi sebelum Sign out. Saat `busy`, modal tidak bisa ditutup. */
export default function SignOutModal({
  name,
  busy,
  onCancel,
  onConfirm,
}: {
  name: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const close = useCallback(() => {
    if (!busy) onCancel();
  }, [busy, onCancel]);

  return (
    <Modal title="Sign out?" onClose={close}>
      <div className="grid gap-6">
        <div className="flex items-start gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#c8362b]/10 text-[#9f2a20]">
            <Icon name="logout" className="h-5 w-5" />
          </span>
          <p className="text-sm leading-relaxed text-[color:var(--muted)]">
            You’re signed in as <b className="text-[color:var(--ink)]">{name}</b>. You’ll need to sign in again to get back to your workspace.
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} disabled={busy} autoFocus className={`${btnGhost} disabled:pointer-events-none disabled:opacity-60`}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#c8362b] px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#9f2a20] disabled:pointer-events-none disabled:opacity-60"
          >
            {busy ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Signing out…
              </>
            ) : (
              <>
                <Icon name="logout" className="h-4 w-4" />
                Sign out
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}
