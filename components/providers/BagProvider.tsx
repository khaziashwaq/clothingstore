"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { BagDrawer } from "@/components/BagDrawer";
import { getProduct, type Product } from "@/data/products";

const STORAGE_KEY = "ssncee-bag";

type Bag = {
  items: Product[];
  has: (id: string) => boolean;
  add: (id: string) => void;
  remove: (id: string) => void;
  isOpen: boolean;
  open: () => void;
  close: () => void;
};

const BagContext = createContext<Bag | null>(null);

export function useBag() {
  const bag = useContext(BagContext);
  if (!bag) throw new Error("useBag must be used inside BagProvider");
  return bag;
}

export function BagProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) setIds(saved.filter((id) => getProduct(id)?.sold === false));
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  }, [ids, loaded]);

  const has = useCallback((id: string) => ids.includes(id), [ids]);
  // Every piece is one of one, so a product can only be in the bag once.
  const add = useCallback(
    (id: string) => setIds((current) => (current.includes(id) ? current : [...current, id])),
    [],
  );
  const remove = useCallback(
    (id: string) => setIds((current) => current.filter((item) => item !== id)),
    [],
  );
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  const value = useMemo<Bag>(
    () => ({
      items: ids.flatMap((id) => getProduct(id) ?? []),
      has,
      add,
      remove,
      isOpen,
      open,
      close,
    }),
    [ids, has, add, remove, isOpen, open, close],
  );

  return (
    <BagContext.Provider value={value}>
      {children}
      <BagDrawer />
    </BagContext.Provider>
  );
}
