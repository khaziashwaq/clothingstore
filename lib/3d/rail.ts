/** Pure layout and pose maths for the 3D closet rail. No three.js or DOM here. */

/**
 * How far a resting garment is turned away from the camera (72°): mostly side-on,
 * but with a sliver of the print showing, so the thin side reads as fabric.
 */
export const SIDE_ANGLE = (72 * Math.PI) / 180;
/** The debug side view (press D): exactly side-on, to check every garment's thickness. */
export const DEBUG_SIDE_ANGLE = Math.PI / 2;
/** Distance between hooks on the rod, in world units. */
export const GARMENT_SPACING = 0.55;
export const ACTIVE_SCALE = 1.15;
/** Extra turn that the facing garment's direct neighbours swing away by. */
export const NEIGHBOUR_SWING = 0.08;
/** How far the facing garment comes off the rod toward the camera. */
export const ACTIVE_FORWARD = 0.5;
/** Air between packed garments on the rail, in world units. */
export const SLIDE_GAP = 0.03;
/** How far the facing garment's direct neighbours slide away to make room. */
export const SLIDE_PUSH = 0.55;
/**
 * How quickly the slide falls off with distance. Kept slow enough that a garment
 * never closes on its nearer neighbour by more than SLIDE_GAP, so none collide.
 */
const SLIDE_FALLOFF = 18;
/** Share of the rail's length that page scroll moves it through. */
export const SCROLL_DRIFT = 0.8;

export type HangerKind = "shoulder" | "hood" | "clip";

export const hangerKind = (product: { category: string; hooded?: boolean }): HangerKind => {
  if (product.category === "Denim" || product.category === "Pants") return "clip";
  return product.hooded ? "hood" : "shoulder";
};

export const railPositions = (count: number, spacing = GARMENT_SPACING): number[] =>
  Array.from({ length: count }, (_, index) => (index - (count - 1) / 2) * spacing);

/** Rail length a garment takes up hanging side-on: its turned width plus its depth. */
export const railExtent = (depth: number, width = 1): number => width * Math.abs(Math.cos(SIDE_ANGLE)) + depth;

/** Packs garments of the given extents along the rail, a fixed gap apart, centred on 0. */
export const packedPositions = (extents: number[], gap = SLIDE_GAP): number[] => {
  const xs: number[] = [];
  let cursor = 0;
  extents.forEach((extent, index) => {
    if (index > 0) cursor += extents[index - 1] / 2 + gap + extent / 2;
    xs.push(cursor);
  });
  const middle = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : 0;
  return xs.map((x) => x - middle);
};

/** How far a garment slides along the rail to make room for the one facing the viewer. */
export const slideOffset = (index: number, activeIndex: number | null, push = SLIDE_PUSH): number => {
  if (activeIndex === null || index === activeIndex) return 0;
  const distance = Math.abs(index - activeIndex);
  return Math.sign(index - activeIndex) * push * Math.exp(-(distance - 1) / SLIDE_FALLOFF);
};

/** A small, stable roll per garment so the rail doesn't look cloned. */
export const restTilt = (index: number): number => Math.sin(index * 12.9898 + 1.7) * 0.03;

export type Pose = { yaw: number; roll: number; x: number; z: number; scale: number };

export const targetPose = (index: number, activeIndex: number | null, baseX: number): Pose => {
  if (activeIndex === index) return { yaw: 0, roll: 0, x: baseX, z: ACTIVE_FORWARD, scale: ACTIVE_SCALE };
  const delta = activeIndex === null ? 0 : index - activeIndex;
  const swing = Math.abs(delta) === 1 ? Math.sign(delta) * NEIGHBOUR_SWING : 0;
  return { yaw: SIDE_ANGLE + swing, roll: restTilt(index), x: baseX + slideOffset(index, activeIndex), z: 0, scale: 1 };
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** How far the rail has slid along, from page scroll plus the visitor's own drag. */
export const railOffset = ({
  progress,
  user,
  max,
  reduced,
}: {
  progress: number;
  user: number;
  max: number;
  reduced: boolean;
}): number => clamp((reduced ? 0 : progress * max * SCROLL_DRIFT) + user, 0, max);
