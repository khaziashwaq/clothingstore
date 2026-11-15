import { BufferGeometry, Float32BufferAttribute, PlaneGeometry } from "three";

/** What kind of garment hangs on the rail. Decides how thick it is and how it drapes. */
export type GarmentType = "tee" | "longsleeve" | "jersey" | "shirt" | "jacket" | "puffer" | "pants";

/** Total front-to-back depth through the body, as a share of the garment's height. */
export const DEPTH_FRACTION: Record<GarmentType, number> = {
  tee: 0.025,
  longsleeve: 0.025,
  jersey: 0.025,
  shirt: 0.03,
  jacket: 0.06,
  puffer: 0.12,
  // Folded over the hanger bar.
  pants: 0.03,
};

/** How deep the vertical drape folds run, as a share of garment width. */
const FOLD_DEPTH: Record<GarmentType, number> = {
  tee: 0.004,
  longsleeve: 0.004,
  jersey: 0.0035,
  shirt: 0.004,
  jacket: 0.003,
  puffer: 0.002,
  pants: 0.004,
};

const CATEGORY_TYPE: Record<string, GarmentType> = {
  Tees: "tee",
  Jerseys: "jersey",
  Knits: "longsleeve",
  Jackets: "jacket",
  Puffers: "puffer",
  Pants: "pants",
  Denim: "pants",
};

export const garmentTypeFor = (product: { type?: GarmentType; category: string }): GarmentType =>
  product.type ?? CATEGORY_TYPE[product.category] ?? "shirt";

export const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** Vertical gap between a puffer's stitched baffles, as a share of its height. */
const BAFFLE = 0.085;
/** How far the hem flares out past the shoulders' width. */
const HEM_FLARE = 0.015;

export type GarmentForm = {
  type: GarmentType;
  width: number;
  height: number;
  /** Total depth through the body, front to back. */
  maxDepth: number;
  /** Radius of the rolled rim that closes the front and back at the outline. */
  rimRadius: number;
  /** How far in from the outline the depth reaches full. */
  edgeWidth: number;
  /** Half the depth at a point `distance` in from the outline, at height y (0 at the top, −height at the hem). */
  halfDepthAt: (distance: number, y: number) => number;
  /** Where the garment's centre surface sits for a point (x, y) of the photo: flared x and draped z. */
  surfaceAt: (x: number, y: number) => { x: number; z: number };
};

/**
 * How a garment hangs: flat through the body with a tight rolled edge, shoulders
 * rounded over the hanger, the body straight down, and the hem flaring slightly.
 */
export function createGarmentForm({
  type,
  width,
  height,
  hangerHalf = 0.28 * width,
  seed = 0,
}: {
  type: GarmentType;
  width: number;
  height: number;
  /** Half the hanger's width, which the shoulders round over. */
  hangerHalf?: number;
  /** Shifts the drape folds so no two garments match. */
  seed?: number;
}): GarmentForm {
  const maxDepth = DEPTH_FRACTION[type] * height;
  const half = maxDepth / 2;
  const edgeWidth = 0.04 * width;
  // Roughly a half-round edge: the faces roll in by about half the edge width to meet
  // the rim. On thick garments a small rim would sit recessed, like a channel.
  const rimRadius = Math.max(0.35 * half, half - 0.5 * edgeWidth);
  const fold = FOLD_DEPTH[type] * width;
  const wavelength = 0.17 * width;
  const shoulderLift = 0.03 * width;

  const halfDepthAt = (distance: number, y: number) => {
    const down = Math.min(1, Math.max(0, -y / height));
    const hem = 1 + 0.25 * smoothstep(0.85, 1, down);
    // Puffers swell gently between stitched baffles; a deeper ridge reads as corrugated.
    const ridge = type === "puffer" ? 0.88 + 0.12 * Math.sin((Math.PI * down) / BAFFLE) ** 2 : 1;
    return rimRadius + (half * hem * ridge - rimRadius) * smoothstep(0, edgeWidth, distance);
  };

  const surfaceAt = (x: number, y: number) => {
    const down = Math.min(1, Math.max(0, -y / height));
    // Shoulders round forward over the hanger's arms, most at the hook.
    const across = Math.max(0, 1 - (x / hangerHalf) ** 2);
    const shoulders = shoulderLift * across * (1 - smoothstep(0, 0.2, down));
    // Low, vertical folds that deepen toward the hem as the fabric hangs.
    const folds =
      fold * Math.sin((2 * Math.PI * x) / wavelength + seed) * smoothstep(0.1, 0.7, down) +
      0.5 * fold * Math.sin((2 * Math.PI * x) / (0.53 * wavelength) + 1.7 * seed) * smoothstep(0.3, 1, down);
    return { x: x * (1 + HEM_FLARE * down * down), z: shoulders + folds };
  };

  return { type, width, height, maxDepth, rimRadius, edgeWidth, halfDepthAt, surfaceAt };
}

