"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Group } from "three";
import type { Product } from "@/data/products";
import { GALLERY_PUSH, bob, restYaw, type Slot } from "@/lib/3d/gallery";
import { ACTIVE_FORWARD, ACTIVE_SCALE, DEBUG_SIDE_ANGLE, restTilt, slideOffset } from "@/lib/3d/rail";
import { createSpring, snapSpring, stepSpring } from "@/lib/3d/spring";
import { GarmentShell } from "./GarmentShell";

export { GARMENT_WIDTH } from "./GarmentShell";

/** A floating garment rocks like something loosely held: softer and bouncier than the main springs. */
const SWAY = { stiffness: 30, damping: 2.4 } as const;
/** How hard a sideways shove sets a garment rocking. */
const BUMP = 0.006;
const MAX_ROLL = 0.14;

type Garment3DProps = {
  product: Product;
  index: number;
  slot: Slot;
  activeIndex: number | null;
  reduced: boolean;
  /** Hidden while the garment is out in the detail view. */
  hidden: boolean;
  /** Debug: every garment exactly side-on, to check thickness. */
  sideView: boolean;
  register: (index: number, group: Group | null) => void;
  onHover: (index: number) => void;
  onLeave: (index: number) => void;
  onSelect: (index: number) => void;
};

export function Garment3D({
  product,
  index,
  slot,
  activeIndex,
  reduced,
  hidden,
  sideView,
  register,
  onHover,
  onLeave,
  onSelect,
}: Garment3DProps) {
  const group = useRef<Group>(null);
  const springs = useMemo(
    () => ({
      x: createSpring(slot.x),
      y: createSpring(slot.y),
      z: createSpring(slot.z),
      yaw: createSpring(slot.yaw),
      scale: createSpring(1),
      roll: createSpring(restTilt(index)),
    }),
    // Springs keep their state across renders; only a new garment resets them.
    [],
  );

  useEffect(() => {
    register(index, group.current);
    return () => register(index, null);
  }, [index, register]);

  useFrame((state, delta) => {
    const node = group.current;
    if (!node) return;
    const time = reduced ? 0 : state.clock.elapsedTime;
    const active = activeIndex === index;

    // The facing garment comes forward, level with the row, and faces the camera;
    // the rest float at their own height and depth, drifting slowly round.
    const target = {
      x: slot.x + slideOffset(index, activeIndex, GALLERY_PUSH),
      y: active ? 0 : slot.y + bob(slot, time),
      z: active ? Math.max(0, slot.z) + ACTIVE_FORWARD : slot.z,
      yaw: active ? 0 : restYaw(slot, time),
      scale: active ? ACTIVE_SCALE : 1,
      roll: active ? 0 : restTilt(index),
    };
    if (sideView) target.yaw = DEBUG_SIDE_ANGLE;
    // Turned relative to the line of sight, so "facing" and "side-on" read true anywhere in view.
    if (sideView || active) {
      const worldX = (node.parent?.position.x ?? 0) + node.position.x;
      const camera = state.camera.position;
      target.yaw += Math.atan2(camera.x - worldX, camera.z - node.position.z);
    }

    if (reduced) {
      snapSpring(springs.x, target.x);
      snapSpring(springs.y, target.y);
      snapSpring(springs.z, target.z);
      snapSpring(springs.yaw, target.yaw);
      snapSpring(springs.scale, target.scale);
      snapSpring(springs.roll, target.roll);
    } else {
      stepSpring(springs.x, target.x, delta);
      stepSpring(springs.y, target.y, delta);
      stepSpring(springs.z, target.z, delta);
      stepSpring(springs.yaw, target.yaw, delta);
      stepSpring(springs.scale, target.scale, delta);
      // A shove sideways sets the garment rocking the other way.
      springs.roll.v -= springs.x.a * BUMP * delta * 60;
      stepSpring(springs.roll, target.roll, delta, SWAY.stiffness, SWAY.damping);
      springs.roll.x = Math.max(-MAX_ROLL, Math.min(MAX_ROLL, springs.roll.x));
    }

    node.position.set(springs.x.x, springs.y.x, springs.z.x);
    node.rotation.set(0, springs.yaw.x, springs.roll.x);
    node.scale.setScalar(springs.scale.x);
  });

  const handlers = {
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      onHover(index);
    },
    onPointerOut: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      onLeave(index);
    },
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      onSelect(index);
    },
  };

  return (
    // ZYX: turn first, then rock along the row.
    <group
      ref={group}
      position={[slot.x, slot.y, slot.z]}
      rotation={[0, slot.yaw, restTilt(index), "ZYX"]}
      visible={!hidden}
    >
      <GarmentShell product={product} highlight={activeIndex === index} reduced={reduced} handlers={handlers} />
    </group>
  );
}
