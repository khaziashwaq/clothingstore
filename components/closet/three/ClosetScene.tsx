"use client";

import { Sparkles } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { damp } from "maath/easing";
import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { CanvasTexture, NeutralToneMapping, RepeatWrapping, SRGBColorSpace, Vector3, type Camera, type Group } from "three";
import { garmentTitle } from "@/components/closet/Garment";
import type { Product } from "@/data/products";
import { galleryLayout } from "@/lib/3d/gallery";
import { railOffset } from "@/lib/3d/rail";
import { formatPrice } from "@/lib/site";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { ClosetEnvironment } from "./ClosetEnvironment";
import { DetailView, type Anchor } from "./DetailView";
import { Garment3D } from "./Garment3D";

gsap.registerPlugin(ScrollTrigger);

const DRAG_THRESHOLD = 5;
/** The glow behind the gallery, far back in the void. */
const BACKDROP_Z = -4;
// A long lens from further back, so garments along the rail share one angle.
const CAMERA = { x: 0, y: 0.05, z: 6 } as const;
const LOOK_Y = 0;
const FOV = 22;
/** The rack's look while a garment is open in the detail view. */
const DETAIL_FILTER = "blur(10px) brightness(0.45)";
const PARALLAX = 0.15;
/** How much of the view's half-width is kept clear past the first and last garment. */
const EDGE_PAD = 0.45;


type ClosetSceneProps = {
  products: Product[];
  onOpen: (product: Product) => void;
  onContextLost: () => void;
};

/** Everything the canvas reads every frame without causing React renders. */
type Motion = {
  progress: number;
  /** The visitor's own drag, in world units, on top of the scroll drift. */
  user: number;
  pointer: { x: number; y: number };
  /** World units per CSS pixel, kept fresh by the rig. */
  worldPerPx: number;
  /** Offset range that keeps the rail filling the view. */
  range: { min: number; max: number };
  focus: number | null;
};

class GarmentBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function ClosetScene({ products, onOpen, onContextLost }: ClosetSceneProps) {
  const reduced = useReducedMotionSafe();
  const wrapper = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const dragging = useRef(false);
  const leaveTimer = useRef<number | null>(null);
  const motion = useRef<Motion>({
    progress: 0,
    user: 0,
    pointer: { x: 0, y: 0 },
    worldPerPx: 0.005,
    range: { min: 0, max: 0 },
    focus: null,
  });

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState(0);
  const [keyboard, setKeyboard] = useState(false);
  const [touch, setTouch] = useState(false);
  // The garment off the rail in the detail view, and whether it's flying back.
  const [detail, setDetail] = useState<number | null>(null);
  const [detailClosing, setDetailClosing] = useState(false);
  const [inView, setInView] = useState(true);
  // Debug: press D to turn every garment exactly side-on and check its thickness.
  const [sideView, setSideView] = useState(false);
  const garments = useRef<(Group | null)[]>([]);
  const view = useRef<{ camera: Camera; canvas: HTMLCanvasElement } | null>(null);
  const caption = useRef<HTMLDivElement>(null);
  // Keyboard users get their focus back on the rail when the detail view closes.
  const openedByKeyboard = useRef(false);
  const returnFocus = useRef<number | null>(null);

  const register = useCallback((index: number, group: Group | null) => {
    garments.current[index] = group;
  }, []);

  // Rendering stops while the rack is off screen, and while it sits blurred behind the detail view.
  useEffect(() => {
    const node = wrapper.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (detail === null || detailClosing) {
      setPaused(false);
      return;
    }
    // Let the neighbours finish sliding apart first.
    const timer = window.setTimeout(() => setPaused(true), 900);
    return () => window.clearTimeout(timer);
  }, [detail, detailClosing]);

  useEffect(() => {
    setTouch(window.matchMedia("(hover: none)").matches);
  }, []);

  // Packed tight: each garment takes its own width on the rail, thicker ones more.
  // Floating at staggered heights and depths, browsed left to right.
  const slots = useMemo(() => galleryLayout(products.length), [products.length]);
  const xs = useMemo(() => slots.map((slot) => slot.x), [slots]);
  const length = xs.length ? xs[xs.length - 1] - xs[0] : 0;

