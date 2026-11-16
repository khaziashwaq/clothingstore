"use client";

import { Canvas, useFrame, useLoader, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { SRGBColorSpace, TextureLoader, type Group, type Mesh } from "three";

export type ArchivePiece = { id: string; slug: string; title: string; image: string };

/** What the scene reads every frame without re-rendering React. */
export type Rail = {
  /** Where the rail is turned to, in radians, and where it is heading. */
  angle: number;
  target: number;
  /** True while a pointer is dragging, so a drag never counts as a click. */
  dragged: boolean;
  pointer: { x: number; y: number };
  hovered: number | null;
};

const RADIUS = 3.4;
const CARD = { w: 1.5, h: 1.875 }; // 4:5, the photographs' own shape

/**
 * One product photograph on a card. These are flat photographs standing in a
 * circle, not 3D garments: the depth comes from the room, not the clothes.
 */
function Card({ piece, index, count, rail, onHover, onPick }: {
  piece: ArchivePiece; index: number; count: number; rail: MutableRefObject<Rail>;
  onHover: (index: number | null) => void; onPick: (index: number) => void;
}) {
  const texture = useLoader(TextureLoader, piece.image);
  useEffect(() => { texture.colorSpace = SRGBColorSpace; texture.anisotropy = 8; texture.needsUpdate = true; }, [texture]);
  const mesh = useRef<Mesh>(null);
  const angle = (index / count) * Math.PI * 2;

  useFrame((_, delta) => {
    const node = mesh.current;
    if (!node) return;
    // The hovered card steps out of the circle toward the viewer.
    const lift = rail.current.hovered === index ? 0.45 : 0;
    const radius = RADIUS + lift;
    const k = Math.min(1, delta * 8);
    node.position.x += (Math.sin(angle) * radius - node.position.x) * k;
    node.position.z += (Math.cos(angle) * radius - node.position.z) * k;
    const scale = rail.current.hovered === index ? 1.08 : 1;
    node.scale.x += (scale - node.scale.x) * k;
    node.scale.y = node.scale.x;
  });

  return (
    <mesh
      ref={mesh}
      position={[Math.sin(angle) * RADIUS, 0, Math.cos(angle) * RADIUS]}
      rotation={[0, angle, 0]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); onHover(index); }}
      onPointerOut={() => onHover(null)}
      onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (!rail.current.dragged) onPick(index); }}
    >
      <planeGeometry args={[CARD.w, CARD.h]} />
      {/* Unlit, so each photograph keeps its true colours. Cards facing away are not drawn. */}
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function Rig({ rail, children, still }: { rail: MutableRefObject<Rail>; children: React.ReactNode; still: boolean }) {
  const group = useRef<Group>(null);
  useFrame((state, delta) => {
    const r = rail.current;
    // A slow turn when left alone; none while hovering, dragging or with reduced motion.
    if (!still && r.hovered === null && !r.dragged) r.target += delta * 0.08;
    r.angle += (r.target - r.angle) * Math.min(1, delta * 4);
    if (group.current) group.current.rotation.y = -r.angle;
    // The camera leans a little toward the cursor.
    const cam = state.camera;
    cam.position.x += (r.pointer.x * 0.7 - cam.position.x) * Math.min(1, delta * 2);
    cam.position.y += (0.25 - r.pointer.y * 0.35 - cam.position.y) * Math.min(1, delta * 2);
    cam.lookAt(0, 0, 0);
  });
  return <group ref={group}>{children}</group>;
}

export default function ArchiveScene({ pieces, rail, active, still, onHover, onPick, onLost }: {
  pieces: ArchivePiece[]; rail: MutableRefObject<Rail>; active: boolean; still: boolean;
  onHover: (index: number | null) => void; onPick: (index: number) => void; onLost: () => void;
}) {
  const fog = useMemo(() => ["#2a2018", 6.2, 11.5] as const, []);
  return (
    <Canvas
      aria-hidden
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0.25, 8.4], fov: 32, near: 0.1, far: 30 }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", onLost, { once: true })}
    >
      <fog attach="fog" args={fog} />
      <Rig rail={rail} still={still}>
        {pieces.map((piece, index) => (
          <Suspense key={piece.id} fallback={null}>
            <Card piece={piece} index={index} count={pieces.length} rail={rail} onHover={onHover} onPick={onPick} />
          </Suspense>
        ))}
      </Rig>
    </Canvas>
  );
}
