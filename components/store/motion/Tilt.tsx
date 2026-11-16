"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Leans its content a few degrees toward the cursor, like a card picked up off
 * a table. Mouse only; nothing happens on touch or with reduced motion.
 */
export function Tilt({ children, className, max = 5 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || !window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const move = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = node.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        node.style.transform = `perspective(900px) rotateY(${(x * max).toFixed(2)}deg) rotateX(${(-y * max).toFixed(2)}deg)`;
      });
    };
    const leave = () => { node.style.transform = ""; };
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerleave", leave);
    return () => { node.removeEventListener("pointermove", move); node.removeEventListener("pointerleave", leave); cancelAnimationFrame(frame); };
  }, [max]);
  return <div ref={ref} className={`transition-transform duration-300 ease-out will-change-transform ${className ?? ""}`}>{children}</div>;
}
