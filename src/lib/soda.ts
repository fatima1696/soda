// Pure model of bubble nucleation used to DRAW the video. Stylised, but every property shown in the
// picture (same spot, steady spacing, nothing starts on smooth glass) is checked in scripts/selftest-soda.ts.
import { lerp, smooth, hash, clamp01 } from "./motion";

export type P4 = [number, number, number, number];
const HIDDEN: P4 = [0, -99, 0, 0];

// ---------------------------------------------------------------- the glass and its nucleation sites
export const GLASS = { R: 1.6, liquidH: 3.8, base: 0.25 };
export type Site = { x: number; z: number; period: number; phase: number };
/** Five tiny spots on the glass. Every bubble of a line is born at exactly its site's (x, z). */
export const SITES: Site[] = [
  { x: -0.95, z: 0.35, period: 0.62, phase: 0.0 },
  { x: -0.35, z: -0.45, period: 0.78, phase: 0.2 },
  { x: 0.25, z: 0.55, period: 0.5, phase: 0.45 },
  { x: 0.85, z: -0.25, period: 0.68, phase: 0.1 },
  { x: -0.1, z: 0.0, period: 0.9, phase: 0.6 },
];

export const BUBBLE = { r0: 0.035, r1: 0.11, vt: 1.5, tau: 0.5 };
/** Drag-limited rise: speeds up, then settles to terminal velocity vt. */
export const rise = (age: number, vt = BUBBLE.vt, tau = BUBBLE.tau) => vt * (age - tau * (1 - Math.exp(-age / tau)));
export const lifeToHeight = (h: number, vt = BUBBLE.vt, tau = BUBBLE.tau) => {
  let lo = 0, hi = 30;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (rise(m, vt, tau) < h) lo = m; else hi = m; }
  return hi;
};
export const LIFE = lifeToHeight(GLASS.liquidH - GLASS.base);          // seconds from birth to the surface
export const bubbleR = (age: number) => BUBBLE.r0 + (BUBBLE.r1 - BUBBLE.r0) * smooth(age / LIFE);
export const slotsFor = (period: number) => Math.ceil(LIFE / period) + 1;
export const MAX_SLOTS = Math.max(...SITES.map((s) => slotsFor(s.period)));

/** Bubble in slot j of a site's line at time t. A line starts emitting at `start`. Closed form, no state. */
export function lineBubble(site: Site, j: number, t: number, start: number): P4 {
  const K = slotsFor(site.period);
  if (j >= K) return HIDDEN;
  const cyc = K * site.period;
  const t0 = start + site.phase + j * site.period;
  const n = Math.floor((t - t0) / cyc);
  if (n < 0) return HIDDEN;
  const age = t - t0 - n * cyc;
  if (age > LIFE) return HIDDEN;
  const wob = Math.min(1, age * 2);                                    // thin line: tiny sideways wobble only
  return [
    site.x + 0.022 * Math.sin(age * 8 + site.phase * 9) * wob,
    GLASS.base + rise(age),
    site.z + 0.022 * Math.cos(age * 7 + site.phase * 5) * wob,
    bubbleR(age),
  ];
}
/** Birth age of a bubble: 0 = just left the spot. Used by tests. */
export function lineAges(site: Site, t: number, start: number): number[] {
  const K = slotsFor(site.period), cyc = K * site.period, out: number[] = [];
  for (let j = 0; j < K; j++) {
    const t0 = start + site.phase + j * site.period;
    const n = Math.floor((t - t0) / cyc);
    if (n < 0) continue;
    const age = t - t0 - n * cyc;
    if (age <= LIFE) out.push(age);
  }
  return out.sort((a, b) => a - b);
}

// ---------------------------------------------------------------- dissolved gas (wide view)
/** Dissolved CO2 dots drifting everywhere inside the liquid. */
export function gasDot(i: number, t: number, level = 1): P4 {
  const a = hash(i * 1.3) * Math.PI * 2, rr = Math.sqrt(hash(i * 2.9)) * (GLASS.R * 0.78);
  const p0x = Math.cos(a) * rr, p0z = Math.sin(a) * rr;
  const p0y = GLASS.base + 0.25 + hash(i * 4.1) * (GLASS.liquidH * level - 0.5);
  const A = 0.12;
  return [
    p0x + A * Math.sin(t * (0.9 + hash(i)) + i),
    p0y + A * Math.sin(t * (1.1 + hash(i + 3)) + i * 1.7),
    p0z + A * Math.sin(t * (0.7 + hash(i + 7)) + i * 2.3),
    0.028 + 0.012 * hash(i + 11),
  ];
}

