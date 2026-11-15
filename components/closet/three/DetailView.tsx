"use client";

import { useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { NeutralToneMapping, type Group } from "three";
import { garmentTitle } from "@/components/closet/Garment";
import { closetImage, type Product } from "@/data/products";
import { createSpring, snapSpring, stepSpring } from "@/lib/3d/spring";
import { useScrollLock } from "@/lib/lenis";
import { formatPrice } from "@/lib/site";
import { ClosetEnvironment } from "./ClosetEnvironment";
import { GARMENT_WIDTH, GarmentShell } from "./GarmentShell";

/** Where a garment sits on screen: its centre in viewport pixels, its size, and how far it's turned. */
export type Anchor = { x: number; y: number; pxPerUnit: number; yaw: number };

const CAMERA_Z = 5;
const FOV = 30;
/** Share of the viewport height the enlarged garment fills. */
const FILL = 0.56;
/** Closing gives up waiting for the spring after this long. */
const CLOSE_TIMEOUT = 1.1;

const SERIF = 'Georgia, "Times New Roman", serif';

type DetailViewProps = {
  products: Product[];
  index: number;
  reduced: boolean;
  /** Where the garment hangs on the rail right now, or null if it can't be found. */
  anchorFor: (index: number) => Anchor | null;
  onIndex: (index: number) => void;
  /** Called as the garment starts back, so the rack can come into focus. */
  onClosing: () => void;
  /** Called once the garment is back on the rail. */
  onClosed: () => void;
  onAvailability: (product: Product) => void;
};

export function DetailView({
  products,
  index,
  reduced,
  anchorFor,
  onIndex,
  onClosing,
  onClosed,
  onAvailability,
}: DetailViewProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [closing, setClosing] = useState(false);
  // Which way the current garment came in from: 0 off the rail, ±1 from the arrows.
  const [enter, setEnter] = useState(0);
  const firstAnchor = useMemo(() => anchorFor(index), []); // eslint-disable-line react-hooks/exhaustive-deps
  useScrollLock(true);

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    closeButton.current?.focus();
  }, []);

  const product = products[index];
  const count = products.length;

  const close = () => {
    if (closing) return;
    setClosing(true);
    onClosing();
    if (reduced) onClosed();
  };

  const go = (step: number) => {
    if (closing) return;
    setEnter(step);
    onIndex((index + step + count) % count);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "ArrowLeft") go(-1);
    else if (event.key === "ArrowRight") go(1);
    else return;
    event.preventDefault();
  };

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <dialog
      ref={dialog}
      aria-label={`${garmentTitle(product)}, ${pad(index + 1)} of ${pad(count)}`}
      data-lenis-prevent
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-concrete backdrop:bg-ink/55"
      onCancel={(event) => {
        // Esc: spring the garment back to the rail rather than vanishing.
        event.preventDefault();
        close();
      }}
      onKeyDown={onKeyDown}
    >
      <div className="absolute inset-0" aria-hidden>
        <Canvas
          // A click anywhere but the garment closes the view.
          onPointerMissed={close}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true, toneMapping: NeutralToneMapping }}
          camera={{ position: [0, 0, CAMERA_Z], fov: FOV }}
        >
          <ambientLight intensity={0.35} />
          <directionalLight position={[2.2, 3.2, 3]} intensity={2.2} />
          <ClosetEnvironment />
          <Suspense fallback={null}>
            <DetailGarment
              key={product.id}
              product={product}
              start={enter === 0 ? firstAnchor : null}
              enter={enter}
              closing={closing}
              reduced={reduced}
              anchor={() => anchorFor(index)}
              onClosed={onClosed}
            />
          </Suspense>
        </Canvas>
      </div>

      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-5 pt-[calc(var(--hud-height)+1.25rem)] md:p-10 md:pt-[calc(var(--hud-height)+1.25rem)]">
        <div className="flex items-start justify-between">
          <p className="mono-label text-white" aria-hidden>
            {pad(index + 1)} / {pad(count)}
          </p>
          <button
            ref={closeButton}
            type="button"
            onClick={close}
            className="pointer-events-auto min-h-11 px-3 text-sm underline underline-offset-4 hover:text-glow"
          >
            Close
          </button>
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label="Previous piece"
            onClick={() => go(-1)}
            className="glass pointer-events-auto flex size-12 items-center justify-center rounded-full text-xl text-white hover:text-glow"
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Next piece"
            onClick={() => go(1)}
            className="glass pointer-events-auto flex size-12 items-center justify-center rounded-full text-xl text-white hover:text-glow"
          >
            →
          </button>
        </div>

        <div className="flex flex-col items-center gap-3 text-center">
          <h2 className="text-3xl text-white italic md:text-4xl" style={{ fontFamily: SERIF }}>
            {garmentTitle(product)}
          </h2>
          <p className="mono-label">{product.sold ? "Sold" : formatPrice(product.price)}</p>
          <button
            type="button"
            onClick={() => onAvailability(product)}
            className="glass mono-label pointer-events-auto flex min-h-12 items-center rounded-full px-8 font-bold text-white hover:border-glow hover:text-glow"
          >
            SEE AVAILABILITY
          </button>
        </div>
      </div>
    </dialog>
  );
}

