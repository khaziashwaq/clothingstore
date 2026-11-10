"use client";

import { useState } from "react";

const ITEMS = [
  "NEW DROPS DAILY",
  "ARCHIVE / VINTAGE / REWORKED",
  "SHIPPING WORLDWIDE",
  "DM TO COP",
];

function Run({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className="flex shrink-0" aria-hidden={hidden || undefined}>
      {[0, 1, 2].map((copy) => (
        <p key={copy} className="flex shrink-0" aria-hidden={copy > 0 || undefined}>
          {ITEMS.map((item) => (
            <span key={item} className="whitespace-nowrap pr-8">
              {item} <span className="pl-8">•</span>
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}

export function Marquee() {
  const [paused, setPaused] = useState(false);

  return (
    <div
      data-paused={paused}
      className="marquee relative overflow-hidden border-y border-white/10 py-4 font-display text-xl font-bold text-volt md:text-2xl"
    >
      <div className="animate-marquee flex w-max">
        <Run />
        <Run hidden />
      </div>
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? "Play the ticker" : "Pause the ticker"}
        className="marquee__toggle absolute inset-y-0 right-0 flex w-12 items-center justify-center bg-ink text-concrete hover:text-glow"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
          {paused ? <path d="M3 1.500v11l9-5.500z" /> : <path d="M3 1h3v12H3zM8 1h3v12H8z" />}
        </svg>
      </button>
    </div>
  );
}
