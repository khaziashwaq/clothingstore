import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

export const preferredScrollBehavior = (): ScrollBehavior =>
  window.matchMedia(QUERY).matches ? "auto" : "smooth";

/** Reads the motion preference after hydration, so server and client HTML match. */
export const useReducedMotionSafe = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
