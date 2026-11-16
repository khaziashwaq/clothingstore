"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatPaise } from "@/lib/money";
import { imageUrl } from "@/lib/storefront/catalog-shared";
import type { ArchivePiece, Rail } from "./ArchiveScene";

const ArchiveScene = dynamic(() => import("./ArchiveScene"), { ssr: false });

export type ArchiveItem = { id: string; slug: string; title: string; brand: string | null; price: number; image: string | null };

/**
 * The Archive: every available piece standing in a circle you can turn.
 * Drag, use the arrows, or let it drift; the piece at the front is named
 * below and opens on click. Without WebGL the same pieces show as a strip.
 */
export function Archive({ items }: { items: ArchiveItem[] }) {
  const router = useRouter();
  const pieces = items.filter((i) => i.image);
  const count = pieces.length;
  const wrapper = useRef<HTMLDivElement>(null);
  const rail = useRef<Rail>({ angle: 0, target: 0, dragged: false, pointer: { x: 0, y: 0 }, hovered: null });
  const [mode, setMode] = useState<"pending" | "3d" | "flat">("pending");
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [still, setStill] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const [front, setFront] = useState(0);

  useEffect(() => {
    let ok = false;
    try { ok = Boolean(document.createElement("canvas").getContext("webgl2")); } catch { ok = false; }
    setMode(ok ? "3d" : "flat");
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  // Load three.js only as the section approaches, and stop drawing when it leaves the screen.
  useEffect(() => {
    const node = wrapper.current;
    if (!node) return;
    const loader = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); loader.disconnect(); } }, { rootMargin: "600px" });
    const visible = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    loader.observe(node);
    visible.observe(node);
    return () => { loader.disconnect(); visible.disconnect(); };
  }, []);

  // Dragging turns the rail. Vertical swipes still scroll the page on touch screens.
  useEffect(() => {
    const node = wrapper.current;
    if (!node || mode !== "3d") return;
    let down = false;
    let startX = 0;
    let startTarget = 0;
    const onDown = (e: PointerEvent) => { down = true; startX = e.clientX; startTarget = rail.current.target; rail.current.dragged = false; };
    const onMove = (e: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      rail.current.pointer = { x: ((e.clientX - rect.left) / rect.width) * 2 - 1, y: ((e.clientY - rect.top) / rect.height) * 2 - 1 };
      if (!down) return;
      const moved = e.clientX - startX;
      if (Math.abs(moved) > 6) rail.current.dragged = true;
      if (rail.current.dragged) rail.current.target = startTarget - (moved / rect.width) * Math.PI * 1.2;
    };
    const onUp = () => { down = false; setTimeout(() => { rail.current.dragged = false; }, 0); };
    node.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      node.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [mode]);

  // Name whichever piece is at the front.
  useEffect(() => {
    if (mode !== "3d" || !count) return;
    const timer = window.setInterval(() => {
      const step = (Math.PI * 2) / count;
      const index = ((Math.round(rail.current.angle / step) % count) + count) % count;
      setFront((current) => (current === index ? current : index));
    }, 200);
    return () => window.clearInterval(timer);
  }, [mode, count]);

  if (count < 4) return null;
  const step = (Math.PI * 2) / count;
  const turn = (by: number) => { rail.current.target = Math.round(rail.current.target / step) * step + by * step; };
  const shown = pieces[hovered ?? front];
  const scenePieces: ArchivePiece[] = pieces.map((p) => ({ id: p.id, slug: p.slug, title: p.title, image: imageUrl(p.image!) }));

  return (
    <section aria-labelledby="archive-heading" className="mt-28 bg-ink py-16 text-paper md:py-20">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-end justify-between gap-4 px-4 md:px-8">
        <h2 id="archive-heading" className="display text-[clamp(2.8rem,7vw,7rem)] leading-[0.85] uppercase">The archive</h2>
        <p className="label max-w-xs text-paper/70">{count} pieces, photographed as found. {mode === "3d" ? "Drag to turn the rail, or use the arrows." : "Scroll sideways to browse."}</p>
      </div>

      <div ref={wrapper} className="relative mt-6">
        {mode === "3d" ? (
          <>
            <div data-cursor={hovered !== null ? "View" : "Drag"} className={`h-[min(62svh,560px)] w-full touch-pan-y select-none ${hovered !== null ? "cursor-pointer" : "cursor-grab"}`}>
              {near && (
                <ArchiveScene
                  pieces={scenePieces}
                  rail={rail}
                  active={onScreen}
                  still={still}
                  onHover={(i) => { rail.current.hovered = i; setHovered(i); }}
                  onPick={(i) => router.push(`/products/${pieces[i].slug}`)}
                  onLost={() => setMode("flat")}
                />
              )}
            </div>
            <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 md:px-8">
              <button type="button" onClick={() => turn(-1)} aria-label="Turn to the previous piece" className="min-h-12 min-w-12 cursor-pointer border border-paper/40 px-4 hover:bg-paper hover:text-ink">←</button>
              <p aria-live="polite" className="flex min-h-12 flex-col items-center justify-center text-center">
                <Link href={`/products/${shown.slug}`} className="display nav-link text-2xl md:text-3xl">{shown.title}</Link>
                <span className="label text-paper/70">{shown.brand ? `${shown.brand}, ` : ""}{formatPaise(shown.price)}</span>
              </p>
              <button type="button" onClick={() => turn(1)} aria-label="Turn to the next piece" className="min-h-12 min-w-12 cursor-pointer border border-paper/40 px-4 hover:bg-paper hover:text-ink">→</button>
            </div>
            {/* Every piece as an ordinary link, for keyboards and screen readers. */}
            <ul className="sr-only">
              {pieces.map((p) => <li key={p.id}><Link href={`/products/${p.slug}`}>{p.title}, {formatPaise(p.price)}</Link></li>)}
            </ul>
          </>
        ) : (
          <ul tabIndex={0} aria-label="The archive, scroll sideways" className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 md:px-8">
            {pieces.map((p) => (
              <li key={p.id} className="relative w-[58vw] shrink-0 snap-start sm:w-64">
                <div className="relative aspect-[4/5] overflow-hidden"><Image src={imageUrl(p.image!)} alt="" fill sizes="256px" className="object-cover" /></div>
                <Link href={`/products/${p.slug}`} className="mt-2 block after:absolute after:inset-0">{p.title}</Link>
                <span className="label text-paper/70">{formatPaise(p.price)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
