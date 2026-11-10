"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useScrollLock } from "@/lib/lenis";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
};

/** A side drawer on the native dialog element, which handles focus and Escape. */
export function Sheet({ open, onClose, label, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useScrollLock(open);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={label}
      data-lenis-prevent
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="flex h-full scroll-pt-20 flex-col overflow-y-auto">
        <div className="sticky top-0 z-10 flex justify-end bg-carbon/90 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-3 text-sm underline underline-offset-4 hover:text-glow"
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
