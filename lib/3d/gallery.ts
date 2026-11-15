/** Layout for the floating gallery: garments hang in the air at staggered heights and depths. */

/** Distance between garments along the row. */
export const GALLERY_SPACING = 0.95;
/** How far the facing garment's neighbours drift aside to make room. */
export const GALLERY_PUSH = 0.3;
/** Base turn away from the viewer: a three-quarter view, so prints show as they drift. */
const BASE_YAW = 0.95;

/** Depths cycle so that no two neighbours sit at the same distance. */
const DEPTHS = [0, -0.4, -0.15, -0.55, -0.25];

export type Slot = {
  x: number;
  /** Resting height offset; the facing garment comes back to 0. */
  y: number;
  /** Resting depth; nearer the viewer is greater. */
  z: number;
  /** Offsets this garment's bob and drift from its neighbours'. */
  phase: number;
  /** This garment's own resting turn. */
  yaw: number;
};

export const galleryLayout = (count: number, spacing = GALLERY_SPACING): Slot[] =>
  Array.from({ length: count }, (_, i) => ({
    x: (i - (count - 1) / 2) * spacing,
    y: 0.2 * Math.sin(i * 2.4 + 0.5),
    z: DEPTHS[i % DEPTHS.length],
    phase: i * 1.37,
    yaw: BASE_YAW + 0.12 * Math.sin(i * 2.1),
  }));

/** A slow, endless turn back and forth around the garment's resting angle. */
export const restYaw = (slot: Slot, time: number): number => slot.yaw + 0.25 * Math.sin(time * 0.15 + slot.phase);

/** A gentle float up and down. */
export const bob = (slot: Slot, time: number): number => 0.035 * Math.sin(time * 0.6 + slot.phase);
