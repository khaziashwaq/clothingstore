"use client";

import { useInView } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";
import { ArrowButton } from "@/components/ui/ArrowButton";
import type { Product } from "@/data/products";
import { preferredScrollBehavior } from "@/lib/useReducedMotionSafe";
import { ACTIVE_REACH, Garment, HIT_RADIUS, NEIGHBOUR_PUSH } from "./Garment";

const DESKTOP = "(hover: hover) and (pointer: fine) and (min-width: 768px)";
/** Share of the rail's length that page scroll moves it through. */
const DRIFT = 0.8;
const DRAG_THRESHOLD = 5;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type RailProps = {
  products: Product[];
  onOpen: (product: Product) => void;
};

export function Rail({ products, onOpen }: RailProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const pointerType = useRef("mouse");
  const dragging = useRef(false);
  const reveal = useRef<((index: number) => void) | null>(null);
  const railCenter = useRef<(() => number) | null>(null);

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [tabIndex, setTabIndex] = useState(0);
  const entered = useInView(viewportRef, { once: true, amount: 0.25 });

  // Desktop only: page scroll and drag both feed one eased scroll position.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const media = gsap.matchMedia();

    media.add(DESKTOP, () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const measure = () => viewport.scrollWidth - viewport.clientWidth;
      // Cached so the per-frame tick never forces a layout read.
      let maxScroll = measure();
      const resize = new ResizeObserver(() => {
        maxScroll = measure();
      });
      resize.observe(viewport);
      if (listRef.current) resize.observe(listRef.current);
      let progress = 0;
      let userOffset = 0;
      let current = viewport.scrollLeft;

      const drift = () => progress * maxScroll * DRIFT;
      const railTarget = () => clamp(drift() + userOffset, 0, maxScroll);
      const setOffset = (value: number) => {
        userOffset = clamp(value, -drift(), maxScroll - drift());
      };

      const trigger = reduced
        ? null
        : ScrollTrigger.create({
            trigger: viewport,
            start: "top bottom",
            end: "bottom top",
            onUpdate: (self) => {
              progress = self.progress;
            },
          });

      const tick = () => {
        const target = railTarget();
        if (target === current) return;
        current += (target - current) * (reduced ? 1 : 0.12);
        if (Math.abs(target - current) < 0.5) current = target;
        viewport.scrollLeft = current;
      };
      gsap.ticker.add(tick);

      railCenter.current = () => railTarget() + viewport.clientWidth / 2;
      reveal.current = (index) => {
        const item = listRef.current?.children[index] as HTMLElement | undefined;
        if (!item) return;
        const center = item.offsetLeft + item.offsetWidth / 2 - viewport.clientWidth / 2;
        setOffset(center - drift());
      };

      let startX = 0;
      let startOffset = 0;
      let pressed = false;

      const onDown = (event: PointerEvent) => {
        pressed = true;
        startX = event.clientX;
        startOffset = userOffset;
      };
      const onMove = (event: PointerEvent) => {
        if (!pressed) return;
        const moved = startX - event.clientX;
        if (!dragging.current && Math.abs(moved) < DRAG_THRESHOLD) return;
        dragging.current = true;
        document.documentElement.dataset.railDragging = "true";
        setOffset(startOffset + moved);
      };
      const onUp = () => {
        pressed = false;
        delete document.documentElement.dataset.railDragging;
        // The click event fires after pointerup, so keep the flag until then.
        setTimeout(() => {
          dragging.current = false;
        }, 0);
      };
      const onWheel = (event: WheelEvent) => {
        if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
        event.preventDefault();
        setOffset(userOffset + event.deltaX);
      };

      viewport.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
      viewport.addEventListener("wheel", onWheel, { passive: false });

      return () => {
        trigger?.kill();
        resize.disconnect();
        gsap.ticker.remove(tick);
        reveal.current = null;
        railCenter.current = null;
        viewport.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        viewport.removeEventListener("wheel", onWheel);
      };
    });

    return () => media.revert();
  }, []);

  // A tap outside the rail drops whichever garment was lifted.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!listRef.current?.contains(event.target as Node)) setActiveIndex(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  // A turned garment is far wider than its slot, so hits are worked out from where
  // each garment is actually drawn rather than from the slot under the pointer.
  const resolveIndex = (clientX: number) => {
    const items = Array.from(listRef.current?.children ?? []) as HTMLElement[];
    const width = items[0]?.querySelector<HTMLElement>("[data-garment-body]")?.offsetWidth;
    if (!width) return null;
    const centers = items.map((item) => {
      const box = item.getBoundingClientRect();
      return box.left + box.width / 2;
    });
    if (activeIndex !== null && Math.abs(clientX - centers[activeIndex]) <= width * ACTIVE_REACH) {
      return activeIndex;
    }
    let nearest: number | null = null;
    let best = width * HIT_RADIUS;
    centers.forEach((center, index) => {
      const shift = activeIndex === null ? 0 : Math.sign(index - activeIndex) * NEIGHBOUR_PUSH * width;
      const distance = Math.abs(clientX - (center + shift));
      if (distance < best) {
        best = distance;
        nearest = index;
      }
    });
    return nearest;
  };

  const moveFocus = (index: number) => {
    const next = (index + products.length) % products.length;
    const button = buttons.current[next];
    if (!button) return;
    setTabIndex(next);
    button.focus({ preventScroll: Boolean(reveal.current) });
    if (reveal.current) reveal.current(next);
    else
      button.parentElement?.scrollIntoView({
        inline: "center",
        block: "nearest",
        behavior: preferredScrollBehavior(),
      });
  };

  // Button alternative to dragging and swiping.
  const step = (direction: 1 | -1) => {
    const viewport = viewportRef.current;
    const items = Array.from(listRef.current?.children ?? []) as HTMLElement[];
    if (!viewport || items.length === 0) return;
    const center = railCenter.current?.() ?? viewport.scrollLeft + viewport.clientWidth / 2;
    const distanceFrom = (item: HTMLElement) =>
      Math.abs(item.offsetLeft + item.offsetWidth / 2 - center);
    const nearest = items.reduce(
      (best, item, index) => (distanceFrom(item) < distanceFrom(items[best]) ? index : best),
      0,
    );
    const target = clamp(nearest + direction, 0, items.length - 1);
    if (reveal.current) reveal.current(target);
    else
      items[target].scrollIntoView({
        inline: "center",
        block: "nearest",
        behavior: preferredScrollBehavior(),
      });
  };

  return (
    <div className="relative">
      <svg width="0" height="0" className="absolute" aria-hidden>
        <defs>
          <linearGradient id="closet-wood" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#4d3626" />
            <stop offset="0.5" stopColor="#6b4c34" />
            <stop offset="1" stopColor="#4a3424" />
          </linearGradient>
        </defs>
      </svg>

      <div aria-hidden className="closet-wall absolute inset-x-0 top-0 bottom-[4.75rem]" />

      <div
        aria-hidden
        className="absolute inset-x-0 top-14 h-1.5"
        style={{ background: "var(--chrome-rail)" }}
      />

      <div
        ref={viewportRef}
        data-cursor="drag"
        className="closet-viewport relative pt-[3.6rem] pb-24"
      >
        <ul
          ref={listRef}
          aria-label="Garments on the rail. Use the arrow keys to move between them."
          onPointerMove={(event) => {
            if (event.pointerType !== "mouse") return;
            const moved = event.movementX !== 0 || event.movementY !== 0;
            if (moved) pointerType.current = "mouse";
            // During arrow-key use the rail can slide under a resting mouse.
            if (dragging.current || pointerType.current === "keyboard") return;
            setActiveIndex(resolveIndex(event.clientX));
          }}
          onPointerLeave={() => {
            if (pointerType.current === "mouse") setActiveIndex(null);
          }}
          className="closet-list mx-auto flex w-max"
        >
          {products.map((product, index) => (
            <Garment
              key={product.id}
              product={product}
              index={index}
              activeIndex={activeIndex}
              entered={entered}
              tabbable={tabIndex === index}
              buttonRef={(node) => {
                buttons.current[index] = node;
              }}
              onPointerDown={(event) => {
                pointerType.current = event.pointerType;
              }}
              onFocus={(event) => {
                setTabIndex(index);
                if (event.target.matches(":focus-visible")) {
                  setActiveIndex(index);
                  reveal.current?.(index);
                }
              }}
              onBlur={() => {
                if (pointerType.current !== "touch") setActiveIndex(null);
              }}
              onKeyDown={(event) => {
                pointerType.current = "keyboard";
                const moves: Record<string, number> = {
                  ArrowRight: index + 1,
                  ArrowLeft: index - 1,
                  Home: 0,
                  End: products.length - 1,
                };
                const target = moves[event.key];
                if (target === undefined) return;
                event.preventDefault();
                moveFocus(target);
              }}
              onClick={(event) => {
                if (dragging.current) return;
                // A keyboard press has detail 0 and no pointer position to resolve.
                const target = event.detail === 0 ? index : (resolveIndex(event.clientX) ?? index);
                if (pointerType.current === "touch" && activeIndex !== target) {
                  setActiveIndex(target);
                  return;
                }
                onOpen(products[target]);
              }}
            />
          ))}
        </ul>
      </div>

      <div className="mono-label relative mb-8 flex items-center justify-center gap-4">
        <ArrowButton direction="previous" label="Previous garments" onClick={() => step(-1)} />
        <p>
          <span className="md:hidden">Swipe to browse</span>
          <span className="max-md:hidden">Drag to browse</span>
        </p>
        <ArrowButton direction="next" label="Next garments" onClick={() => step(1)} />
      </div>
    </div>
  );
}
