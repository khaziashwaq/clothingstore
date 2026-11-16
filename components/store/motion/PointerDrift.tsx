"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Shifts its content a little as the cursor moves across the window, giving layered photos depth. Mouse only. */
export function PointerDrift({ children, depth = 14, className }: { children: ReactNode; depth?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || !window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const move = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const x = (event.clientX / window.innerWidth - 0.5) * depth;
        const y = (event.clientY / window.innerHeight - 0.5) * depth;
        node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(frame); };
  }, [depth]);
  return <div ref={ref} className={`transition-transform duration-500 ease-out will-change-transform ${className ?? ""}`}>{children}</div>;
}
