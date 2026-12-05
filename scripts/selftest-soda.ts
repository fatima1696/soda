// Run: npx tsx scripts/selftest-soda.ts   (no browser, no network)
import { readFileSync } from "node:fs";
import { eventsToCues, density, MERGE_GAP } from "../src/lib/events";
import { overshoot, stagger, pulse, hash } from "../src/lib/motion";
import {
  GLASS, SITES, BUBBLE, LIFE, rise, bubbleR, slotsFor, lineBubble, lineAges, gasDot, bounceDot, streamDot, jostleDot,
  MACRO, MACRO_SLOTS, POCKET, pocketR, releaseTime, macroBubble,
} from "../src/lib/soda";
import { SENTENCES, SCENES, estimateTimes, sceneSpans } from "../src/lib/sodaPlan";
import { events, beats } from "../src/lib/sodaEvents";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.error("FAIL", msg); } else console.log("ok  ", msg); };
const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps;

// ---- script sentence 2: every line starts from the same tiny spot
{
  let same = true, thin = true, inside = true;
  for (const s of SITES) {
    const K = slotsFor(s.period), start = 1.0;
    for (let j = 0; j < K; j++) {
      const birth = lineBubble(s, j, start + s.phase + j * s.period, start);       // age 0
      if (!near(birth[0], s.x) || !near(birth[2], s.z) || !near(birth[1], GLASS.base)) same = false;
    }
    for (let t = start; t < start + 20; t += 0.037) for (let j = 0; j < K; j++) {
      const p = lineBubble(s, j, t, start);
      if (p[3] === 0) continue;
      if (Math.abs(p[0] - s.x) > 0.025 || Math.abs(p[2] - s.z) > 0.025) thin = false;
      if (Math.hypot(p[0], p[2]) > GLASS.R * 0.97 || p[1] > GLASS.base + GLASS.liquidH + 0.01 || p[1] < GLASS.base - 1e-9) inside = false;
    }
  }
  ok(same, "every bubble of a line is born at exactly its site's spot (script: same tiny spot)");
  ok(thin, "a line stays thin: sideways wobble under 0.025 units (script: thin lines)");
  ok(inside, "bubbles stay inside the glass and the liquid");
}
ok(SITES.every((s) => Math.hypot(s.x, s.z) < GLASS.R * 0.9), "all sites sit on the glass floor");
ok(new Set(SITES.map((s) => `${s.x},${s.z}`)).size === SITES.length, "each site is a different spot (lines are separate)");
ok(near(GLASS.base + rise(LIFE), GLASS.base + GLASS.liquidH - GLASS.base, 1e-6), "a bubble reaches the surface exactly at LIFE");

// ---- script sentence 10: steady line
for (const s of SITES) {
  const ages = lineAges(s, 30.37, 1.0);
  const diffs = ages.slice(1).map((a, i) => a - ages[i]);
  ok(diffs.length >= 2 && diffs.every((d) => near(d, s.period, 1e-9)), `site period ${s.period}s: bubbles leave at perfectly even time spacing`);
}
{
  const s = SITES[2]; const ys = lineAges(s, 30.37, 1.0).map((a) => rise(a));
  ok(ys.every((y, i) => i === 0 || y > ys[i - 1]), "older bubbles are higher (a line, not a cloud)");
  const gaps = ys.slice(1).map((y, i) => y - ys[i]);
  ok(gaps[gaps.length - 1] > gaps[0], "spacing widens as bubbles speed up (drag-limited rise)");
}
ok(bubbleR(LIFE) > bubbleR(0) * 2.5 && near(bubbleR(0), BUBBLE.r0), "bubbles grow as they rise");
ok(near(rise(0), 0) && rise(1) < BUBBLE.vt, "rise starts at 0 and stays below terminal velocity x time");

// ---- script sentences 3: dissolved gas everywhere in the liquid
{
  let inside = true;
  for (let i = 0; i < 220; i++) for (let t = 0; t < 8; t += 0.5) {
    const p = gasDot(i, t);
    if (Math.hypot(p[0], p[2]) > GLASS.R * 0.97 || p[1] < GLASS.base - 0.01 || p[1] > GLASS.base + GLASS.liquidH + 0.01) inside = false;
  }
  ok(inside, "dissolved gas dots stay inside the liquid");
  const ys = Array.from({ length: 220 }, (_, i) => gasDot(i, 0)[1]);
  ok(Math.min(...ys) < GLASS.base + 0.6 && Math.max(...ys) > GLASS.base + GLASS.liquidH - 0.6, "gas is spread through the whole height (script: full of gas)");
}

