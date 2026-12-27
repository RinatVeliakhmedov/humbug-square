// How things move: each takes how far along something is, from 0 to 1, and returns how far it looks.

export const clamp = (p) => Math.min(1, Math.max(0, p));
// Fast at first, then slowing down.
export const easeOut = (p) => 1 - (1 - clamp(p)) ** 2;
// Shoots a little past the end and settles.
export const overshoot = (p) => 1 + 2.2 * (clamp(p) - 1) ** 3 + 1.2 * (clamp(p) - 1) ** 2;
