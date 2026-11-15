"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";

/** Outlined wordmark that fills with chrome as the page reaches the bottom. */
export function FooterWordmark() {
  const root = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const tween = gsap.fromTo(
      fill.current,
      { clipPath: "inset(0 100% 0 0)" },
      {
        clipPath: "inset(0 0% 0 0)",
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top bottom", end: "max", scrub: 0.6 },
      },
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return (
    <div ref={root} aria-hidden className="relative -mx-5 mt-14 select-none md:-mx-10">
      <p className="hero-word text-transparent [-webkit-text-stroke:1px_var(--color-concrete-dim)]">
        SSNCEE
      </p>
      <span
        ref={fill}
        className="hero-word chrome-text absolute inset-0 block"
        style={{ clipPath: "inset(0 100% 0 0)" }}
      >
        SSNCEE
      </span>
    </div>
  );
}
