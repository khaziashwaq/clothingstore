"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { createElement, useEffect, useRef, type ReactNode } from "react";

type SplitRevealProps = {
  as?: "h1" | "h2" | "h3" | "p";
  id?: string;
  className?: string;
  /** Applied to each line, for effects that break across split lines such as chrome. */
  lineClassName?: string;
  children: ReactNode;
};

/** Headline lines slide up from behind a mask the first time they scroll into view. */
export function SplitReveal({ as = "h2", id, className, lineClassName, children }: SplitRevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger, SplitText);

    let split: SplitText | undefined;
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (cancelled) return;
      split = SplitText.create(element, {
        type: "lines",
        mask: "lines",
        linesClass: lineClassName,
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, {
            yPercent: 110,
            duration: 1.1,
            stagger: 0.09,
            ease: "expo.out",
            scrollTrigger: { trigger: element, start: "top 90%", once: true },
          }),
      });
    });

    return () => {
      cancelled = true;
      split?.revert();
    };
  }, [lineClassName]);

  return createElement(as, { ref, id, className }, children);
}
