"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useBag } from "@/components/providers/BagProvider";
import { drop } from "@/data/drop";

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export function HudBar({ logo }: { logo: ReactNode }) {
  const { items, open } = useBag();
  const [time, setTime] = useState("--:--:--");

  useEffect(() => {
    const update = () => setTime(timeFormat.format(new Date()));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="glass hud fixed inset-x-0 top-0 z-40 flex h-(--hud-height) items-center justify-between gap-3 border-x-0 border-t-0 px-2 mono-label md:px-4">
      <div className="flex items-center gap-2">
        <Link href="/" aria-label="SSNCEE home" className="flex size-11 items-center justify-center">
          {logo}
        </Link>
        <p className="tabular-nums">
          <time>{time}</time> IST
        </p>
      </div>

      <p className="hidden items-center gap-2 text-white md:flex">
        <span className="size-1.5 rounded-full bg-glow" aria-hidden />
        {drop.label} — LIVE
      </p>

      <nav aria-label="Main" className="flex items-center gap-2">
        <p className="hidden pr-3 lg:block">Shipping worldwide from India</p>
        <Link href="/#shop" className="flex min-h-11 min-w-11 items-center justify-center px-1 hover:text-glow">
          Shop
        </Link>
        <button
          type="button"
          onClick={open}
          className="flex min-h-11 min-w-11 items-center justify-center px-1 uppercase tabular-nums hover:text-glow"
        >
          Bag ({items.length})
        </button>
      </nav>
    </header>
  );
}
