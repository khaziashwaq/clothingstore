"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BagButton } from "./BagButton";
import { GridIcon, HeartIcon, HomeIcon, SearchIcon } from "./Icons";

/** Phones only: the five places people go most, within thumb reach. */
export function BottomNav({ storeId }: { storeId: string }) {
  const path = usePathname();
  const items = [["/", "Discover", HomeIcon], ["/shop", "Shop", GridIcon], ["/shop?focus=search", "Search", SearchIcon], ["/wishlist", "Saved", HeartIcon]] as const;
  return (
    <nav aria-label="Shortcuts" className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {items.map(([href, label, Icon]) => {
          const current = href === "/" ? path === "/" : path.startsWith(href.split("?")[0]) && label !== "Search";
          return (
            <li key={label}>
              <Link href={href} aria-current={current ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${current ? "font-bold" : "text-ink-soft"}`}>
                <Icon />{label}
              </Link>
            </li>
          );
        })}
        <li className="flex justify-center"><BagButton storeId={storeId} stacked /></li>
      </ul>
    </nav>
  );
}
