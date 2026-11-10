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
    return <p className="text-lg text-white">The drop is live.</p>;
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
        <div key={label} className="glass flex min-w-16 flex-col items-center px-2 py-3 md:min-w-20">
          <span className="text-2xl font-bold text-white tabular-nums md:text-3xl">
            {remaining === null ? "--" : pad(value)}
          </span>
          <span className="text-xs">{label}</span>
        </div>
      ))}
    </div>
  );
}