  // The custom cursor reads its label on pointerover, so nudge it after a change.
  const setCursor = useCallback((label: "view" | "drag") => {
    const node = wrapper.current;
    if (!node || node.dataset.cursor === label) return;
    node.dataset.cursor = label;
    node.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
  }, []);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "d" && event.key !== "D") return;
      if (event.metaKey || event.ctrlKey || event.altKey || detail !== null) return;
      const target = event.target;
      if (target instanceof Element && target.closest("input, textarea, select, [contenteditable]")) return;
      setSideView((on) => !on);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [detail]);

  // Page scroll drifts the rail, as the 2D rail does.
  useEffect(() => {
    const node = wrapper.current;
    if (!node || reduced) return;
    const trigger = ScrollTrigger.create({
      trigger: node,
      start: "top bottom",
      end: "bottom top",
      onUpdate: (self) => {
        motion.current.progress = self.progress;
      },
    });
    return () => trigger.kill();
  }, [reduced]);

  // Drag and swipe move the rail; a sideways wheel does too.
  useEffect(() => {
    const node = wrapper.current;
    if (!node) return;
    let pressed = false;
    let startX = 0;
    let startUser = 0;
    const span = () => motion.current.range.max - motion.current.range.min;

    const onDown = (event: PointerEvent) => {
      pressed = true;
      startX = event.clientX;
      startUser = motion.current.user;
    };
    const onMove = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      motion.current.pointer = {
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
      };
      if (!pressed) return;
      const moved = startX - event.clientX;
      if (!dragging.current && Math.abs(moved) < DRAG_THRESHOLD) return;
      dragging.current = true;
      motion.current.focus = null;
      document.documentElement.dataset.railDragging = "true";
      motion.current.user = Math.max(-span(), Math.min(span(), startUser + moved * motion.current.worldPerPx));
    };
    const onUp = () => {
      pressed = false;
      delete document.documentElement.dataset.railDragging;
      // The click fires after pointerup, so keep the flag until then.
      setTimeout(() => {
        dragging.current = false;
      }, 0);
    };
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      motion.current.focus = null;
      motion.current.user = Math.max(
        -span(),
        Math.min(span(), motion.current.user + event.deltaX * motion.current.worldPerPx),
      );
    };

    node.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      node.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      node.removeEventListener("wheel", onWheel);
      delete document.documentElement.dataset.railDragging;
    };
  }, []);

  useEffect(
    () => () => {
      if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
    },
    [],
  );

  const onHover = useCallback(
    (index: number) => {
      if (touch) return;
      if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
      setActiveIndex(index);
      setCursor("view");
    },
    [touch, setCursor],
  );

  const onLeave = useCallback(
    (index: number) => {
      if (touch) return;
      // A short grace period stops flicker as neighbours swing out from under the pointer.
      if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
      leaveTimer.current = window.setTimeout(() => {
        setActiveIndex((current) => (current === index ? null : current));
        setCursor("drag");
      }, 90);
    },
    [touch, setCursor],
  );

  const openDetail = useCallback((index: number) => {
    setActiveIndex(index);
    motion.current.focus = index;
    setDetailClosing(false);
    setDetail(index);
  }, []);

  const onSelect = useCallback(
    (index: number) => {
      if (dragging.current) return;
      openedByKeyboard.current = false;
      openDetail(index);
    },
    [openDetail],
  );

  /** Where a garment's centre is on screen, how big it is there, and how far it's turned from the camera. */
  const anchorFor = useCallback((index: number): Anchor | null => {
    const group = garments.current[index];
    const current = view.current;
    if (!group || !current) return null;
    group.updateWorldMatrix(true, false);
    const rect = current.canvas.getBoundingClientRect();
    const toScreen = (point: Vector3) => {
      point.project(current.camera);
      return { x: rect.left + ((point.x + 1) / 2) * rect.width, y: rect.top + ((1 - point.y) / 2) * rect.height };
    };
    const centre = new Vector3().setFromMatrixPosition(group.matrixWorld);
    const scale = new Vector3().setFromMatrixScale(group.matrixWorld).y;
    const top = toScreen(centre.clone());
    const below = toScreen(centre.clone().add(new Vector3(0, -scale, 0)));
    const camera = current.camera.position;
    return {
      x: top.x,
      y: top.y,
      pxPerUnit: Math.abs(below.y - top.y),
      yaw: group.rotation.y - Math.atan2(camera.x - centre.x, camera.z - centre.z),
    };
  }, []);

  const closeDetail = useCallback(() => {
    const index = detail;
    setDetail(null);
    setDetailClosing(false);
    setActiveIndex(null);
    motion.current.focus = null;
    if (index !== null && openedByKeyboard.current) returnFocus.current = index;
  }, [detail]);

  const focusGarment = (index: number) => {
    setFocusIndex(index);
    setActiveIndex(index);
    motion.current.focus = index;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(products.length - 1, index + step));
    buttons.current[next]?.focus();
  };

  // Only once the dialog has gone; while it's open the rest of the page is inert.
  useEffect(() => {
    if (detail !== null || returnFocus.current === null) return;
    buttons.current[returnFocus.current]?.focus({ preventScroll: true });
    returnFocus.current = null;
  }, [detail]);

  const active = activeIndex === null || detail !== null ? null : products[activeIndex];
  const blurred = detail !== null && !detailClosing;

  return (
    <div className="relative">
      <div
        ref={wrapper}
        data-cursor="drag"
        className="relative h-[min(78svh,760px)] w-full touch-pan-y select-none"
        style={{
          filter: blurred ? DETAIL_FILTER : "none",
          transition: reduced ? "none" : "filter 0.5s var(--ease-expo)",
        }}
      >
        <Canvas
          frameloop={inView && !paused ? "always" : "never"}
          dpr={[1, touch ? 1.5 : 2]}
          gl={{ antialias: true, toneMapping: NeutralToneMapping }}
          camera={{ position: [CAMERA.x, CAMERA.y, CAMERA.z], fov: FOV, near: 0.1, far: 30 }}
          onCreated={({ gl, camera }) => {
            view.current = { camera, canvas: gl.domElement };
            gl.domElement.addEventListener("webglcontextlost", onContextLost, { once: true });
          }}
          onPointerMissed={() => {
            if (touch) setActiveIndex(null);
          }}
        >
          <color attach="background" args={["#0a0a0b"]} />
          <fog attach="fog" args={["#0a0a0b", 4.5, 9]} />

          <Lights />

          <CaptionTracker garments={garments} index={active ? activeIndex : null} caption={caption} />

          <Rig motion={motion} xs={xs} length={length} reduced={reduced}>
            {products.map((product, index) => (
              <GarmentBoundary key={product.id}>
                <Suspense fallback={null}>
                  <Garment3D
                    product={product}
                    index={index}
                    slot={slots[index]}
                    activeIndex={sideView ? null : activeIndex}
                    reduced={reduced}
                    hidden={detail === index}
                    sideView={sideView}
                    register={register}
                    onHover={onHover}
                    onLeave={onLeave}
                    onSelect={onSelect}
                  />
                </Suspense>
              </GarmentBoundary>
            ))}
          </Rig>

          <Void reduced={reduced} />
        </Canvas>
      </div>

      {/* Keyboard and screen-reader access: one button per garment. */}
      <ul
        className="sr-only"
        aria-label="Garments on the rail. Use the arrow keys to move between them."
        onFocus={() => setKeyboard(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setKeyboard(false);
            setActiveIndex(null);
            motion.current.focus = null;
          }
        }}
      >
        {products.map((product, index) => (
          <li key={product.id}>
            <button
              ref={(node) => {
                buttons.current[index] = node;
              }}
              type="button"
              tabIndex={index === focusIndex ? 0 : -1}
              aria-label={`${garmentTitle(product)}, ${product.sold ? "Sold" : formatPrice(product.price)}. Open details`}
              onFocus={() => focusGarment(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
              onClick={() => {
                openedByKeyboard.current = true;
                openDetail(index);
              }}
            />
          </li>
        ))}
      </ul>

      {sideView && (
        <p className="mono-label pointer-events-none absolute top-4 right-5 rounded-full bg-ink/70 px-4 py-2 text-white md:right-10">
          Side view · 90° · press D to exit
        </p>
      )}

      {/* The hovered garment's name follows it along the rail. */}
      <div className="relative -mt-4 mb-8 min-h-11">
        <div
          ref={caption}
          aria-hidden
          className={`mono-label absolute top-0 flex min-h-11 w-max -translate-x-1/2 items-center gap-3 rounded-full px-5 transition-[opacity,box-shadow] duration-300 ${
            keyboard ? "ring-2 ring-glow" : ""
          } ${active ? "opacity-100" : "opacity-0"}`}
          style={{ left: "50%" }}
        >
          {active && (
            <>
              <span className="text-white">{garmentTitle(active)}</span>
              <span>{active.sold ? "Sold" : formatPrice(active.price)}</span>
            </>
          )}
        </div>
        <p
          aria-hidden
          className={`mono-label absolute inset-x-0 top-0 flex min-h-11 items-center justify-center transition-opacity duration-300 ${
            active || detail !== null ? "opacity-0" : "opacity-70"
          }`}
        >
          {touch ? "Swipe to browse · tap to open" : "Drag to browse · hover to turn"}
        </p>
      </div>

      {detail !== null && (
        <DetailView
          products={products}
          index={detail}
          reduced={reduced}
          anchorFor={anchorFor}
          onIndex={(next) => {
            setActiveIndex(next);
            motion.current.focus = next;
            setFocusIndex(next);
            setDetail(next);
          }}
          onClosing={() => setDetailClosing(true)}
          onClosed={closeDetail}
          onAvailability={onOpen}
        />
      )}
    </div>
  );
}

