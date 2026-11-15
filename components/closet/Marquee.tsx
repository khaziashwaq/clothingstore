"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";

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

/** Runs faster as the page scrolls, and flips direction when scrolling up. */
export function Marquee() {
  const track = useRef<HTMLDivElement>(null);
  const tween = useRef<gsap.core.Tween | null>(null);
  const hovering = useRef(false);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);

  const sync = () => tween.current?.paused(pausedRef.current || hovering.current);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const loop = gsap.to(track.current, { xPercent: -50, duration: 42, ease: "none", repeat: -1 });
    // Start far into the repeats so reversing never reaches the beginning.
    loop.totalTime(loop.duration() * 1000);
    tween.current = loop;

    let speed: gsap.core.Timeline | undefined;
    const trigger = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 350, 6);
        speed?.kill();
        speed = gsap
          .timeline()
          .to(loop, { timeScale: self.direction * boost, duration: 0.2 })
          .to(loop, { timeScale: self.direction, duration: 0.9, ease: "power2.out" });
      },
    });

    return () => {
      speed?.kill();
      trigger.kill();
      loop.kill();
      tween.current = null;
    };
  }, []);

  return (
    <div
      className="relative overflow-hidden bg-brand py-5 font-display text-lg font-extrabold text-white md:text-2xl"
      onPointerEnter={() => {
        hovering.current = true;
        sync();
      }}
      onPointerLeave={() => {
        hovering.current = false;
        sync();
      }}
    >
      <div ref={track} className="flex w-max will-change-transform">
        <Run />
        <Run hidden />
      </div>
      <button
        type="button"
        onClick={() => {
          pausedRef.current = !pausedRef.current;
          setPaused(pausedRef.current);
          sync();
        }}
        aria-label={paused ? "Play the ticker" : "Pause the ticker"}
        className="marquee__toggle absolute inset-y-0 right-0 flex w-12 items-center justify-center bg-brand text-white hover:bg-ink"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
          {paused ? <path d="M3 1.500v11l9-5.500z" /> : <path d="M3 1h3v12H3zM8 1h3v12H8z" />}
        </svg>
      </button>
    </div>
  );
}
