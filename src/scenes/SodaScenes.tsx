// Six scenes for "Why soda bubbles rise in lines". Timing comes from lib/sodaEvents `beats`, the same
// numbers that generate the sound cues, so picture and sound stay locked together.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeStage } from "../three/ThreeStage";
import type { CamKey3D } from "../lib/camera";
import type { SceneProps } from "../lib/types";
import { Backdrop, Vignette, Flash } from "../components/SodaFx";
import { Particles, GlassCup, LineBubbles, Ring, MacroWall, Pocket } from "../three/SodaParts";
import { beats, events as sceneEvents, siteStart } from "../lib/sodaEvents";
import { estimateTimes, sceneSpans } from "../lib/sodaPlan";
import { overshoot, ramp, pulse, lerp, hash } from "../lib/motion";
import {
  GLASS, SITES, MACRO, MACRO_SLOTS, POCKET, gasDot, jostleDot, bounceDot, streamDot, pocketR, macroBubble,
} from "../lib/soda";

const FALLBACK = (() => { const { starts, total } = estimateTimes(); return sceneSpans(starts, total); })();
function useBeats(id: string, params: any) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fb = FALLBACK.find((s) => s.id === id)!;
  const marks: number[] = params?.marks?.length ? params.marks : fb.marks;
  const L: number = params?.len ?? fb.len;
  return { t: frame / fps, B: beats(id, marks, L), L };
}

// Exposed so scripts/make-cues-soda.ts and the density audit read the same events as the animation.
export const events = sceneEvents;

const Frame: React.FC<{ t: number; keys: CamKey3D[]; macro?: boolean; fx?: React.ReactNode; children: React.ReactNode }> = ({ t, keys, macro, fx, children }) => (
  <AbsoluteFill>
    <Backdrop t={t} macro={macro} />
    <ThreeStage keys={keys} lights="glow" drift={0.3}>{children}</ThreeStage>
    {fx}
    <Vignette />
  </AbsoluteFill>
);

/** Floating sparkles around the glass (atmosphere layer). */
const Sparkles: React.FC<{ t: number; w?: number; h?: number }> = ({ t, w = 7, h = 6 }) => (
  <Particles count={60} color="#bae6fd" opacity={0.5}
    fn={(i) => [(hash(i) - 0.5) * w, ((hash(i + 99) + t * 0.04) % 1) * h, -1 + (hash(i + 33) - 0.5) * 3, 0.02 + 0.015 * hash(i + 5)]} />
);
const Dust: React.FC<{ t: number }> = ({ t }) => (
  <Particles count={50} color="#fde68a" opacity={0.35}
    fn={(i) => [0.2 + hash(i) * 2.2 + Math.sin(t * 0.6 + i) * 0.05, ((hash(i + 99) + t * 0.03) % 1) * 5 - 2.5, 0.3 * hash(i + 3), 0.015 + 0.012 * hash(i + 5)]} />
);

// ------------------------------------------------------------------ 1. hook: lines of bubbles from tiny spots
export const HOOK_KEY0: CamKey3D = { t: 0, pos: [0, 2.2, 9.5], look: [0, 2.2, 0], fov: 40 };
export const SodaHook: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("hook", params);
  const a = B.fill;
  const starts = SITES.map((_, i) => siteStart(a, i));
  const keys: CamKey3D[] = [
    HOOK_KEY0,
    { t: a + 1.5, pos: [0.4, 2.0, 8.5], look: [0, 2.0, 0], fov: 40 },
    { t: B.dive, pos: [0, 1.8, 8], look: [0, 1.8, 0], fov: 40 },
    { t: B.reveal, pos: [0.3, 0.9, 5.2], look: [0, 0.9, 0], fov: 34 },
    { t: L, pos: [0.3, 1.0, 5.0], look: [0, 0.9, 0], fov: 34 },
  ];
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.reveal} peak={0.35} />}>
      <GlassCup level={ramp(t, B.fill, B.fill + B.fillDur)} scale={overshoot(t, B.glassIn, 0.7)} />
      <LineBubbles t={t} starts={starts} />
      {SITES.map((s, i) => {
        const at = B.ring0 + B.ringGap * i;
        return <Ring key={i} pos={[s.x, GLASS.base + 0.02, s.z]} r={0.22} scale={overshoot(t, at, 0.5) * (1 + 0.3 * pulse(t, at + 0.3, 0.5))} />;
      })}
      <Sparkles t={t} />
    </Frame>
  );
};

