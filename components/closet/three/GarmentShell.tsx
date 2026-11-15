"use client";

import { useTexture } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { damp } from "maath/easing";
import { useEffect, useMemo, useRef } from "react";
import {
  DoubleSide,
  MeshDepthMaterial,
  RGBADepthPacking,
  SRGBColorSpace,
  Vector2,
  type Group,
  type MeshPhysicalMaterial,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { closetBackImage, closetImage, type Product } from "@/data/products";
import { createFabricGeometry, createGarmentForm, createRimGeometry, garmentTypeFor } from "@/lib/3d/fabric";
import { fabricNormalMap } from "./fabricNormal";
import { averageColour, readOutline } from "./shellOutline";

/** Every garment is one world unit wide; its height follows the photo. */
export const GARMENT_WIDTH = 1;
/** Half the width the shoulders round over, as a share of garment width. */
const SHOULDER_HALF = 0.28;
/** Columns across each sheet; rows follow the photo's shape. */
const SEGMENTS = 96;
const MAX_RIPPLE = 0.03;
/** Weave tiles across one garment width. */
const WEAVE_REPEAT = 3;
const NORMAL_SCALE = new Vector2(0.35, 0.35);
/** The rolled edge sits in its own shadow: a little darker than the fabric beside it. */
const RIM_SHADE = 0.82;
/** Cut-outs have a dark fringe from background removal; cutting a little inside trims it. */
const ALPHA_CUT = 0.6;

/** Fabric: matte, with a soft sheen in the garment's own colour. No clearcoat. */
const FABRIC = { roughness: 0.9, metalness: 0, sheen: 0.4, sheenRoughness: 0.8 } as const;

export type ShellHandlers = {
  onPointerOver?: (event: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (event: ThreeEvent<PointerEvent>) => void;
  onClick?: (event: ThreeEvent<MouseEvent>) => void;
};

type GarmentShellProps = {
  product: Product;
  /** Catches a little extra light, for the garment facing the viewer. */
  highlight: boolean;
  reduced: boolean;
  shadows?: boolean;
  handlers?: ShellHandlers;
};

/** A stable number per garment, so its drape folds differ from its neighbours'. */
const seedFor = (id: string) => {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return (Math.abs(hash) % 1000) / 159;
};

/**
 * One floating garment. The front photo is the front face, the mirrored back photo
 * the back face, and a rolled rim in the garment's edge colour closes them. Its
 * origin is the garment's centre; the parent group poses it, and the hem ripples
 * as that group turns.
 */
export function GarmentShell({ product, highlight, reduced, shadows = true, handlers }: GarmentShellProps) {
  const root = useRef<Group>(null);
  const material = useRef<MeshPhysicalMaterial>(null);
  const type = garmentTypeFor(product);

  const [texture, backTexture] = useTexture([closetImage(product.id), closetBackImage(product.id)]) as [
    Texture,
    Texture,
  ];
  useEffect(() => {
    for (const map of [texture, backTexture]) {
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 8;
      map.needsUpdate = true;
    }
  }, [texture, backTexture]);

  const normalMap = useMemo(() => {
    const map = fabricNormalMap();
    map?.repeat.set(WEAVE_REPEAT, WEAVE_REPEAT);
    return map;
  }, []);

  const image = texture.image as HTMLImageElement;
  const backImage = backTexture.image as HTMLImageElement;
  const height = (GARMENT_WIDTH * image.height) / image.width;
  const backHeight = (GARMENT_WIDTH * backImage.height) / backImage.width;

  // The back photo is seen from behind, so it's mirrored, and stretched to the front's height.
  useEffect(() => {
    const k = height / backHeight;
    backTexture.repeat.set(-1, k);
    backTexture.offset.set(1, 1 - k);
    backTexture.needsUpdate = true;
  }, [backTexture, height, backHeight]);

  const { front, back, rim, outline } = useMemo(() => {
    const outline = readOutline(image, GARMENT_WIDTH, height);
    const form = createGarmentForm({
      type,
      width: GARMENT_WIDTH,
      height,
      hangerHalf: SHOULDER_HALF * GARMENT_WIDTH,
      seed: seedFor(product.id),
    });
    const sheet = {
      form,
      segments: SEGMENTS,
      segmentsY: Math.round(SEGMENTS * (height / GARMENT_WIDTH)),
      distanceAt: outline?.distanceAt,
    };
    return {
      outline,
      front: createFabricGeometry({ ...sheet, side: "front" }),
      back: createFabricGeometry({ ...sheet, side: "back" }),
      rim: outline ? createRimGeometry(form, outline.loops) : null,
    };
  }, [image, height, type, product.id]);
  useEffect(
    () => () => {
      front.dispose();
      back.dispose();
      rim?.dispose();
    },
    [front, back, rim],
  );

  const colours = useMemo(() => {
    const body = outline?.body ?? averageColour(image);
    const edge = (outline?.edge ?? body).clone().multiplyScalar(RIM_SHADE);
    return { body, edge };
  }, [outline, image]);

  // Shadows follow the cut-out, not the rectangle around it.
  const depthMaterial = useMemo(
    () => new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: texture, alphaTest: ALPHA_CUT }),
    [texture],
  );
  useEffect(() => () => depthMaterial.dispose(), [depthMaterial]);

  // Shared with the shaders: the hem ripples while turning.
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRipple: { value: 0 },
      uHeight: { value: height },
      uMask: { value: texture },
      uFill: { value: averageColour(backImage) },
    }),
    [height, texture, backImage],
  );
  const onBeforeCompile = useMemo(() => withRipple(uniforms), [uniforms]);
  // The back is cut to the front's outline, so the faces and rim always close up.
  // Where the back photo's own outline falls short, its average colour fills in.
  const onBeforeCompileBack = useMemo(
    () => (shader: WebGLProgramParametersWithUniforms) => {
      withRipple(uniforms)(shader);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vMaskUv;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\nvMaskUv = uv;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec2 vMaskUv;\nuniform sampler2D uMask;\nuniform vec3 uFill;",
        )
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          if (texture2D(uMask, vMaskUv).a < ${ALPHA_CUT.toFixed(2)}) discard;
          if (sampledDiffuseColor.a < 0.5) diffuseColor.rgb = uFill;
          diffuseColor.a = 1.0;`,
        );
    },
    [uniforms],
  );

  const lastYaw = useRef<number | null>(null);
  useFrame((state, delta) => {
    const turn = root.current?.parent;
    if (!turn) return;
    // The hem ripples in proportion to how fast the garment is turning.
    const yaw = turn.rotation.y;
    const speed = lastYaw.current === null || delta === 0 ? 0 : Math.abs(yaw - lastYaw.current) / delta;
    lastYaw.current = yaw;
    uniforms.uTime.value = state.clock.elapsedTime;
    const ripple = reduced ? 0 : Math.min(MAX_RIPPLE, speed * 0.006);
    uniforms.uRipple.value += (ripple - uniforms.uRipple.value) * Math.min(1, delta * 6);
    if (material.current) damp(material.current, "emissiveIntensity", highlight ? 0.12 : 0, 0.25, delta);
  });

  const fabric = {
    ...FABRIC,
    sheenColor: colours.body,
    normalMap: normalMap ?? undefined,
    normalScale: NORMAL_SCALE,
  };

  return (
    <group ref={root}>
      {/* Sheets hang from their top edge; lift them so the garment is centred on the origin. */}
      <group position={[0, height / 2, 0]}>
        <mesh geometry={front} castShadow={shadows} receiveShadow={shadows} customDepthMaterial={depthMaterial} {...handlers}>
          <meshPhysicalMaterial
            ref={material}
            {...fabric}
            map={texture}
            alphaTest={ALPHA_CUT}
            emissive="#ffffff"
            emissiveMap={texture}
            emissiveIntensity={0}
            onBeforeCompile={onBeforeCompile}
          />
        </mesh>
        <mesh geometry={back} castShadow={shadows} receiveShadow={shadows} customDepthMaterial={depthMaterial} {...handlers}>
          <meshPhysicalMaterial {...fabric} map={backTexture} onBeforeCompile={onBeforeCompileBack} />
        </mesh>
        {rim && (
          <mesh geometry={rim} castShadow={shadows} receiveShadow={shadows} {...handlers}>
            <meshPhysicalMaterial
              {...fabric}
              color={colours.edge}
              sheenColor={colours.edge}
              sheen={0.25}
              side={DoubleSide}
              onBeforeCompile={onBeforeCompile}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

type Uniforms = { uTime: { value: number }; uRipple: { value: number }; uHeight: { value: number } };

/** Adds the turning ripple to a material: the hem sways more than the shoulders. */
const withRipple = (uniforms: Uniforms) => (shader: WebGLProgramParametersWithUniforms) => {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace(
      "#include <common>",
      "#include <common>\nuniform float uTime;\nuniform float uRipple;\nuniform float uHeight;",
    )
    .replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float down = clamp(-position.y / uHeight, 0.0, 1.0);
      transformed.z += uRipple * down * down * sin(position.x * 9.0 + uTime * 7.0);`,
    );
};
