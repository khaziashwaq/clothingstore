"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { isCurrent, type NavLink } from "./NavLinks";

/** Phones: every main destination in a full-height sheet, opened from the header. */
export function MobileMenu({ links }: { links: readonly NavLink[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  // Close once the next page is showing.
  useEffect(() => { ref.current?.close(); }, [path]);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} aria-haspopup="dialog"
        className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center md:hidden">
        <span className="sr-only">Menu</span>
        <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7h18M3 12h18M3 17h12" /></svg>
      </button>
      <dialog ref={ref} aria-label="Menu" onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
        className="mobile-menu m-0 h-dvh max-h-none w-[min(22rem,88vw)] bg-ink p-6 text-paper backdrop:bg-ink/50">
        <div className="flex items-center justify-between">
          <p className="ua-mono text-[var(--on-dark-soft,currentColor)]">Menu</p>
          <button type="button" onClick={() => ref.current?.close()} className="min-h-11 cursor-pointer px-2 underline underline-offset-4">Close</button>
        </div>
        <nav aria-label="Main" className="mt-8">
          <ul className="flex flex-col">
            {[["/", "Home"] as const, ...links.filter(([href]) => href !== "/")].map(([href, label]) => (
              <li key={href} className="border-b border-paper/20">
                <Link href={href} aria-current={isCurrent(href, path) ? "page" : undefined}
                  className="display flex min-h-14 items-center text-4xl aria-[current=page]:underline aria-[current=page]:decoration-4 aria-[current=page]:underline-offset-8 aria-[current=page]:decoration-[var(--rust,currentColor)]">{label}</Link>
              </li>
            ))}
            <li className="border-b border-paper/20"><Link href="/wishlist" className="display flex min-h-14 items-center text-4xl">Saved</Link></li>
            <li className="border-b border-paper/20"><Link href="/account" className="display flex min-h-14 items-center text-4xl">Account</Link></li>
          </ul>
        </nav>
      </dialog>
    </>
  );
}
