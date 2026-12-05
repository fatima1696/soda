// Reusable 3D pieces for the soda-bubble video. Every prop is a function of scene time `t`.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { GLASS, SITES, MAX_SLOTS, lineBubble, P4, POCKET } from "../lib/soda";

/** One InstancedMesh of small spheres. fn(i) -> [x, y, z, radius]. Closed-form, no state. */
export const Particles: React.FC<{
  count: number; fn: (i: number) => P4; color?: string; opacity?: number;
}> = ({ count, fn, color = "#ffffff", opacity = 0.9 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      const [x, y, z, s] = fn(i);
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(Math.max(s, 1e-4));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined as any, undefined as any, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </instancedMesh>
  );
};

/** Glass of soda: coaster, glass shell, liquid (scaled by `level`), foam. */
export const GlassCup: React.FC<{ level?: number; scale?: number }> = ({ level = 1, scale = 1 }) => {
  const { R, liquidH, base } = GLASS;
  const lv = Math.max(level, 1e-3);
  return (
    <group scale={Math.max(scale, 1e-3)}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[R * 2.1, 48]} />
        <meshStandardMaterial color="#0f2a3d" roughness={0.8} />
      </mesh>
      <mesh position={[0, base / 2, 0]}>
        <cylinderGeometry args={[R * 0.92, R * 0.92, base, 48]} />
        <meshStandardMaterial color="#cfe8ff" transparent opacity={0.45} />
      </mesh>
      <mesh position={[0, base + liquidH * lv / 2, 0]} scale={[1, lv, 1]}>
        <cylinderGeometry args={[R * 0.97, R * 0.93, liquidH, 48, 1, true]} />
        <meshStandardMaterial color="#b4540f" transparent opacity={0.4} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {lv > 0.95 && (
        <mesh position={[0, base + liquidH * lv, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[R * 0.97, 48]} />
          <meshStandardMaterial color="#fff3df" transparent opacity={0.55} />
        </mesh>
      )}
      <mesh position={[0, (base + liquidH + 0.3) / 2, 0]}>
        <cylinderGeometry args={[R, R * 0.95, base + liquidH + 0.3, 48, 1, true]} />
        <meshStandardMaterial color="#bfe3ff" transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
};

/** All lines of bubbles. `starts[i]` is when site i begins to emit. */
export const LineBubbles: React.FC<{ t: number; starts: number[]; opacity?: number }> = ({ t, starts, opacity = 0.75 }) => (
  <Particles count={SITES.length * MAX_SLOTS} color="#e0f2fe" opacity={opacity}
    fn={(i) => { const s = Math.floor(i / MAX_SLOTS); return lineBubble(SITES[s], i % MAX_SLOTS, t, starts[s]); }} />
);

/** Flat ring lying on the glass floor (or any plane via rot). */
export const Ring: React.FC<{ pos: [number, number, number]; r: number; scale: number; color?: string; rot?: [number, number, number] }> = ({
  pos, r, scale, color = "#fde047", rot = [-Math.PI / 2, 0, 0],
}) => (scale < 0.01 ? null : (
  <mesh position={pos} rotation={rot} scale={scale}>
    <torusGeometry args={[r, r * 0.09, 8, 40]} />
    <meshBasicMaterial color={color} />
  </mesh>
));

/** Macro view: a glass wall at x <= 0 with the liquid on the right, a scratch (notch) and a fiber. */
export const MacroWall: React.FC<{ notch?: number; fiber?: number; glow?: number; glowColor?: string }> = ({
  notch = 0, fiber = 0, glow = 0, glowColor = "#fb7185",
}) => {
  const wedge = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.16); s.lineTo(-0.36, 0); s.lineTo(0, -0.16); s.lineTo(0, 0.16);
    return new THREE.ShapeGeometry(s);
  }, []);
  const fiberGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.1, -0.55, 0.08), new THREE.Vector3(0.14, -0.2, 0.1), new THREE.Vector3(0.04, 0.12, 0.1), new THREE.Vector3(0.32, 0.55, 0.08),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.03, 6, false);
  }, []);
  return (
    <group>
      <mesh position={[1.1, 0, -0.1]}>
        <planeGeometry args={[2.4, 7]} />
        <meshBasicMaterial color="#b4540f" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <mesh position={[-0.6, 0, 0]}>
        <planeGeometry args={[1.2, 7]} />
        <meshBasicMaterial color="#9fd0f5" transparent opacity={0.5} depthWrite={false} />
      </mesh>
      <mesh position={[0.005, 0, 0.01]}>
        <planeGeometry args={[0.02, 7]} />
        <meshBasicMaterial color="#e0f2fe" />
      </mesh>
      {glow > 0.01 && (
        <mesh position={[0.06, 0, 0.02]}>
          <planeGeometry args={[0.12, 7]} />
          <meshBasicMaterial color={glowColor} transparent opacity={Math.min(0.8, glow)} depthWrite={false} />
        </mesh>
      )}
      <group position={[0, 0, 0.02]} scale={[Math.max(notch, 1e-3), 1, 1]}>
        <mesh geometry={wedge}><meshBasicMaterial color="#0b1d3a" /></mesh>
      </group>
      <group position={[(1 - fiber) * 0.9, 0, 0]} scale={Math.max(fiber, 1e-3)}>
        <mesh geometry={fiberGeo}><meshBasicMaterial color="#fde68a" /></mesh>
      </group>
    </group>
  );
};

/** The trapped air pocket / growing bubble at the nucleation site in the macro view. */
export const Pocket: React.FC<{ r: number }> = ({ r }) => (
  <Particles count={1} color="#e0f2fe" opacity={0.7} fn={() => [POCKET[0], POCKET[1], POCKET[2], r]} />
);
