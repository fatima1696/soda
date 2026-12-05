// Beat times (scene-local seconds) for every scene. Scenes animate from BEATS, and EVENTS are built from the
// same numbers, so picture and sound cannot drift apart. Pure: no Remotion / Three / React.
import type { Ev } from "./events";
import { MACRO, SITES } from "./soda";

export type Beats = Record<string, number>;
const m = (marks: number[], i: number, fb: number) => (marks && marks[i] !== undefined ? marks[i] : fb);

/** When each line of bubbles starts in the wide shots. */
export const siteStart = (a: number, i: number) => a + 0.9 + 0.3 * i;

export function beats(id: string, marks: number[], L: number): Beats {
  const a = m(marks, 0, 0), b = m(marks, 1, a + 3.9);
  switch (id) {
    case "hook": return {
      glassIn: a - 0.15, fill: a, fillDur: 0.8, title: a + 0.12, site0: siteStart(a, 0), dive: b, ring0: b + 0.2, ringGap: 0.25,
      reveal: b + 1.9, out: L - 0.35,
    };
    case "gas": return { cut: a, dot0: a + 0.15, dotGap: 0.12, pill: a + 1.0, fizz: a + 1.5, swish0: a + 2.0, swish1: a + 2.45, out: L - 0.35 };
    case "need": return {
      zoom: a, dotsIn: a + 0.1, push: a + 0.5, pushDur: 1.6, jost0: a + 2.3, jost1: a + 3.0, jost2: a + 3.4, stuck: a + 3.8, hold: a + 4.4,
      cut: b, bounce0: b + 0.4, bounceGap: 0.4, nowhere: b + 2.2, out: L - 0.35,
    };
    case "scratch": return {
      zoom: a, carve: a + 0.3, carveDur: 0.9, fiber: a + 1.4, pill: a + 1.5, pocket: a + 2.2, shim0: a + 2.8, shim1: a + 3.4, stable: a + 4.0, shim2: a + 4.5,
      cut: b, gather: b + 0.2, gatherDur: 1.8, swell: b + 2.8, out: L - 0.35,
    };
    case "release": {
      const rel0 = a + 0.45;
      return { whip: a, rel0, relP: MACRO.P, rise: rel0 + 0.2, riseDur: 1.2, cut: b, out: L - 0.35 };
    }
    case "close": return { glass: a + 0.05, whip: a + 0.1, site0: a + 0.4, siteGap: 0.3, land: a + 3.0, loop: L - 0.05 };
  }
  return {};
}

export function events(id: string, marks: number[], L: number): Ev[] {
  const B = beats(id, marks, L);
  const ev: Ev[] = [];
  const e = (t: number, kind: Ev["kind"], extra: Partial<Ev> = {}) => ev.push({ t, kind, ...extra });
  switch (id) {
    case "hook": {
      e(B.glassIn, "arrive"); e(B.fill, "swap"); e(B.fill + 0.1, "count", { dur: B.fillDur }); e(B.title, "pop");
      for (let i = 0; i < SITES.length; i++) e(B.site0 + 0.3 * i, "pop", { i: i * 2 });
      // site 2 (period 0.5 s) is the representative line: one soft pop per bubble leaving the spot
      const s2 = SITES[2], start2 = siteStart(m(marks, 0, 0), 2);
      for (let t = start2 + s2.phase; t < B.dive + 1.7; t += s2.period) e(t, "pop", { gain: 0.5, i: Math.round((t * 2) % 5) });
      e(B.dive, "whip");
      for (let i = 0; i < SITES.length; i++) e(B.ring0 + B.ringGap * i, "pop", { i: i * 2 + 1 });
      e(B.reveal, "reveal"); e(B.out, "swap");
      break;
    }
    case "gas":
      e(B.cut, "swap");
      for (let i = 0; i < 6; i++) e(B.dot0 + B.dotGap * i, "pop", { i, gain: 0.6 });
      e(B.pill, "pop", { i: 7 }); e(B.fizz, "burst", { gain: 0.6 }); e(B.swish0, "swap", { gain: 0.6 }); e(B.swish1, "swap", { gain: 0.6 }); e(B.out, "swap");
      break;
    case "need":
      e(B.zoom, "whip"); e(B.dotsIn, "arrive", { gain: 0.6 }); e(B.push, "count", { dur: B.pushDur });
      e(B.jost0, "swap", { gain: 0.6 }); e(B.jost1, "swap", { gain: 0.6 }); e(B.jost2, "swap", { gain: 0.6 }); e(B.stuck, "pop", { i: 2 }); e(B.hold, "swap", { gain: 0.6 });
      e(B.cut, "swap");
      for (let i = 0; i < 4; i++) e(B.bounce0 + B.bounceGap * i, "pop", { i: i * 2 });
      e(B.nowhere, "land"); e(B.out, "swap");
      break;
    case "scratch":
      e(B.zoom, "whip"); e(B.carve, "count", { dur: B.carveDur }); e(B.fiber, "arrive"); e(B.pill, "pop", { i: 7 });
      e(B.pocket, "pop", { i: 3 }); e(B.shim0, "swap", { gain: 0.6 }); e(B.shim1, "swap", { gain: 0.6 }); e(B.stable, "land"); e(B.shim2, "swap", { gain: 0.6 });
      e(B.cut, "swap"); e(B.gather, "count", { dur: B.gatherDur }); e(B.swell, "reveal"); e(B.out, "swap");
      break;
    case "release":
      e(B.whip, "whip"); e(B.rise, "count", { dur: B.riseDur });
      for (let n = 0; n < 4; n++) {
        const r = B.rel0 + n * B.relP;
        e(r, "burst"); e(r + 0.1, "pop", { i: n * 2 }); e(r + 0.6, "swap", { gain: 0.6 }); e(r + 1.0, "swap", { gain: 0.5 });
      }
      e(B.cut, "swap"); e(B.out, "swap");
      break;
    case "close": {
      e(B.glass, "arrive"); e(B.whip, "whip");
      for (let i = 0; i < SITES.length; i++) e(B.site0 + B.siteGap * i, "pop", { i: i * 2 });
      const s2 = SITES[2], start2 = B.site0 + B.siteGap * 2;
      for (let t = start2 + s2.phase; t < B.loop - 0.5; t += s2.period) e(t, "pop", { gain: 0.5, i: Math.round((t * 2) % 5) });
      e(B.land, "land"); e(B.loop, "loop");
      break;
    }
  }
  return ev;
}
