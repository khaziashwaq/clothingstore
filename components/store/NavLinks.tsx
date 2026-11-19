"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavLink = readonly [href: string, label: string];

export const DEFAULT_LINKS: readonly NavLink[] = [["/", "Discover"], ["/shop", "Shop"], ["/categories", "Categories"], ["/about", "About"]];
/** Underground Archive: the archive itself is a place to go. */
export const ARCHIVE_LINKS: readonly NavLink[] = [["/shop", "Shop"], ["/new", "New in"], ["/categories", "Collections"], ["/archive", "Archive"], ["/about", "About"]];

export const isCurrent = (href: string, path: string) => (href === "/" ? path === "/" : path.startsWith(href));

export function NavLinks({ links = DEFAULT_LINKS }: { links?: readonly NavLink[] }) {
  const path = usePathname();
  return (
    <ul className="flex items-center gap-6">
      {links.map(([href, label]) => (
        <li key={href}>
          <Link href={href} aria-current={isCurrent(href, path) ? "page" : undefined} className="nav-link inline-flex min-h-11 items-center">{label}</Link>
        </li>
      ))}
    </ul>
  );
}
