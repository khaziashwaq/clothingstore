"use client";

import { useEffect, useRef } from "react";

/**
 * A small ring that follows the mouse and opens into a label over anything
 * marked data-cursor="View" (or any word). The real cursor stays visible, so
 * nothing about pointing or clicking changes. Mouse only.
 */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || !window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const label = node.firstElementChild as HTMLElement;
    let frame = 0;
    const move = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        node.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
        node.style.opacity = "1";
      });
    };
    const over = (event: PointerEvent) => {
      const text = (event.target as Element | null)?.closest?.<HTMLElement>("[data-cursor]")?.dataset.cursor ?? "";
      label.textContent = text;
      node.dataset.active = String(Boolean(text));
    };
    const leave = () => { node.style.opacity = "0"; };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerover", over, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", over);
      document.documentElement.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div ref={ref} aria-hidden className="site-cursor pointer-events-none fixed top-0 left-0 z-[60] opacity-0">
      <span className="label" />
    </div>
  );
}
