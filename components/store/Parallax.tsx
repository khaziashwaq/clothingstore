"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Drifts its content slightly against the scroll. Off when reduced motion is preferred. */
export function Parallax({ children, strength = 0.08, className, axis = "y" }: { children: ReactNode; strength?: number; className?: string; axis?: "x" | "y" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = node.getBoundingClientRect();
      const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * -strength;
      node.style.transform = axis === "y" ? `translate3d(0, ${offset.toFixed(1)}px, 0)` : `translate3d(${offset.toFixed(1)}px, 0, 0)`;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(frame); };
  }, [strength, axis]);
  return <div ref={ref} className={`will-change-transform ${className ?? ""}`}>{children}</div>;
}
