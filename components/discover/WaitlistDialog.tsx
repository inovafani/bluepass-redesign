"use client";

import { useEffect, useRef } from "react";
import { lockScroll, unlockScroll } from "@/lib/lenis";
import { WaitlistCard } from "./WaitlistGate";

/**
 * The Trips page's coming-soon card as a popup, for buttons elsewhere that would lead into trips
 * while `WAITLIST_POPUP_ENABLED` keeps them locked. A native <dialog>: Escape, focus trap and the
 * top layer come free. The card stays mounted while closed, so its photo is loaded before the
 * first open and a finished signup still shows "on the list" on the next one.
 */
export default function WaitlistDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d || !open) return;
    d.showModal();
    lockScroll();
    return () => {
      d.close();
      unlockScroll();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="wldialog"
      aria-label="Bluepass is coming soon"
      data-lenis-prevent
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <WaitlistCard inDialog />
      <button type="button" className="wldialog__close" onClick={onClose} aria-label="Close">
        ✕
      </button>
    </dialog>
  );
}
