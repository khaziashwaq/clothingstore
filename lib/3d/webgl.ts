type CanvasLike = { getContext(type: string): unknown };

/** Whether this browser can draw the 3D closet. Takes a canvas factory so it can be tested. */
export function canUseWebGL(createCanvas: () => CanvasLike | null): boolean {
  try {
    const canvas = createCanvas();
    return Boolean(canvas?.getContext("webgl2"));
  } catch {
    return false;
  }
}
