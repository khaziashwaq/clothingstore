"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import type { KeyboardEvent, MouseEvent, PointerEvent, Ref } from "react";
import { closetImage, type Product } from "@/data/products";
import { formatPrice } from "@/lib/site";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";

const SPRING = { type: "spring", stiffness: 260, damping: 24 } as const;
const NO_MOTION = { duration: 0 } as const;

type GarmentProps = {
  product: Product;
  index: number;
  activeIndex: number | null;
  entered: boolean;
  tabbable: boolean;
  buttonRef: Ref<HTMLButtonElement>;
  onPointerEnter: (event: PointerEvent<HTMLButtonElement>) => void;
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
  const distance = activeIndex === null ? 0 : index - activeIndex;
  const push =
    distance === 0 ? 0 : Math.sign(distance) * Math.max(0, 76 - (Math.abs(distance) - 1) * 30);
  const dimmed = activeIndex !== null && !isActive;
  const startAngle = (index % 2 === 0 ? 1 : -1) * (6 + (index % 3) * 2);
  const title = garmentTitle(product);
  const price = formatPrice(product.price);

  return (
    <li className={`closet-item relative shrink-0 snap-center ${isActive ? "z-20" : "z-0"}`}>
      <button
        ref={buttonRef}
        type="button"
        tabIndex={tabbable ? 0 : -1}
        data-cursor="view"
        aria-label={`${title}, ${price}. Open details`}
        className="relative block w-full pb-[20%] md:pb-[28%]"
        {...handlers}
      >
        <motion.div
          animate={{ x: reduced ? 0 : push, opacity: dimmed ? 0.35 : 1 }}
          transition={reduced ? NO_MOTION : SPRING}
          className="md:-ml-[20%] md:w-[140%]"
        >
          <motion.div
            initial={{ rotate: startAngle }}
            animate={{ rotate: entered || reduced ? 0 : startAngle }}
            transition={
              reduced
                ? NO_MOTION
                : { type: "spring", stiffness: 36, damping: 3.2, delay: index * 0.07 }
            }
            style={{ transformOrigin: "50% 0%" }}
          >
            <motion.div
              animate={{
                scale: isActive ? 1.15 : 1,
                y: isActive ? -14 : 0,
                rotateX: isActive && !reduced ? -7 : 0,
              }}
              transition={reduced ? NO_MOTION : SPRING}
              style={{ transformOrigin: "50% 0%", transformPerspective: 900 }}
              className="garment-outline will-change-transform"
            >
              <Hanger />
              <div className="relative -mt-[13%] aspect-[600/760]">
                <Image
                  src={closetImage(product.id)}
                  alt=""
                  fill
                  draggable={false}
                  sizes="(min-width: 768px) 24vw, 66vw"
                  className="object-contain"
                />
              </div>
            </motion.div>
          </motion.div>
        </motion.div>

        <span
          className={`absolute top-full left-1/2 w-80 max-w-[80vw] -translate-x-1/2 text-center text-xs text-white transition-opacity duration-200 ${
            isActive ? "opacity-100" : "opacity-0"
          }`}
        >
          {title} — {price}
        </span>
      </button>
    </li>
  );
}

function Hanger() {
  return (
    <svg
      viewBox="0 0 200 92"
      aria-hidden
      className="relative mx-auto block w-[56%] overflow-visible"
      fill="none"
      stroke="url(#closet-chrome)"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M100 50V30c0-6 15-7 15-18 0-14-30-14-30-1" />
      <path d="M100 50 12 86h176Z" />
    </svg>
  );
}