// ---- script sentence 5: smooth glass gives it nowhere to start
{
  let minX = Infinity, flashed = false;
  for (let i = 0; i < 70; i++) for (let t = 0; t < 10; t += 0.013) { const b = bounceDot(i, t); minX = Math.min(minX, b.p[0]); if (b.flash > 0.5) flashed = true; }
  ok(minX >= 0.02 - 1e-9, `dots bounce off smooth glass and never enter it (min x ${minX.toFixed(3)})`);
  ok(flashed, "dots do touch the wall (contact flashes happen)");
}

// ---- script sentences 6-9: pocket, gathering, bubble, air left behind, same spot
{
  const t0 = 2, tg = 5;
  ok(pocketR(1.9, t0, 0.5, tg) === 0 && pocketR(2.5, t0, 0.5, tg) > 0, "no air pocket until the scratch/fiber is there");
  ok(near(pocketR(2.5, t0, 0.5, tg), MACRO.rRes) && pocketR(4, t0, 0.5, tg) === MACRO.rRes, "the trapped pocket is small (rRes)");
  let minAfter = Infinity, rising = true, prev = -1;
  for (let t = tg; t < tg + 6 * MACRO.P; t += 0.01) {
    const r = pocketR(t, t0, 0.5, tg); minAfter = Math.min(minAfter, r);
    const c = (t - tg) % MACRO.P; if (c > MACRO.shrink + 0.01) { if (r < prev - 1e-9) rising = false; prev = r; } else prev = -1;
  }
  ok(minAfter >= MACRO.rRes - 1e-9, "after a bubble leaves, a small pocket stays (script: leaves a little air behind)");
  ok(rising, "the pocket only grows between releases (gas gathers and grows into a bubble)");
  ok(near(pocketR(releaseTime(tg, 0) - 0.001, t0, 0.5, tg), MACRO.rBub, 1e-3), "the pocket is full-size just before it lets go");
  ok(near(pocketR(releaseTime(tg, 1) + MACRO.shrink, t0, 0.5, tg), MACRO.rRes, 1e-9), "right after release it is back to the small stub");
  for (let n = 0; n < 4; n++) {
    const tr = releaseTime(tg, n);
    ok(near(tr - (n ? releaseTime(tg, n - 1) : tg), MACRO.P), `release ${n}: spaced exactly one period (${MACRO.P}s) after the last`);
    const j = n % MACRO_SLOTS, b = macroBubble(j, tr, tg);
    ok(near(b[0], POCKET[0]) && near(b[2], POCKET[2]) && b[3] > 0, `release ${n}: the bubble leaves from the same spot (script: next bubble starts in the same spot)`);
  }
  ok(macroBubble(0, releaseTime(tg, 0) + 1.2, tg)[1] > POCKET[1] + 0.5, "a released bubble rises");
  ok(macroBubble(0, releaseTime(tg, 0) - 0.5, tg)[3] === 0, "no bubble exists before its release");
}
{
  let gone = true;
  for (let i = 0; i < 60; i++) { const u = 0.999; const t = (u - hash(i * 1.7)) / 0.55 + 10 * (1 / 0.55); /* time near end of a cycle */
    const p = streamDot(i, ((Math.floor(t * 0.55) + 1 - 1e-6 - hash(i * 1.7)) / 0.55), 0); if (p[3] > 0.01) gone = false; }
  ok(gone, "gas dots shrink to nothing as they join the pocket");
}

// ---- motion helpers
{ let peak = 0; for (let t = 0; t <= 1; t += 0.005) peak = Math.max(peak, overshoot(t, 0, 1)); ok(peak > 1.05 && peak < 1.12, `overshoot peaks above 1 (${peak.toFixed(3)})`); }
{ const first = [0, 1, 2, 3].map((i) => { for (let t = 0; t < 3; t += 0.005) if (stagger(t, 0, i) > 0.5) return t; return Infinity; });
  ok(first.every((v, i, a) => i === 0 || v > a[i - 1]), "stagger: each item arrives after the previous one"); }
