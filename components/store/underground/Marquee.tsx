"use client";

import { useState } from "react";

/**
 * The store's real announcements running across the top, separated by a rust
 * mark. Two copies slide by so the loop is seamless; the second is hidden from
 * screen readers. A pause control stops it (and it stops on hover and focus);
 * with reduced motion it simply sits still.
 */
export function Marquee({ items }: { items: string[] }) {
  const [paused, setPaused] = useState(false);
  if (!items.length) return null;
  if (items.length === 1) {
    return <p className="announce ua-mono px-4 py-2 text-center">{items[0]}</p>;
  }
  const list = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((item, i) => (
        <li key={i} className="flex items-center gap-6 pr-6 whitespace-nowrap">
          <span>{item}</span>
          <span aria-hidden>✕</span>
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label="Announcements" className="announce ua-marquee ua-mono relative flex items-center overflow-hidden py-2" data-paused={paused}
      style={{ ["--marquee-duration" as string]: `${Math.max(24, items.join("").length * 0.45)}s` }}>
      {/* The visible <ul> is the list; this wrapper only moves it, so it carries no role
          (a role="list" around <ul> elements is invalid ARIA). */}
      <div className="ua-marquee-track">
        {list(false)}
        {list(true)}
      </div>
      <button type="button" onClick={() => setPaused((p) => !p)} aria-pressed={paused}
        className="absolute right-0 inset-y-0 z-10 flex min-w-11 cursor-pointer items-center justify-center bg-[var(--rust)] px-3 motion-reduce:hidden">
        <span className="sr-only">{paused ? "Play announcements" : "Pause announcements"}</span>
        <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
          {paused ? <path d="M4 2.5v11l9-5.5z" /> : <path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" />}
        </svg>
      </button>
    </section>
  );
}
