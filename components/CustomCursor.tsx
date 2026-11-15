"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";

/** A ring that follows the mouse and shows the label from the nearest data-cursor attribute. */
export function CustomCursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = ref.current;
    if (!cursor || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduced ? 0.01 : 0.22;
    const moveX = gsap.quickTo(cursor, "x", { duration, ease: "power3" });
    const moveY = gsap.quickTo(cursor, "y", { duration, ease: "power3" });

    const label = cursor.querySelector<HTMLElement>(".cursor__label");
    const showLabel = (text: string | undefined) => {
      cursor.dataset.view = String(Boolean(text));
      if (text && label) label.textContent = text.toUpperCase();
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      root.classList.add("has-cursor");
      cursor.style.opacity = "1";
      moveX(event.clientX);
      moveY(event.clientY);
      if (root.dataset.railDragging) showLabel("drag");
    };
    const onOver = (event: PointerEvent) => {
      const target = event.target as Element | null;
      showLabel(target?.closest?.<HTMLElement>("[data-cursor]")?.dataset.cursor);
    };
    const onLeave = () => {
      cursor.style.opacity = "0";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    root.addEventListener("pointerleave", onLeave);

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      root.removeEventListener("pointerleave", onLeave);
      root.classList.remove("has-cursor");
    };
  }, []);

  return (
    <div ref={ref} className="cursor" aria-hidden>
      <div className="cursor__ring" />
      <span className="cursor__label">VIEW</span>
    </div>
  );
}
