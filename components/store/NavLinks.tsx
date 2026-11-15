"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [["/", "Discover"], ["/shop", "Shop"], ["/categories", "Categories"], ["/about", "About"]] as const;

export function NavLinks() {
  const path = usePathname();
  return (
    <ul className="flex items-center gap-6">
      {LINKS.map(([href, label]) => {
        const current = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <li key={href}>
            <Link href={href} aria-current={current ? "page" : undefined} className="nav-link inline-flex min-h-11 items-center">{label}</Link>
          </li>
        );
      })}
    </ul>
  );
}