type DetailGarmentProps = {
  product: Product;
  /** The rail position to fly from, on first open. */
  start: Anchor | null;
  enter: number;
  closing: boolean;
  reduced: boolean;
  anchor: () => Anchor | null;
  onClosed: () => void;
};

function DetailGarment({ product, start, enter, closing, reduced, anchor, onClosed }: DetailGarmentProps) {
  const group = useRef<Group>(null);
  const { size } = useThree();
  // Collar to hem at scale 1, from the photo's own shape. Cached by the shell's load.
  const image = useTexture(closetImage(product.id)).image as { width: number; height: number };
  const garmentHeight = (GARMENT_WIDTH * image.height) / image.width;
  const done = useRef(false);
  const closingFor = useRef(0);

  const view = useMemo(() => {
    const worldPerPx = (2 * CAMERA_Z * Math.tan((FOV * Math.PI) / 360)) / size.height;
    const height = size.height * worldPerPx;
    const width = size.width * worldPerPx;
    const scale = Math.min((FILL * height) / garmentHeight, (0.8 * width) / 1.15);
    // Garments are centred on their origin; sit it a touch high, leaving room for the name.
    const centre = { x: 0, y: 0.08 * height, scale, yaw: 0 };
    const toWorld = (a: Anchor) => ({
      x: (a.x - size.width / 2) * worldPerPx,
      y: -(a.y - size.height / 2) * worldPerPx,
      scale: a.pxPerUnit * worldPerPx,
      yaw: a.yaw,
    });
    return { width, centre, toWorld };
  }, [size, garmentHeight]);

  const springs = useMemo(() => {
    const from = start ? view.toWorld(start) : { ...view.centre, x: enter * view.width * 0.7, yaw: enter * 0.8 };
    return {
      x: createSpring(from.x),
      y: createSpring(from.y),
      scale: createSpring(from.scale),
      yaw: createSpring(from.yaw),
    };
    // Set once, where the garment comes from.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((state, delta) => {
    const node = group.current;
    if (!node || done.current) return;

    let target = view.centre;
    if (closing) {
      closingFor.current += delta;
      const home = anchor();
      if (home) target = view.toWorld(home);
    }
    const sway = closing || reduced ? 0 : 0.06 * Math.sin(state.clock.elapsedTime * 0.6);

    if (reduced) {
      snapSpring(springs.x, target.x);
      snapSpring(springs.y, target.y);
      snapSpring(springs.scale, target.scale);
      snapSpring(springs.yaw, target.yaw);
    } else {
      stepSpring(springs.x, target.x, delta);
      stepSpring(springs.y, target.y, delta);
      stepSpring(springs.scale, target.scale, delta);
      stepSpring(springs.yaw, target.yaw + sway, delta);
    }

    node.position.set(springs.x.x, springs.y.x, 0);
    node.scale.setScalar(springs.scale.x);
    node.rotation.y = springs.yaw.x;

    if (closing) {
      const settled =
        Math.abs(springs.x.x - target.x) + Math.abs(springs.y.x - target.y) < 0.004 * view.width &&
        Math.abs(springs.x.v) + Math.abs(springs.y.v) < 0.05;
      if (settled || closingFor.current > CLOSE_TIMEOUT) {
        done.current = true;
        onClosed();
      }
    }
  });

  return (
    <group ref={group} onClick={(event) => event.stopPropagation()}>
      <GarmentShell product={product} highlight={false} reduced={reduced} shadows={false} />
    </group>
  );
}
