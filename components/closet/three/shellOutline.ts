import { Color, SRGBColorSpace } from "three";
import { orientLoops, resampleLoop, smoothLoop, traceContours } from "@/lib/3d/contour";
import { distanceField } from "@/lib/3d/fabric";

/** Resolution of the outline's distance field, across the photo. */
const FIELD_WIDTH = 128;
/** Rim points per field pixel of outline. */
const RIM_SPACING = 1.5;
/** Loops shorter than this (in field pixels) are specks, not garment edges. */
const MIN_LOOP = 24;

type Drawable = HTMLImageElement | ImageBitmap | HTMLCanvasElement;

const pixels = (image: Drawable, width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, width, height);
  return context.getImageData(0, 0, width, height).data;
};

const toColour = (r: number, g: number, b: number, n: number, fallback: string) =>
  n ? new Color().setRGB(r / n / 255, g / n / 255, b / n / 255, SRGBColorSpace) : new Color(fallback);

export type Outline = {
  /** World-unit distance from (u, v) on the photo to the garment's outline. */
  distanceAt: (u: number, v: number) => number;
  /** The outline in garment space (y up, origin top centre), outside on the right of travel. */
  loops: [number, number][][];
  /** Average colour of the pixels just inside the outline, for the rolled edge. */
  edge: Color;
  /** Average colour of the whole garment, for its sheen. */
  body: Color;
};

/** Reads a front cut-out's outline. Returns null if the pixels can't be read. */
export function readOutline(image: Drawable, width: number, height: number): Outline | null {
  const w = FIELD_WIDTH;
  const h = Math.max(2, Math.round((FIELD_WIDTH * image.height) / image.width));
  const data = pixels(image, w, h);
  if (!data) return null;

  const alpha = new Uint8Array(w * h);
  for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3];
  const field = distanceField(alpha, w, h);
  const toWorld = width / w;
  const at = (x: number, y: number) => field[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];

  // Bilinear, so depth changes smoothly between field pixels.
  const distanceAt = (u: number, v: number) => {
    const x = u * (w - 1);
    const y = (1 - v) * (h - 1);
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const top = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
    const bottom = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
    return (top * (1 - fy) + bottom * fy) * toWorld;
  };

  // Edge colour: the band 1–3 pixels in from the outline. Body colour: everything opaque.
  const edge = [0, 0, 0, 0];
  const body = [0, 0, 0, 0];
  for (let i = 0; i < field.length; i++) {
    if (alpha[i] < 200) continue;
    const rgb = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
    body[0] += rgb[0];
    body[1] += rgb[1];
    body[2] += rgb[2];
    body[3]++;
    if (field[i] >= 1 && field[i] <= 3) {
      edge[0] += rgb[0];
      edge[1] += rgb[1];
      edge[2] += rgb[2];
      edge[3]++;
    }
  }

  const inside = (x: number, y: number) => {
    const px = Math.round(x);
    const py = Math.round(y);
    return px >= 0 && py >= 0 && px < w && py < h && alpha[py * w + px] >= 128;
  };
  const pixelLoops = orientLoops(
    traceContours(alpha, w, h).filter((loop) => loop.length >= MIN_LOOP),
    inside,
  );
  // Pixel space is y down, garment space y up: flipping y mirrors the loop, so reverse
  // it to keep the outside on the right of travel.
  const loops = pixelLoops.map((loop) =>
    resampleLoop(smoothLoop(loop, 2), RIM_SPACING)
      .map(([x, y]): [number, number] => [(x / (w - 1) - 0.5) * width, -(y / (h - 1)) * height])
      .reverse(),
  );

  return {
    distanceAt,
    loops,
    edge: toColour(edge[0], edge[1], edge[2], edge[3], "#777777"),
    body: toColour(body[0], body[1], body[2], body[3], "#777777"),
  };
}

/** The average colour of a cut-out's opaque pixels, for filling gaps in the back photo. */
export function averageColour(image: Drawable): Color {
  const data = pixels(image, 32, 32);
  if (!data) return new Color("#777777");
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
    n++;
  }
  return toColour(r, g, b, n, "#777777");
}