/**
 * Chamfer distance (in pixels) from every opaque pixel to the nearest transparent
 * one. Pixels past the image border count as transparent.
 */
export function distanceField(alpha: ArrayLike<number>, width: number, height: number, threshold = 128): Float32Array {
  const far = width + height;
  const field = new Float32Array(width * height);
  for (let i = 0; i < field.length; i++) field[i] = alpha[i] >= threshold ? far : 0;

  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : field[y * width + x]);
  const D = Math.SQRT2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (!field[i]) continue;
      field[i] = Math.min(field[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + D, at(x + 1, y - 1) + D);
    }
  }
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const i = y * width + x;
      if (!field[i]) continue;
      field[i] = Math.min(field[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + D, at(x - 1, y + 1) + D);
    }
  }
  return field;
}

/**
 * One face of a garment: the photo sheet, hung from its top centre (the hanger's
 * attach point) down −Y, shaped by `form`. Front faces +Z, back faces −Z.
 */
export function createFabricGeometry({
  form,
  side,
  segments = 48,
  segmentsY = segments,
  distanceAt = () => Infinity,
}: {
  form: GarmentForm;
  side: "front" | "back";
  segments?: number;
  segmentsY?: number;
  /** World-unit distance from (u, v) on the photo to its outline. */
  distanceAt?: (u: number, v: number) => number;
}): PlaneGeometry {
  const geometry = new PlaneGeometry(form.width, form.height, segments, segmentsY);
  geometry.translate(0, -form.height / 2, 0);

  const pos = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  const sign = side === "front" ? 1 : -1;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const surface = form.surfaceAt(x, y);
    const depth = form.halfDepthAt(distanceAt(uv.getX(i), uv.getY(i)), y);
    pos.setXYZ(i, surface.x, y, surface.z + sign * depth);
  }
  pos.needsUpdate = true;

  if (side === "back") {
    // Reverse the winding so the back sheet's faces point away from the camera.
    const index = geometry.getIndex();
    if (index) {
      for (let i = 0; i < index.count; i += 3) {
        const a = index.getX(i + 1);
        index.setX(i + 1, index.getX(i + 2));
        index.setX(i + 2, a);
      }
      index.needsUpdate = true;
    }
  }

  geometry.computeVertexNormals();
  return geometry;
}

/**
 * The rolled edge that closes a garment's front and back: a half-round tube along
 * each outline loop. Loops are in garment space (y up), turned so the outside is
 * on the right of travel. U runs along the edge, V around the roll.
 */
export function createRimGeometry(form: GarmentForm, loops: [number, number][][], around = 8): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const r = form.rimRadius;

  for (const loop of loops) {
    const n = loop.length;
    if (n < 3) continue;
    const base = positions.length / 3;
    let travelled = 0;
    for (let i = 0; i <= n; i++) {
      const [x, y] = loop[i % n];
      const [px, py] = loop[(i - 1 + n) % n];
      const [nx2, ny2] = loop[(i + 1) % n];
      if (i > 0) travelled += Math.hypot(x - px, y - py);
      // Outward: the right of travel, averaged over the two neighbouring segments.
      let ox = ny2 - py;
      let oy = -(nx2 - px);
      const len = Math.hypot(ox, oy) || 1;
      ox /= len;
      oy /= len;
      const surface = form.surfaceAt(x, y);
      for (let j = 0; j <= around; j++) {
        const theta = -Math.PI / 2 + (Math.PI * j) / around;
        const out = r * Math.cos(theta);
        positions.push(surface.x + ox * out, y + oy * out, surface.z + r * Math.sin(theta));
        // World units both ways, so the weave matches the front and back.
        uvs.push(travelled, (j / around) * Math.PI * r);
      }
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < around; j++) {
        const a = base + i * (around + 1) + j;
        const b = a + around + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
