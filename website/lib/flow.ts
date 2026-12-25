/**
 * The FlowDesk line field: strands enter tangled and leave parallel.
 * Pure maths, shared by the live canvas and the social image script.
 */
export interface FlowShape {
  /** Vertical centre at the tangled and at the ordered end, 0–1 of the height. */
  from: number;
  to: number;
  /** Height of the bundle once it is ordered, 0–1. */
  spread: number;
  /** Height of the tangle, 0–1. */
  chaos: number;
  /** Where along the width order starts and completes, 0–1. */
  start: number;
  end: number;
}
export interface FlowPoint {
  x: number;
  y: number;
  /** 0 = tangled, 1 = ordered. */
  order: number;
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Stable pseudo-random number per strand, so server, canvas and image agree. */
const seed = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Point on strand `v` (0–1 across the bundle) at `t` (0–1 along the width). */
export function flowPoint(shape: FlowShape, v: number, t: number, time: number): FlowPoint {
  const order = smooth(shape.start, shape.end, t);
  const k = Math.round(v * 997);
  const a = seed(k + 1);
  const b = seed(k + 2);
  const c = seed(k + 3);
  const wave =
    Math.sin(t * (7 + a * 9) + time * (0.22 + b * 0.2) + a * 6.283) * 0.55 +
    Math.sin(t * (15 + c * 11) - time * (0.16 + a * 0.16) + b * 6.283) * 0.3 +
    (c - 0.5) * 0.7;
  const tangled = shape.from + wave * shape.chaos * 0.5;
  const centre = shape.from + (shape.to - shape.from) * smooth(0, shape.end, t);
  const ordered = centre + (v - 0.5) * shape.spread;
  return {
    x: t + (1 - order) * Math.sin(t * 11 + b * 6.283 + time * 0.13) * 0.045 * Math.sin(Math.PI * Math.min(1, t * 1.6)),
    y: tangled + (ordered - tangled) * order,
    order,
  };
}
