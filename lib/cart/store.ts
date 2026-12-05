"use client";

import { useSyncExternalStore } from "react";
import { addLine, parseCart, setQuantity, type CartLine } from "./lines";

/**
 * The bag, saved in localStorage per store and shared by every component on the
 * page (and other tabs). It holds only variant ids and quantities; prices and
 * availability always come from the server.
 */
const key = (storeId: string) => `cart:${storeId}`;
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; lines: CartLine[] }>();
const EMPTY: CartLine[] = [];

function read(storeId: string): CartLine[] {
  const raw = localStorage.getItem(key(storeId));
  const hit = cache.get(storeId);
  if (hit && hit.raw === raw) return hit.lines;
  let lines: CartLine[] = [];
  try {
    lines = parseCart(raw ? JSON.parse(raw) : []);
  } catch {
    localStorage.removeItem(key(storeId));
  }
  cache.set(storeId, { raw, lines });
  return lines;
}

function write(storeId: string, lines: CartLine[]) {
  localStorage.setItem(key(storeId), JSON.stringify(lines));
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

/**
 * `ready` is false on the server and during hydration, when localStorage can't be
 * read yet. Until then `lines` is empty but the bag isn't known to be empty, so
 * pages show a loading state rather than "Your bag is empty".
 */
export function useCart(storeId: string) {
  const snapshot = useSyncExternalStore(subscribe, () => read(storeId), () => null);
  const lines = snapshot ?? EMPTY;
  return {
    ready: snapshot !== null,
    lines,
    add: (variantId: string, quantity = 1) => write(storeId, addLine(read(storeId), variantId, quantity)),
    update: (variantId: string, quantity: number) => write(storeId, setQuantity(read(storeId), variantId, quantity)),
    clear: () => write(storeId, []),
  };
}
