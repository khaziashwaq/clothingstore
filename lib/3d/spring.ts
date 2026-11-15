/** A damped spring. Motion overshoots slightly and settles, rather than easing in a straight line. */
export type Spring = { x: number; v: number; /** Acceleration over the last step. */ a: number };

export const STIFFNESS = 120;
export const DAMPING = 14;
/** Longest internal step. Long frames are split up so the spring never blows up. */
const MAX_STEP = 1 / 240;

export const createSpring = (x: number): Spring => ({ x, v: 0, a: 0 });

export function stepSpring(
  spring: Spring,
  target: number,
  dt: number,
  stiffness = STIFFNESS,
  damping = DAMPING,
): void {
  const total = Math.min(dt, 0.1);
  const steps = Math.max(1, Math.ceil(total / MAX_STEP));
  const h = total / steps;
  const before = spring.v;
  for (let i = 0; i < steps; i++) {
    const accel = -stiffness * (spring.x - target) - damping * spring.v;
    spring.v += accel * h;
    spring.x += spring.v * h;
  }
  spring.a = total > 0 ? (spring.v - before) / total : 0;
}

/** Jumps straight to the target, for reduced motion. */
export function snapSpring(spring: Spring, target: number): void {
  spring.x = target;
  spring.v = 0;
  spring.a = 0;
}