// ------------------------------------------------------------------ 2. dissolved gas everywhere in the liquid
export const SodaGas: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("gas", params);
  const keys: CamKey3D[] = [
    { t: 0, pos: [-0.8, 2.2, 8.5], look: [0, 2.2, 0], fov: 38 },
    { t: B.pill, pos: [0.5, 2.4, 7], look: [0, 2.2, 0], fov: 38 },
    { t: L, pos: [0.8, 2.2, 6.5], look: [0, 2.2, 0], fov: 38 },
  ];
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.fizz} peak={0.25} />}>
      <GlassCup />
      <Particles count={220} color="#a5f3fc" opacity={0.85}
        fn={(i) => { const p = gasDot(i, t); return [p[0], p[1], p[2], p[3] * ramp(t, B.dot0 + hash(i) * 1.2, B.dot0 + hash(i) * 1.2 + 0.3)]; }} />
      <Particles count={12} color="#fde047" opacity={0.95}
        fn={(i) => { const p = gasDot(i * 17 + 3, t); return [p[0], p[1], p[2], p[3] * 1.9 * (1 + 0.6 * pulse(t, B.pill, 0.6)) * ramp(t, B.dot0, B.dot0 + 0.4)]; }} />
      <Sparkles t={t} />
    </Frame>
  );
};

// ------------------------------------------------------------------ 3. the gas needs a place to start; smooth glass gives none
export const SodaNeed: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("need", params);
  const agit = ramp(t, B.push, B.push + B.pushDur);
  const toB = ramp(t, B.cut, B.cut + 0.3);
  const keys: CamKey3D[] = [
    { t: 0, pos: [1.2, 0.3, 7], look: [0.6, 0, 0], fov: 36 },
    { t: B.push, pos: [0.8, 0, 5.5], look: [0.6, 0, 0], fov: 36 },
    { t: B.cut, pos: [0.5, -0.2, 5], look: [0.5, 0, 0], fov: 36 },
    { t: L, pos: [0.6, 0, 4.8], look: [0.5, 0, 0], fov: 36 },
  ];
  const jostleGlow = [B.jost0, B.jost1, B.jost2].reduce((s, e) => s + pulse(t, e, 0.4) * 0.5, 0);
  const noGlow = pulse(t, B.nowhere, 0.8);
  const inJ = ramp(t, B.dotsIn, B.dotsIn + 0.4);
  return (
    <Frame t={t} keys={keys} macro fx={<Flash t={t} at={B.nowhere} peak={0.2} />}>
      <MacroWall glow={t < B.cut ? jostleGlow : noGlow} glowColor={t < B.cut ? "#fde047" : "#fb7185"} />
      <Particles count={70} color="#a5f3fc" opacity={0.9}
        fn={(i) => { const p = jostleDot(i, t, agit); return [p[0], p[1], p[2], p[3] * inJ * (1 - toB)]; }} />
      <Particles count={70} color="#a5f3fc" opacity={0.9}
        fn={(i) => { const p = bounceDot(i, t).p; return [p[0], p[1], p[2], p[3] * toB]; }} />
      <Particles count={70} color="#fb7185" opacity={0.95}
        fn={(i) => { const b = bounceDot(i, t); return [b.p[0], b.p[1], b.p[2] + 0.05, 0.075 * b.flash * toB]; }} />
      <Dust t={t} />
    </Frame>
  );
};