// ---------------------------------------------------------------- macro view: wall at x = 0, liquid at x > 0
export const WALL_X = 0;
/** Jostling dots in the liquid; `agit` 0..1 scales how hard they jiggle ("wants to escape"). */
export function jostleDot(i: number, t: number, agit: number): P4 {
  const x0 = 0.25 + hash(i * 1.7) * 1.4, y0 = (hash(i * 2.3) - 0.5) * 3.2;
  const A = 0.05 + 0.2 * agit;
  return [
    x0 + A * Math.sin(t * (3 + 4 * hash(i)) + i),
    y0 + A * Math.sin(t * (3 + 4 * hash(i + 5)) + i * 1.3),
    0.1 + 0.2 * hash(i + 9),
    0.035,
  ];
}
/** Dots that rush at SMOOTH glass and bounce off. x never goes below the wall. flash = 0..1 at the moment of contact. */
export function bounceDot(i: number, t: number): { p: P4; flash: number } {
  const x0 = 0.35 + hash(i * 1.9) * 1.3, v = 0.6 + hash(i * 3.7), u = (t * 0.8 + hash(i * 5.1) * 2) % 2;
  const raw = x0 - v * u;
  const x = Math.abs(raw) + 0.02;
  return {
    p: [x, (hash(i * 2.3) - 0.5) * 3.2 + 0.08 * Math.sin(t * 5 + i), 0.1 + 0.2 * hash(i + 9), 0.035],
    flash: Math.max(0, 1 - Math.abs(raw) / 0.12),
  };
}

export const POCKET: [number, number, number] = [-0.12, 0, 0.08];     // the nucleation site in the macro view
/** Gas dots streaming into the pocket from the liquid (cycle repeats while `on` is 1). */
export function streamDot(i: number, t: number, tStart: number): P4 {
  const u = ((t - tStart) * 0.55 + hash(i * 1.7)) % 1;
  const e = smooth(u);
  const sx = 0.5 + hash(i * 2.1) * 1.1, sy = (hash(i * 3.3) - 0.5) * 3.0, sz = 0.1 + 0.2 * hash(i + 9);
  const on = smooth((t - tStart) / 0.4);
  return [lerp(sx, POCKET[0], e), lerp(sy, POCKET[1], e), lerp(sz, POCKET[2], e), 0.035 * (1 - smooth((u - 0.8) / 0.2)) * on];
}

export const MACRO = { P: 1.5, shrink: 0.25, rRes: 0.07, rBub: 0.26, vt: 1.3, tau: 0.4 };
export const MACRO_LIFE = lifeToHeight(2.4, MACRO.vt, MACRO.tau);
export const MACRO_SLOTS = Math.ceil(MACRO_LIFE / MACRO.P) + 1;
/** Pocket radius. Before tInit nothing; the pocket forms over `formDur`; from tGrow0 it grows, releases a bubble, shrinks to a stub, repeats. */
export function pocketR(t: number, tInit: number, formDur: number, tGrow0: number): number {
  if (t < tInit) return 0;
  if (t < tGrow0) return MACRO.rRes * smooth((t - tInit) / formDur);
  const n = Math.floor((t - tGrow0) / MACRO.P);
  const c = t - tGrow0 - n * MACRO.P;
  if (c < MACRO.shrink) return n === 0 ? MACRO.rRes : lerp(MACRO.rBub, MACRO.rRes, smooth(c / MACRO.shrink));
  return lerp(MACRO.rRes, MACRO.rBub, smooth((c - MACRO.shrink) / (MACRO.P - MACRO.shrink)));
}
/** Release times of bubble n (0, 1, 2...): the pocket reaches full size and lets go. */
export const releaseTime = (tGrow0: number, n: number) => tGrow0 + (n + 1) * MACRO.P;
/** Bubble in slot j leaving the pocket. */
export function macroBubble(j: number, t: number, tGrow0: number): P4 {
  const cyc = MACRO_SLOTS * MACRO.P;
  const tb = releaseTime(tGrow0, j);
  const n = Math.floor((t - tb) / cyc);
  if (n < 0) return HIDDEN;
  const age = t - tb - n * cyc;
  if (age > MACRO_LIFE) return HIDDEN;
  const wob = Math.min(1, age * 2);
  return [
    POCKET[0] + 0.02 * Math.sin(age * 8 + j) * wob,
    POCKET[1] + MACRO.rBub * 0.4 + rise(age, MACRO.vt, MACRO.tau),
    POCKET[2] + 0.02 * Math.cos(age * 7 + j) * wob,
    MACRO.rBub * (1 + 0.15 * smooth(age / 1.5)),
  ];
}

export const clampT = clamp01;
