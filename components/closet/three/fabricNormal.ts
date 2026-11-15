import { CanvasTexture, NoColorSpace, RepeatWrapping, type Texture } from "three";

const SIZE = 128;
/** Threads across one tile. */
const THREADS = 24;

let shared: Texture | null = null;

/** Deterministic noise, so the weave looks the same on every load. */
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * A tiling twill weave as a normal map, drawn once and shared by every garment.
 * It gives the rim and the photos a fabric surface under the light.
 */
export function fabricNormalMap(): Texture | null {
  if (shared) return shared;
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (!context) return null;

  // Tileable value noise: smooth bumps on a grid that wraps at the tile edge.
  const noise = (x: number, y: number, cells: number) => {
    const fx = (x / SIZE) * cells;
    const fy = (y / SIZE) * cells;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = fx - x0;
    const ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const corner = (cx: number, cy: number) => hash(((cx % cells) + cells) % cells, ((cy % cells) + cells) % cells);
    const top = corner(x0, y0) * (1 - sx) + corner(x0 + 1, y0) * sx;
    const bottom = corner(x0, y0 + 1) * (1 - sx) + corner(x0 + 1, y0 + 1) * sx;
    return top * (1 - sy) + bottom * sy;
  };

  // Mostly irregular slub, with only a faint weave: a regular pattern alone shimmers
  // into moiré stripes at the size garments appear on screen.
  const heightAt = (x: number, y: number) => {
    const u = (x / SIZE) * THREADS * Math.PI * 2;
    const v = (y / SIZE) * THREADS * Math.PI * 2;
    return 0.6 * noise(x, y, 16) + 0.3 * noise(x, y, 32) + 0.1 * Math.sin(u + v);
  };

  const image = context.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const dx = heightAt(x + 1, y) - heightAt(x - 1, y);
      const dy = heightAt(x, y + 1) - heightAt(x, y - 1);
      const nz = 1;
      const len = Math.hypot(dx, dy, nz);
      const i = (y * SIZE + x) * 4;
      image.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      image.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      image.data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  shared = texture;
  return texture;
}