/** Slides the rail with scroll and drag, and gives the camera a little parallax. */
function Rig({
  motion,
  xs,
  length,
  reduced,
  children,
}: {
  motion: MutableRefObject<Motion>;
  xs: number[];
  length: number;
  reduced: boolean;
  children: ReactNode;
}) {
  const group = useRef<Group>(null);
  const { camera, viewport, size } = useThree();

  useFrame((_, delta) => {
    const m = motion.current;
    const view = viewport.getCurrentViewport(camera, [0, LOOK_Y, 0]);
    m.worldPerPx = view.width / size.width;

    // Offsets are measured from the first garment.
    const half = view.width / 2;
    const min = Math.min(length / 2, half - EDGE_PAD);
    const max = Math.max(length / 2, length - half + EDGE_PAD);
    m.range = { min, max };

    let offset: number;
    if (m.focus !== null && xs[m.focus] !== undefined) {
      offset = Math.max(min, Math.min(max, xs[m.focus] - (xs[0] ?? 0)));
    } else {
      offset = min + railOffset({ progress: m.progress, user: m.user, max: max - min, reduced });
    }
    const targetX = -((xs[0] ?? 0) + offset);

    const node = group.current;
    if (node) {
      if (reduced) node.position.x = targetX;
      else damp(node.position, "x", targetX, 0.35, delta);
    }

    const camX = CAMERA.x + (reduced ? 0 : m.pointer.x * PARALLAX);
    const camY = CAMERA.y + (reduced ? 0 : -m.pointer.y * PARALLAX * 0.5);
    if (reduced) camera.position.set(camX, camY, CAMERA.z);
    else {
      damp(camera.position, "x", camX, 0.6, delta);
      damp(camera.position, "y", camY, 0.6, delta);
    }
    camera.lookAt(0, LOOK_Y, 0);
  });

  return <group ref={group}>{children}</group>;
}