// ------------------------------------------------------------------ 4. scratches and fibers trap air; gas gathers
export const SodaScratch: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("scratch", params);
  const rP = t < B.gather ? pocketR(t, B.pocket, 0.5, 1e9) : lerp(MACRO.rRes, 0.24, ramp(t, B.gather, B.gather + 3.0));
  const ringS = overshoot(t, B.stable, 0.5) * (1 + 0.2 * pulse(t, B.stable + 0.3, 0.5)) * (1 - ramp(t, B.cut, B.cut + 0.3));
  const keys: CamKey3D[] = [
    { t: 0, pos: [0.9, 0.2, 6], look: [0.2, 0, 0], fov: 38 },
    { t: B.carve + B.carveDur, pos: [0.25, 0, 4.2], look: [0.1, 0, 0], fov: 34 },
    { t: B.gather, pos: [0.3, 0.2, 4.4], look: [0.1, 0, 0], fov: 34 },
    { t: L, pos: [0.2, 0.1, 4.0], look: [0.1, 0, 0], fov: 34 },
  ];
  return (
    <Frame t={t} keys={keys} macro fx={<Flash t={t} at={B.swell} peak={0.3} />}>
      <MacroWall notch={ramp(t, B.carve, B.carve + B.carveDur)} fiber={overshoot(t, B.fiber, 0.6)} />
      <Pocket r={rP * (1 + 0.15 * pulse(t, B.pocket + 0.4, 0.5))} />
      <Ring pos={[POCKET[0], POCKET[1], POCKET[2] + 0.02]} r={0.38} scale={ringS} rot={[0, 0, 0]} />
      <Particles count={40} color="#a5f3fc" opacity={0.6}
        fn={(i) => { const p = jostleDot(i, t, 0.1); return [p[0], p[1], p[2], p[3] * 0.6]; }} />
      <Particles count={60} color="#a5f3fc" opacity={0.95} fn={(i) => streamDot(i, t, B.gather)} />
      <Dust t={t} />
    </Frame>
  );
};

// ------------------------------------------------------------------ 5. bubble rises, a little air stays, the next one starts
export const SodaRelease: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("release", params);
  const tGrow0 = B.rel0 - MACRO.P;
  const rP = pocketR(t, -99, 0.1, tGrow0);
  const ring = ramp(t, B.rel0, B.rel0 + 0.3) * (1 + [0, 1, 2, 3].reduce((s, n) => s + 0.5 * pulse(t, B.rel0 + n * B.relP, 0.5), 0));
  const keys: CamKey3D[] = [
    { t: 0, pos: [0.3, 0.8, 5.5], look: [0.3, 0.8, 0], fov: 36 },
    { t: B.cut, pos: [0.3, 0.9, 5.8], look: [0.3, 0.9, 0], fov: 36 },
    { t: L, pos: [0.3, 0.9, 5.5], look: [0.3, 0.9, 0], fov: 36 },
  ];
  return (
    <Frame t={t} keys={keys} macro fx={<Flash t={t} at={B.rel0} peak={0.2} />}>
      <MacroWall notch={1} fiber={1} />
      <Pocket r={rP} />
      <Particles count={MACRO_SLOTS} color="#e0f2fe" opacity={0.75} fn={(j) => macroBubble(j, t, tGrow0)} />
      <Ring pos={[POCKET[0], POCKET[1], POCKET[2] + 0.02]} r={0.38} scale={ring} rot={[0, 0, 0]} />
      <Particles count={60} color="#a5f3fc" opacity={0.9} fn={(i) => { const p = streamDot(i, t, -5); return [p[0], p[1], p[2], p[3] * 0.7]; }} />
      <Dust t={t} />
    </Frame>
  );
};

// ------------------------------------------------------------------ 6. every spot, a steady line (loops to the hook)
export const SodaClose: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("close", params);
  const starts = SITES.map((_, i) => B.site0 + B.siteGap * i);
  const keys: CamKey3D[] = [
    { t: 0, pos: [1.5, 1.0, 6], look: [0, 1.0, 0], fov: 36 },
    { t: B.whip + 1.0, pos: [0.2, 2.0, 9.5], look: [0, 2.2, 0], fov: 40 },
    { t: L, pos: HOOK_KEY0.pos, look: HOOK_KEY0.look, fov: HOOK_KEY0.fov },   // returns to the video's first key
  ];
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.land} peak={0.35} />}>
      <GlassCup scale={overshoot(t, B.glass, 0.6)} />
      <LineBubbles t={t} starts={starts} />
      {SITES.map((s, i) => (
        <Ring key={i} pos={[s.x, GLASS.base + 0.02, s.z]} r={0.22} scale={overshoot(t, B.site0 + B.siteGap * i, 0.5) * (1 + 0.35 * pulse(t, B.land, 0.6))} />
      ))}
      <Sparkles t={t} />
    </Frame>
  );
};
