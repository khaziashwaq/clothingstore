"use client";

import { Environment, Lightformer } from "@react-three/drei";

/** The closet's studio reflections: a soft key top left, a volt-blue rim right and a dim fill. No HDRI download. */
export function ClosetEnvironment() {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={1.3}>
      <Lightformer form="rect" intensity={2.2} position={[-3, 3, 4]} scale={[6, 3, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" color="#1478d4" intensity={3.5} position={[4, 0, -1]} scale={[0.4, 5, 1]} target={[0, -0.5, 0]} />
      <Lightformer form="rect" intensity={0.5} position={[0, -1, 5]} scale={[8, 2, 1]} target={[0, 0, 0]} />
    </Environment>
  );
}