/** Studio light on the garments, with a cool volt-blue rim from behind; no shadows in the void. */
function Lights() {
  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[2.2, 3.2, 3]} intensity={2.4} />
      <directionalLight position={[-2, 1, -3]} intensity={1.2} color="#3ba0ff" />
      <ClosetEnvironment />
    </>
  );
}

/** Keeps the hovered garment's name under it as the rail moves. */
function CaptionTracker({
  garments,
  index,
  caption,
}: {
  garments: MutableRefObject<(Group | null)[]>;
  index: number | null;
  caption: MutableRefObject<HTMLDivElement | null>;
}) {
  const { camera, size } = useThree();
  const point = useMemo(() => new Vector3(), []);
  useFrame(() => {
    const group = index === null ? null : garments.current[index];
    const node = caption.current;
    if (!group || !node) return;
    point.setFromMatrixPosition(group.matrixWorld).project(camera);
    const x = ((point.x + 1) / 2) * size.width;
    // Kept clear of the edges so the label never runs off screen.
    node.style.left = `${Math.min(size.width - 140, Math.max(140, x))}px`;
  });
  return null;
}

/** The void the garments float in: a faint volt-blue glow far behind, and drifting motes of light. */
function Void({ reduced }: { reduced: boolean }) {
  const glow = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const context = canvas.getContext("2d");
    if (context) {
      const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
      gradient.addColorStop(0, "rgba(20, 120, 212, 0.32)");
      gradient.addColorStop(0.4, "rgba(20, 120, 212, 0.08)");
      gradient.addColorStop(1, "rgba(20, 120, 212, 0)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 256, 256);
    }
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return map;
  }, []);
  useEffect(() => () => glow.dispose(), [glow]);

  const speed = reduced ? 0 : 1;
  return (
    <>
      {/* Kept well inside the frame, so the canvas edges stay page-black and blend in. */}
      <mesh position={[0, 0.1, BACKDROP_Z]} scale={[11, 4.2, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={glow} transparent depthWrite={false} fog={false} toneMapped={false} />
      </mesh>
      {/* Two layers: fine white dust throughout, and fewer, larger blue motes behind. */}
      <Sparkles count={140} scale={[14, 4, 5]} position={[0, 0, -1]} size={1.6} speed={0.25 * speed} opacity={0.55} color="#dfe8ff" noise={0.6} />
      <Sparkles count={50} scale={[14, 4, 3]} position={[0, 0, -2.5]} size={3.5} speed={0.15 * speed} opacity={0.6} color="#3ba0ff" noise={0.4} />
    </>
  );
}
