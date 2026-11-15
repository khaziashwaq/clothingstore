"use client";

import gsap from "gsap";
import { useEffect, useRef, type ReactNode } from "react";

/** Pulls its child gently toward the mouse. */
export function Magnetic({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (
      !element ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const moveX = gsap.quickTo(element, "x", { duration: 0.5, ease: "power3" });
    const moveY = gsap.quickTo(element, "y", { duration: 0.5, ease: "power3" });
    const onMove = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      moveX((event.clientX - box.left - box.width / 2) * 0.28);
      moveY((event.clientY - box.top - box.height / 2) * 0.28);
    };
    const onLeave = () => {
      moveX(0);
      moveY(0);
    };
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerleave", onLeave);
    return () => {
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}
