/** Outline tracing for garment cut-outs. Coordinates are in pixels, y down. */

export type Point = [number, number];

/** Edges of a marching-squares cell that the outline crosses, by corner case (tl 8, tr 4, br 2, bl 1). */
type Edge = "top" | "right" | "bottom" | "left";
const CASES: Record<number, [Edge, Edge][]> = {
  1: [["left", "bottom"]],
  2: [["bottom", "right"]],
  3: [["left", "right"]],
  4: [["top", "right"]],
  5: [["top", "right"], ["left", "bottom"]],
  6: [["top", "bottom"]],
  7: [["top", "left"]],
  8: [["top", "left"]],
  9: [["top", "bottom"]],
  10: [["top", "left"], ["bottom", "right"]],
  11: [["top", "right"]],
  12: [["left", "right"]],
  13: [["bottom", "right"]],
  14: [["left", "bottom"]],
};

/**
 * Closed outlines where `alpha` crosses `threshold`, by marching squares over pixel
 * centres. Pixels past the image border count as outside, so every outline closes.
 */
export function traceContours(alpha: ArrayLike<number>, width: number, height: number, threshold = 128): Point[][] {
  const value = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : alpha[y * width + x]);
  const points = new Map<string, Point>();
  const links = new Map<string, string[]>();

  const crossing = (ax: number, ay: number, bx: number, by: number): Point => {
    const va = value(ax, ay);
    const vb = value(bx, by);
    const t = va === vb ? 0.5 : (threshold - va) / (vb - va);
    return [ax + (bx - ax) * t, ay + (by - ay) * t];
  };
  const edgeKey = (x: number, y: number, edge: Edge) => {
    switch (edge) {
      case "top":
        return { key: `h${x},${y}`, at: () => crossing(x, y, x + 1, y) };
      case "bottom":
        return { key: `h${x},${y + 1}`, at: () => crossing(x, y + 1, x + 1, y + 1) };
      case "left":
        return { key: `v${x},${y}`, at: () => crossing(x, y, x, y + 1) };
      case "right":
        return { key: `v${x + 1},${y}`, at: () => crossing(x + 1, y, x + 1, y + 1) };
    }
  };
  const link = (a: string, b: string) => {
    links.set(a, [...(links.get(a) ?? []), b]);
    links.set(b, [...(links.get(b) ?? []), a]);
  };

  for (let y = -1; y < height; y++) {
    for (let x = -1; x < width; x++) {
      const inside = (px: number, py: number) => (value(px, py) >= threshold ? 1 : 0);
      const index = inside(x, y) * 8 + inside(x + 1, y) * 4 + inside(x + 1, y + 1) * 2 + inside(x, y + 1);
      for (const [from, to] of CASES[index] ?? []) {
        const a = edgeKey(x, y, from);
        const b = edgeKey(x, y, to);
        if (!points.has(a.key)) points.set(a.key, a.at());
        if (!points.has(b.key)) points.set(b.key, b.at());
        link(a.key, b.key);
      }
    }
  }

  // Every crossing joins exactly two segments, so walking the links traces closed loops.
  const loops: Point[][] = [];
  const seen = new Set<string>();
  for (const start of links.keys()) {
    if (seen.has(start)) continue;
    const loop: Point[] = [];
    let previous: string | null = null;
    let current: string | undefined = start;
    while (current && !seen.has(current)) {
      seen.add(current);
      loop.push(points.get(current)!);
      const next: string | undefined = (links.get(current) ?? []).find((key) => key !== previous && !seen.has(key));
      previous = current;
      current = next;
    }
    if (loop.length >= 3) loops.push(loop);
  }
  return loops;
}

/** Signed area by the shoelace formula. */
export function loopArea(loop: Point[]): number {
  let area = 0;
  for (let i = 0; i < loop.length; i++) {
    const [ax, ay] = loop[i];
    const [bx, by] = loop[(i + 1) % loop.length];
    area += ax * by - bx * ay;
  }
  return area / 2;
}

/** Turns each loop so the outside of the shape is on the right of travel (y down). */
export function orientLoops(loops: Point[][], inside: (x: number, y: number) => boolean): Point[][] {
  return loops.map((loop) => {
    let votes = 0;
    const step = Math.max(1, Math.floor(loop.length / 24));
    for (let i = 0; i < loop.length; i += step) {
      const [ax, ay] = loop[i];
      const [bx, by] = loop[(i + 1) % loop.length];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const mx = (ax + bx) / 2 - ((by - ay) / len) * 0.75;
      const my = (ay + by) / 2 + ((bx - ax) / len) * 0.75;
      votes += inside(mx, my) ? -1 : 1;
    }
    return votes >= 0 ? loop : [...loop].reverse();
  });
}

/** Chaikin corner cutting: rounds off the stair-steps of a pixel outline. */
export function smoothLoop(loop: Point[], iterations = 2): Point[] {
  let current = loop;
  for (let n = 0; n < iterations; n++) {
    const next: Point[] = [];
    for (let i = 0; i < current.length; i++) {
      const [ax, ay] = current[i];
      const [bx, by] = current[(i + 1) % current.length];
      next.push([0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by], [0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by]);
    }
    current = next;
  }
  return current;
}

/** Evenly spaced points along a closed loop. */
export function resampleLoop(loop: Point[], spacing: number): Point[] {
  const lengths: number[] = [];
  let total = 0;
  for (let i = 0; i < loop.length; i++) {
    const [ax, ay] = loop[i];
    const [bx, by] = loop[(i + 1) % loop.length];
    const length = Math.hypot(bx - ax, by - ay);
    lengths.push(length);
    total += length;
  }
  const count = Math.max(3, Math.round(total / spacing));
  const out: Point[] = [];
  let segment = 0;
  let walked = 0;
  for (let k = 0; k < count; k++) {
    const target = (k * total) / count;
    while (walked + lengths[segment] < target && segment < loop.length - 1) {
      walked += lengths[segment];
      segment++;
    }
    const t = lengths[segment] ? (target - walked) / lengths[segment] : 0;
    const [ax, ay] = loop[segment];
    const [bx, by] = loop[(segment + 1) % loop.length];
    out.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
  }
  return out;
}