ok(pulse(0.4, 0.2, 0.4) > 0.99 && pulse(0, 0.2) === 0, "pulse peaks mid-window, zero outside");
ok(JSON.stringify(lineBubble(SITES[0], 3, 7.7, 1)) === JSON.stringify(lineBubble(SITES[0], 3, 7.7, 1)), "bubbles are deterministic");
ok(JSON.stringify(jostleDot(5, 2.2, 0.5)) === JSON.stringify(jostleDot(5, 2.2, 0.5)), "dots are deterministic");

// ---- sound cues
{
  const cues = eventsToCues([{ t: 1, kind: "pop" }, { t: 1.05, kind: "pop" }, { t: 2, kind: "arrive" }, { t: 2, kind: "land" }]);
  ok(cues.filter((c) => c.kind === "pop").length === 1, "same-kind cues closer than 0.12 s are merged");
  for (const kind of ["tick", "pop", "thud"]) for (const id of ["hook", "close", "release"]) {
    const ts = eventsToCues(events(id, [0.2], 6)).filter((c) => c.kind === kind).map((c) => c.at);
    ok(ts.every((t, i) => i === 0 || t - ts[i - 1] >= MERGE_GAP - 1e-9), `${id}: no two ${kind} cues closer than ${MERGE_GAP} s`);
  }
}

// ---- script / plan consistency
{
  const covered = SCENES.flatMap((s) => { const r: number[] = []; for (let k = s.sentences[0]; k <= s.sentences[1]; k++) r.push(k); return r; });
  ok(covered.length === SENTENCES.length && covered.every((v, i) => v === i), "every sentence belongs to exactly one scene, in order");
  const file = readFileSync(new URL("../script.txt", import.meta.url), "utf8").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  ok(file.length === SENTENCES.length && file.every((s, i) => s === SENTENCES[i]), "script.txt matches sodaPlan.ts sentence for sentence");
  const plan = JSON.parse(readFileSync(new URL("../src/data/sodabubbles.plan.json", import.meta.url), "utf8"));
  ok(plan.scenes.length === SCENES.length && plan.scenes.every((s: any, i: number) => s.id === SCENES[i].id && s.sentences[0] === SCENES[i].sentences[0] && s.sentences[1] === SCENES[i].sentences[1]), "plan.json scenes match sodaPlan.ts");
  ok(plan.overlays.length <= 8, `at most 8 text overlays (${plan.overlays.length})`);
}

// ---- density audit (guide section 14): longest gap <= 0.8 s, >= 0.7 cues per second, per scene
{
  const { starts, total } = estimateTimes();
  const spans = sceneSpans(starts, total);
  let all = 0;
  console.log("\nscene     len   cues  cues/s  longest gap");
  for (const s of spans) {
    const evs = events(s.id, s.marks, s.len);
    const d = density(evs, s.len);
    all += d.cues;
    console.log(`${s.id.padEnd(8)} ${s.len.toFixed(2)}  ${String(d.cues).padStart(4)}  ${d.perSecond.toFixed(2)}    ${d.longestGap.toFixed(2)}`);
    ok(d.longestGap <= 0.8 + 1e-6, `${s.id}: longest gap ${d.longestGap.toFixed(2)} s <= 0.8`);
    ok(d.perSecond >= 0.7, `${s.id}: ${d.perSecond.toFixed(2)} cues/s >= 0.7`);
    const bt = beats(s.id, s.marks, s.len);
    const late = Object.entries(bt).filter(([k, v]) => !/Dur$|Gap$|^relP$/.test(k) && v > s.len + 1e-9);
    ok(late.length === 0, `${s.id}: all beats fall inside the scene${late.length ? " (late: " + late.map(([k, v]) => `${k}=${v.toFixed(2)}`).join(", ") + ")" : ""}`);
  }
  ok(all / total >= 0.5, `video averages >= 1 cue per 2 s (${(all / total).toFixed(2)}/s)`);
}

console.log(fails ? `\n${fails} FAILED` : "\nall checks passed");
process.exit(fails ? 1 : 0);
