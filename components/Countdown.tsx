"use client";

import { useEffect, useState } from "react";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const pad = (value: number) => String(value).padStart(2, "0");

export function Countdown({ target }: { target: string }) {
  // Null until mounted, so server and client HTML match.
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const end = new Date(target).getTime();
    let timer: ReturnType<typeof setInterval>;
    const update = () => {
      const left = Math.max(0, end - Date.now());
      setRemaining(left);
      if (left === 0) clearInterval(timer);
    };
    timer = setInterval(update, SECOND);
    update();
    return () => clearInterval(timer);
  }, [target]);

  if (remaining === 0) {
    return <p className="font-title text-3xl text-white">The drop is live.</p>;
  }

  const left = remaining ?? 0;
  const units = [
    { label: "Days", value: Math.floor(left / DAY) },
    { label: "Hours", value: Math.floor((left % DAY) / HOUR) },
    { label: "Min", value: Math.floor((left % HOUR) / MINUTE) },
    { label: "Sec", value: Math.floor((left % MINUTE) / SECOND) },
  ];

  return (
    <div role="timer" aria-label="Time until the next drop" className="grid grid-cols-4 gap-2">
      {units.map(({ label, value }) => (
        <div key={label} className="flex min-w-[4.5rem] flex-col items-center border border-white/20 bg-ink/30 px-2 py-4 md:min-w-28 md:py-6">
          <span className="font-mono text-3xl font-bold text-white tabular-nums md:text-5xl">
            {remaining === null ? "--" : pad(value)}
          </span>
          <span className="mono-label mt-1 text-white">{label}</span>
        </div>
      ))}
    </div>
  );
}
