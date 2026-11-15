# 3D closet rail (three.js): design

Date: 2026-11-14
Status: awaiting approval

## Intent

The home page Digital Closet becomes a real three.js scene. Garments hang **side-on** from a metal rod on their hangers, the way a packed rail looks in a shop. When you hover a garment, it **turns neatly on its hook to face you** and looks beautiful. The aim is a closet that feels physical and premium, not "3D for the sake of it."

## Goals

- A real 3D rail: a chrome rod, 3D hangers, studio lighting and soft shadows.
- Garments that always look exactly like the real product photos.
- Hover turns a garment square-on with a soft spring and lets it settle. Moving away turns it back side-on.
- Click opens the existing product sheet, the same as today.

## Non-goals

- Real 3D garment shapes (AI image-to-3D or generated meshes). That's approach B, which was not chosen.
- A separate `/closet` page. This replaces the earlier plan in `docs/3d-closet-plan.md`.
- Uploads, Supabase or user closets.

## Anti-goals (a failure even if it works)

- Lumpy, puffed-out or plasticky clothes. That's why the last 3D attempt was removed.
- Anything that makes the real photos look less real: colour shifts, harsh specular shine, blur.
- A slow or janky page, especially on phones.

## Approaches considered

| | Approach | Trade-off | Outcome |
|---|---|---|---|
| A | Photo fabric panels in a real 3D scene | Photoreal and low risk. Side-on, each garment reads as a slim profile rather than a full body. | **Chosen by the user** |
| B | AI image-to-3D garments (Higgsfield / Meshy / Tripo) | Real volume, but costs credits, quality varies, and it risks the same "fake" look | Not chosen |
| C | Photo projected onto a shaped body shell | This is close to what failed before | Dropped |

## Design

**Scene.** React Three Fiber, with `three`, `@react-three/fiber` and `@react-three/drei`. It's a horizontal rail across the section: a brushed-chrome rod held by two wall brackets, against a dark backdrop that matches the site's blue-glow palette. Lighting is a soft key light, a rim light and drei `Lightformer` reflections, so no HDRI needs downloading. Tone mapping is Khronos Neutral, to keep product colours accurate. A contact shadow sits under the rail, and soft shadows fall onto the back wall.

**Garments.** Each garment is a finely subdivided plane textured with its existing cut-out PNG (`public/rail/<id>.png`, through `closetImage`). Transparent pixels are cut away with alpha. A vertex shader bends the plane into a gentle fabric curve: a shoulder arc at the top, slight belly, softer at the hem. It also adds a faint sway and a hem ripple while the garment turns. The panel shows the same photo on both sides, darkened on the inside. A garment always turns toward the viewer, so its back is never seen and no back photos are needed.

**Hangers.** These are 3D models: a chrome hook on a slim wooden or black body. They come in the same three styles the 2D rail already uses: `shoulder`, `hood` (sits lower) and `clip` for pants and denim. Each garment hangs from its hanger's attach point.

**Pose and motion.**
- Resting pose is turned about 70° from the camera, with the angle as one tunable constant. Each garment gets a tiny random tilt so the rail looks natural, not cloned.
- On hover, the garment rotates to 0° on a spring (react-spring or a damped lerp), comes forward slightly, scales up a little, and catches a highlight. Its neighbours swing aside a touch.
- The rail drifts sideways with page scroll and drag, like today's rail. Camera parallax follows the pointer gently.
- Clicking the garment that faces you opens the product `Sheet`.

**Mobile and touch.** The first tap turns a garment to face you, and a second tap opens it. Swiping moves the rail. Rendering on phones is reduced: lower device pixel ratio and cheaper shadows.

**Accessibility and fallback.**
- An accessible, visually hidden list of buttons, one per garment, stays in the DOM for keyboard and screen-reader users. Focusing a button turns that garment, and Enter opens it.
- With `prefers-reduced-motion`, there's no sway or drift and turns are instant.
- If WebGL isn't available, the current 2D `Rail` renders instead. That's why `Rail.tsx` and `Garment.tsx` stay.

**Loading.** The canvas is loaded client-only with `next/dynamic` (`ssr: false`) and only once the section is near the viewport. A placeholder holds the space so the layout doesn't jump.

## Files (builder's call within these)

- `components/closet/three/ClosetScene.tsx`: canvas, lights, camera, rail
- `components/closet/three/Garment3D.tsx`: fabric panel, shader and pose spring
- `components/closet/three/Hanger3D.tsx`
- `components/closet/DigitalCloset.tsx`: switches between the 3D scene and the 2D fallback

## Open risks

- An earlier hard edge-on angle (66°, with vector wood) was rejected as "very artificial." Real lighting and curvature should fix that, but the side angle stays a single constant so it can be tuned by eye.
- The cut-outs are about 500px wide. They're fine at rail size but could look soft when a garment faces you up close, so the hover scale stays modest.

## Verification

`npm run typecheck`, `npm run build`, then check by eye in the browser on desktop and in mobile emulation.
