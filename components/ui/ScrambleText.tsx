"use client";

import { useEffect, useRef } from "react";
import { onReady } from "@/lib/ready";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ/*#0123456789";
const DURATION = 1100;

/** Real text is in the server HTML. The scramble only plays over it after load. */
export function ScrambleText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let start = 0;
    const step = (now: number) => {
      const revealed = Math.floor(((now - start) / DURATION) * text.length);
      node.textContent = [...text]
        .map((char, index) =>
          index < revealed || char === " "
            ? char
            : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        )
        .join("");
      if (revealed < text.length) frame = requestAnimationFrame(step);
      else node.textContent = text;
    };
    const stopWaiting = onReady(() => {
      start = performance.now();
      frame = requestAnimationFrame(step);
    });

    return () => {
      stopWaiting();
      cancelAnimationFrame(frame);
      node.textContent = text;
    };
  }, [text]);

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden>
        {text}
      </span>
    </span>
  );
}
