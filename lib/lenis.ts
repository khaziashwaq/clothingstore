import type Lenis from "lenis";
import { useEffect } from "react";

let instance: Lenis | null = null;
let locks = 0;

export const setLenis = (lenis: Lenis | null) => {
  instance = lenis;
};

/** Stops the page behind an open drawer from scrolling. */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const root = document.documentElement;
    // Drawers can stack, so the page only unlocks when the last one closes.
    locks += 1;
    root.style.overflow = "hidden";
    instance?.stop();
    return () => {
      locks -= 1;
      if (locks > 0) return;
      root.style.overflow = "";
      instance?.start();
    };
  }, [locked]);
}
