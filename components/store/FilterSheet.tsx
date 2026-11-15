"use client";

import { useRef, type ReactNode } from "react";

/**
 * One filter form, two presentations: a sidebar on desktop, a bottom sheet on
 * phones. The dialog stays in the page; CSS shows it inline from 1024px up.
 */
export function FilterSheet({ children, active }: { children: ReactNode; active: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="label sticky top-16 z-20 min-h-11 w-full cursor-pointer border border-ink bg-paper px-4 lg:hidden">
        Filter and sort{active ? ` (${active})` : ""}
      </button>
      <dialog ref={ref} aria-label="Filter and sort" onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
        className="filter-sheet mx-0 mt-auto mb-0 max-h-[85dvh] w-full max-w-none overflow-y-auto bg-paper p-5 text-ink backdrop:bg-ink/40">
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <h2 className="display text-3xl">Filter and sort</h2>
          <button type="button" onClick={() => ref.current?.close()} className="min-h-11 px-2 underline underline-offset-4">Close</button>
        </div>
        {children}
      </dialog>
    </>
  );
}
