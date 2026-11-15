"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import type { KeyboardEvent, MouseEvent, PointerEvent, Ref } from "react";
import { closetImage, type Product } from "@/data/products";
import { hangerKind, type HangerKind } from "@/lib/3d/rail";
import { formatPrice } from "@/lib/site";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";

const EASE = { duration: 0.6, ease: [0.22, 1, 0.36, 1] } as const;
const NO_MOTION = { duration: 0 } as const;

/** Clothes hang at a slight angle along the rail and turn square-on when chosen. */
const SIDEWAYS_ANGLE = 26;
const ACTIVE_SCALE = 1.04;

/** Share of a garment's width that its neighbours slide away by. */
export const NEIGHBOUR_PUSH = 0.3;
/** Share of a garment's width, either side of its centre, that stays "on" it. */
export const ACTIVE_REACH = (ACTIVE_SCALE / 2) * 1.02;
/** How close, as a share of width, the pointer must be to pick up a garment. */
export const HIT_RADIUS = 0.62;

/** All hanger drawings are on a 240-unit-wide canvas. */
const HANGER_CANVAS = 240;

const HANGERS: Record<HangerKind, { width: number; height: number; garmentTop: number }> = {
  shoulder: { width: 0.56, height: 112, garmentTop: 58 },
  // The hood rises in front of the hook, so the arms drop to shoulder level.
  hood: { width: 0.46, height: 257, garmentTop: 58 },
  clip: { width: 0.42, height: 84, garmentTop: 66 },
};

type GarmentProps = {
  product: Product;
  index: number;
  activeIndex: number | null;
  entered: boolean;
  tabbable: boolean;
  buttonRef: Ref<HTMLButtonElement>;
  onPointerDown: (event: PointerEvent<HTMLButtonElement>) => void;
  onFocus: (event: React.FocusEvent<HTMLButtonElement>) => void;
  onBlur: () => void;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
};

export const garmentTitle = (product: Product) =>
  `${product.brand} ${product.shortName ?? product.name}`;

export function Garment({
  product,
  index,
  activeIndex,
  entered,
  tabbable,
  buttonRef,
  ...handlers
}: GarmentProps) {
  const reduced = useReducedMotionSafe();
  const isActive = activeIndex === index;
  const side = activeIndex === null ? 0 : Math.sign(index - activeIndex);
  const startAngle = index % 2 === 0 ? 1.6 : -1.6;
  const title = garmentTitle(product);
  const price = product.sold ? "Sold" : formatPrice(product.price);

  const kind = hangerKind(product);
  const hanger = HANGERS[kind];
  // Tucks the garment up over the hanger. Percentages resolve against its width.
  const overlap = ((hanger.height - hanger.garmentTop) * hanger.width) / HANGER_CANVAS;

  return (
    <li className={`closet-item relative shrink-0 snap-center ${isActive ? "z-20" : "z-0"}`}>
      <button
        ref={buttonRef}
        type="button"
        tabIndex={tabbable ? 0 : -1}
        data-cursor="view"
        aria-label={`${title}, ${price}. Open details`}
        className="relative block w-full pb-[14%]"
        {...handlers}
      >
        <motion.div
          data-garment-body
          initial={false}
          animate={{ x: `${side * NEIGHBOUR_PUSH * 100}%` }}
          transition={reduced ? NO_MOTION : EASE}
          className="garment-body"
        >
          <motion.div
            initial={{ rotate: startAngle, opacity: 0 }}
            animate={
              entered || reduced ? { rotate: 0, opacity: 1 } : { rotate: startAngle, opacity: 0 }
            }
            transition={
              reduced
                ? NO_MOTION
                : {
                    rotate: { type: "spring", stiffness: 26, damping: 5, delay: index * 0.05 },
                    opacity: { duration: 0.7, delay: index * 0.05 },
                  }
            }
            style={{ transformOrigin: "50% 0%" }}
          >
            <motion.div
              initial={false}
              animate={{
                rotateY: isActive ? 0 : SIDEWAYS_ANGLE,
                scale: isActive ? ACTIVE_SCALE : 1,
              }}
              transition={reduced ? NO_MOTION : EASE}
              style={{ transformOrigin: "50% 0%", transformPerspective: 1800 }}
              className="garment-outline will-change-transform"
            >
              {/* The shadow sits on a layer that doesn't turn, so it's only painted once. */}
              <div className="garment-shadow relative">
                <Hanger kind={kind} />
                <div className="relative aspect-[4/5]" style={{ marginTop: `${-overlap * 100}%` }}>
                  <Image
                    src={closetImage(product.id)}
                    alt=""
                    fill
                    draggable={false}
                    sizes="(min-width: 768px) 28vw, 74vw"
                    className={`object-contain object-top transition-[filter] duration-500 ${
                      isActive ? "" : "brightness-[0.9]"
                    }`}
                  />
                </div>
                {kind === "clip" && <Clips />}
              </div>
            </motion.div>
          </motion.div>
        </motion.div>

        <span
          className={`mono-label absolute top-full left-1/2 w-80 max-w-[80vw] -translate-x-1/2 text-center text-white transition-opacity duration-300 ${
            isActive ? "opacity-100" : "opacity-0"
          }`}
        >
          {title} — {price}
        </span>
      </button>
    </li>
  );
}

const STEEL = "#8c8c89";

function Hanger({ kind }: { kind: HangerKind }) {
  const { width, height } = HANGERS[kind];
  const drop = kind === "hood" ? 145 : 0;

  return (
    <svg
      viewBox={`0 0 ${HANGER_CANVAS} ${height}`}
      aria-hidden
      className="relative mx-auto block overflow-visible"
      style={{ width: `${width * 100}%` }}
      fill="none"
    >
      <path
        d={`M120 ${kind === "clip" ? 50 : 54 + drop}V24c0-6 12-7 12-16 0-11-23-11-23-1`}
        stroke={STEEL}
        strokeWidth="3"
        strokeLinecap="round"
      />
      {kind === "clip" ? (
        <path d="M26 48h188a5 5 0 0 1 0 10H26a5 5 0 0 1 0-10Z" fill="url(#closet-wood)" />
      ) : (
        <path
          transform={`translate(0 ${drop})`}
          d="M14 102c38-18 78-38 98-47q8-3 16 0c20 9 60 29 98 47 4 3 2 7-3 6-39-14-73-30-103-34-30 4-64 20-103 34-5 1-7-3-3-6Z"
          fill="url(#closet-wood)"
        />
      )}
    </svg>
  );
}

/** Two small clips bite over the waistband, so they sit in front of the garment. */
function Clips() {
  const { width, height } = HANGERS.clip;

  return (
    <svg
      viewBox={`0 0 ${HANGER_CANVAS} ${height}`}
      aria-hidden
      className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 overflow-visible"
      style={{ width: `${width * 100}%`, height: "auto" }}
    >
      {[58, 182].map((x) => (
        <rect key={x} x={x - 6} y="54" width="12" height="26" rx="1.5" fill="#2c2c2b" />
      ))}
    </svg>
  );
}
