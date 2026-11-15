# 3D Closet Rail Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the home page 2D closet rail with a three.js scene. Photo garments hang side-on from a chrome rod and spring round to face the viewer on hover.

**Architecture:**
- **Pure maths in `lib/3d/`:** layout, poses, tap logic and the fabric geometry. These are unit-tested with Node's built-in test runner.
- **React Three Fiber components in `components/closet/three/`:** the scene, garments and hangers.
- **`DigitalCloset`:** lazy-loads the scene client-only and falls back to the existing 2D `Rail` when WebGL is unavailable.

**Tech Stack:** Next 16.4 (App Router), React 19.3, TypeScript 7, `three`, `@react-three/fiber`, `@react-three/drei`, `maath` (damping), `node --test` (Node 26 strips TS types natively).

**Spec:** `docs/superpowers/specs/2026-11-14-3d-closet-rail-design.md`

## Global Constraints

- Garment textures are the existing cut-outs: `closetImage(id)` → `/rail/<id>.png` (RGBA, about 500px wide). No back photos and no generated meshes.
- Resting yaw is `SIDE_ANGLE = 70°`, one exported constant. Active yaw is `0`. A garment always turns toward the camera.
- Hanger kinds: `shoulder | hood | clip`, using the rule already in `Garment.tsx` (Denim/Pants → clip; `hooded` → hood; otherwise shoulder).
- Tone mapping is `THREE.NeutralToneMapping`. Lighting uses drei `Environment` with `Lightformer` children only. No HDRI file is fetched.
- Click or Enter on the facing garment calls the existing `onOpen(product)` that `DigitalCloset` already passes to `Rail`.
- Touch: the first tap turns a garment, and a second tap on the same garment opens it.
- `prefers-reduced-motion`: no sway, no scroll drift, and turns jump instantly.
- No WebGL → render the current 2D `Rail` unchanged. Do not delete `Rail.tsx` or `Garment.tsx`.
- `lib/3d/*.ts` imports only relative paths with `.ts` extensions (no `@/`), so `node --test` can run them.
- Do not reintroduce photo-derived garment meshes or a `/closet` route.
- Read `node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md` before using `next/dynamic`. `ssr: false` is only allowed inside a Client Component.

## Review Focus

1. **WebGL missing or context lost mid-session:** the visitor should still see a working closet (the 2D rail), not a blank box. → Task 5 test for `canUseWebGL` + context-lost handler.
2. **Keyboard and screen-reader users:** Tab reaches every garment, focusing one turns it, and Enter opens it. → Task 4 hidden button list, verified in Task 5's browser check.
3. **Touch, tapping a different garment while one is facing:** the new one should turn, not open. → Task 1 `tapAction` tests.
4. **Reduced motion:** turns are instant with no drift. → Task 1 `railOffset` test with `reduced: true`. Task 3 passes `reduced` to damping.
5. **A cut-out PNG that fails to load:** only that garment should be missing, and the rest of the rail should still render. → Task 3 wraps each garment in its own `Suspense` + error boundary.

---

### Task 1: Dependencies, test runner and rail maths

**Files:**
- Modify: `package.json` (deps + `"test": "node --test lib/3d/"`)
- Create: `lib/3d/rail.ts`
- Create: `lib/3d/rail.test.ts`
- Modify: `components/closet/Garment.tsx` (import `hangerKind` from `lib/3d/rail.ts` instead of the local copy)

**Interfaces:**
- Produces:
  - `SIDE_ANGLE: number` (radians, 70°)
  - `GARMENT_SPACING = 0.55`, `ACTIVE_SCALE = 1.06`, `NEIGHBOUR_SWING = 0.18` (radians), `ACTIVE_FORWARD = 0.35`
  - `type HangerKind = "shoulder" | "hood" | "clip"`
  - `hangerKind(p: { category: string; hooded?: boolean }): HangerKind`
  - `railPositions(count: number, spacing?: number): number[]`, centred on 0
  - `restTilt(index: number): number`. Deterministic small roll in ±0.03 rad, so the rail isn't cloned. Not random per render.
  - `type Pose = { yaw: number; roll: number; x: number; z: number; scale: number }`
  - `targetPose(index: number, activeIndex: number | null, baseX: number): Pose`
  - `railOffset(o: { progress: number; user: number; max: number; reduced: boolean }): number`
  - `tapAction(tapped: number, active: number | null): "turn" | "open"`

- [ ] **Step 1: Install deps.** `npm i three @react-three/fiber @react-three/drei maath && npm i -D @types/three`. Add the `test` script.
- [ ] **Step 2: Write failing tests** in `lib/3d/rail.test.ts` (`node:test` + `node:assert/strict`):
  - `hangerKind({category:"Pants"})==="clip"`, `({category:"Denim"})==="clip"`, `({category:"Puffers",hooded:true})==="hood"`, `({category:"Tees"})==="shoulder"`
  - `railPositions(3, 1)` deep-equals `[-1, 0, 1]`. `railPositions(0)` deep-equals `[]`.
  - `restTilt(4) === restTilt(4)`, and `Math.abs(restTilt(i)) <= 0.03` for i in 0..20
  - `targetPose(2, null, 5)`: `yaw ≈ SIDE_ANGLE`, `x === 5`, `z === 0`, `scale === 1`
  - `targetPose(2, 2, 5)`: `yaw === 0`, `z === ACTIVE_FORWARD`, `scale === ACTIVE_SCALE`
  - `targetPose(3, 2, 5).yaw > SIDE_ANGLE` and `targetPose(1, 2, 5).yaw < SIDE_ANGLE`, so neighbours swing away by `NEIGHBOUR_SWING`. Only the immediate neighbours (|Δ| = 1) swing.
  - `railOffset({progress:0.5,user:0,max:10,reduced:false}) === 4` (drift = progress × max × 0.8). Clamped to `[0, max]` with user offset. `reduced:true` ignores progress and returns the clamped `user`.
  - `tapAction(1, null)==="turn"`, `tapAction(1, 2)==="turn"`, `tapAction(2, 2)==="open"`
- [ ] **Step 3: Run** `npm test`. Expected: FAIL (module not found).
- [ ] **Step 4: Implement `lib/3d/rail.ts`.** For `restTilt`, use a sine hash such as `Math.sin(index * 12.9898) * 0.03`.
- [ ] **Step 5: Run** `npm test`. Expected: all pass. Then run `npm run typecheck`. Expected: no errors.
- [ ] **Step 6: Commit** `feat(closet): add 3D rail maths and three.js deps`

### Task 2: Fabric panel geometry

**Files:**
- Create: `lib/3d/fabric.ts`
- Create: `lib/3d/fabric.test.ts`

**Interfaces:**
- Produces: `createFabricGeometry(o: { width: number; height: number; segments?: number; shoulderArc?: number; belly?: number }): THREE.PlaneGeometry`
  - The origin is at the top-centre (the hanger attach point), and the panel hangs down −Y.
  - Each vertex is pushed in +Z (toward the front face) by: shoulder arc `shoulderArc · (1 − (2x/width)²)` weighted toward the top, plus belly `belly · sin(π·v)` at mid-height, fading toward the hem.
  - Defaults: `segments = 48`, `shoulderArc = 0.06 × width`, `belly = 0.04 × width`.
  - Recompute normals.

- [ ] **Step 1: Write failing tests:**
  - The top-centre vertex is at `(0, 0, z)` with `z > 0`.
  - The top-left corner's z is less than the top-centre's (arc).
  - The bounding box height ≈ `height`, and the width ≈ `width` (±1%).
  - No vertex has z < 0 (no lumps behind the panel).
  - The geometry is symmetric: the vertex at x and the vertex at −x in the same row have equal z.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** using `new THREE.PlaneGeometry(width, height, segments, segments)`, then `translate(0, −height/2, 0)`, then displace the positions.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(closet): add curved fabric panel geometry`

### Task 3: Hanger3D and Garment3D

**Files:**
- Create: `components/closet/three/Hanger3D.tsx`
- Create: `components/closet/three/Garment3D.tsx`

**Interfaces:**
- Consumes: `hangerKind`, `targetPose`, `restTilt` from `lib/3d/rail`; `createFabricGeometry` from `lib/3d/fabric`; `closetImage`, `Product` from `@/data/products`.
- Produces:
  - `Hanger3D({ kind }: { kind: HangerKind }): JSX`. Origin at the hook tip, which sits on the rod. Exports `HANGER_DROP: Record<HangerKind, number>`, the distance from the hook to the garment attach point: hood is lower, clip is shortest.
  - `Garment3D({ product, index, baseX, activeIndex, reduced, onHover, onLeave, onSelect }: { product: Product; index: number; baseX: number; activeIndex: number | null; reduced: boolean; onHover(i: number): void; onLeave(i: number): void; onSelect(i: number): void }): JSX`

- [ ] **Step 1: Hanger3D.**
  - Chrome hook: a `TubeGeometry` along a curve, using `meshStandardMaterial` with metalness 1 and roughness 0.25.
  - Body: a thin matte-black (roughness 0.6) curved bar for shoulder and hood. For clip, a straight bar with two small clip boxes.
  - Everything casts shadows.
- [ ] **Step 2: Garment3D.**
  - Load the texture with drei `useTexture(closetImage(product.id))` and set `colorSpace = SRGBColorSpace` and anisotropy 8.
  - Size the panel from the texture aspect: width 1.0 world unit, height = width × h/w.
  - Use `meshStandardMaterial` with `map`, `alphaTest: 0.5`, `side: DoubleSide`, roughness 0.85, metalness 0, `shadowSide: DoubleSide`.
  - Use `onBeforeCompile` to darken back faces (`gl_FrontFacing ? 1.0 : 0.55`).
  - Put a `customDepthMaterial` (`MeshDepthMaterial` with `alphaTest` + map) on the mesh so shadows follow the cut-out, not the rectangle.
- [ ] **Step 3: Pose.**
  - Each frame, damp the group toward `targetPose(index, activeIndex, baseX)` using `maath/easing` (`dampAngle` for yaw, `damp` for x/z/scale). Use a smooth time of 0.18 for the turn, or 0 when `reduced`.
  - Pivot at the hook, so the group's origin is the rod contact point.
  - When not reduced, add idle sway: roll += `0.012·sin(t·0.8 + index)`.
  - While turning, add a hem-ripple uniform driven by yaw velocity, which bends the bottom rows in the vertex shader (`onBeforeCompile`, amplitude ≤ 0.03).
  - Raise `emissiveIntensity` a touch when active, to catch the highlight.
- [ ] **Step 4: Pointer events on the mesh.**
  - `onPointerOver` → `onHover(index)`, and set the cursor to `data-cursor="view"` behaviour via `document.body.dataset.cursor`.
  - `onPointerOut` → `onLeave(index)`.
  - `onClick` → `onSelect(index)`.
  - Call `stopPropagation` in all three, so overlapping garments don't double-fire.
- [ ] **Step 5: Run** `npm run typecheck`. Expected: no errors. Then commit `feat(closet): add 3D hanger and garment`.

### Task 4: ClosetScene

**Files:**
- Create: `components/closet/three/ClosetScene.tsx` (default export, so `next/dynamic` can load it)

**Interfaces:**
- Consumes: `Garment3D`, `Hanger3D`, `railPositions`, `railOffset`, `tapAction` and the constants from Task 1; `garmentTitle` from `components/closet/Garment.tsx`; `formatPrice` from `@/lib/site`; `useReducedMotionSafe`.
- Produces: `default function ClosetScene({ products, onOpen, onContextLost }: { products: Product[]; onOpen(p: Product): void; onContextLost(): void }): JSX`

- [ ] **Step 1: Canvas.**
  - `<Canvas shadows dpr={[1, isTouch ? 1.5 : 2]} gl={{ toneMapping: NeutralToneMapping, antialias: true }} camera={{ position: [0, 0.2, 4.2], fov: 30 }}>`
  - Wrap it in a div with height `min(78svh, 760px)`, as today.
  - Listen for `webglcontextlost` on `gl.domElement` → `onContextLost()`.
- [ ] **Step 2: Set.**
  - Background colour from the site's `--background`, with dark navy fog.
  - Rod: a horizontal `CylinderGeometry` (radius 0.022) as long as the rail + 1, chrome as in Task 3, with two wall brackets.
  - A back wall plane that receives shadows, 0.9 units behind the rod.
  - Drei `ContactShadows` below the garments.
  - `<Environment resolution={256}>` with three `Lightformer`s: a large soft key top-left, a thin cool-blue rim strip right (matching `rgb(20 120 212)`), and a dim fill.
  - A `directionalLight` that casts shadows (mapSize 1024, 2048 on desktop).
- [ ] **Step 3: Garments.**
  - Map `products` to `<Suspense fallback={null}><GarmentBoundary><group position-x={xs[i]}><Hanger3D/><group position-y={-HANGER_DROP[kind]}><Garment3D/></group></group></GarmentBoundary></Suspense>`.
  - `GarmentBoundary` is a tiny class error boundary that renders `null`.
  - Put the whole rail in a group whose x = `−railOffset(...)`, damped.
- [ ] **Step 4: Interaction.**
  - Keep `activeIndex` state.
  - Hover (fine pointer) sets it, and leave clears it.
  - Garment `onSelect`: on a coarse pointer use `tapAction`, where "turn" sets active and "open" calls `onOpen`. On a fine pointer, open straight away.
  - Drag or swipe on the canvas changes `user` offset. Ignore clicks after a drag of more than 5px, as `Rail` does.
  - Page scroll progress comes from a GSAP `ScrollTrigger` on the wrapper, as in `Rail.tsx`.
  - Camera parallax: damp the camera x/y toward `pointer × 0.15`. Skip it when reduced.
- [ ] **Step 5: Accessibility.**
  - Outside `<Canvas>`, render a visually hidden `<ul aria-label="Garments on the rail. Use the arrow keys to move between them.">` with one `<button>` per product. The label is `` `${garmentTitle(p)}, ${p.sold ? "Sold" : formatPrice(p.price)}. Open details` ``.
  - Use roving tabindex.
  - Focus sets `activeIndex` and pans `user` offset to bring that garment to the centre.
  - ArrowLeft/Right move focus, and Enter/Space call `onOpen`.
  - Visible focus is the turned garment, plus a glow ring label under the canvas showing the title.
- [ ] **Step 6: Run** `npm run typecheck`. Expected: no errors. Then commit `feat(closet): add three.js closet scene`.

### Task 5: Wire into DigitalCloset with fallback

**Files:**
- Create: `lib/3d/webgl.ts` + `lib/3d/webgl.test.ts`
- Modify: `components/closet/DigitalCloset.tsx`

**Interfaces:**
- Produces: `canUseWebGL(createCanvas: () => { getContext(t: string): unknown } | null): boolean`. Returns true only if `getContext("webgl2")` returns something non-null. It takes a factory so it's testable without a DOM.

- [ ] **Step 1: Write failing tests:**
  - A factory returning `{getContext: () => ({})}` → true.
  - `{getContext: () => null}` → false.
  - A factory that throws → false.
  - `() => null` → false.
- [ ] **Step 2: Run** `npm test` → FAIL. Then implement, and run `npm test` → PASS.
- [ ] **Step 3: DigitalCloset.**
  - `const ClosetScene = dynamic(() => import("./three/ClosetScene"), { ssr: false, loading: () => <RailPlaceholder/> })`.
  - Keep `mode` state: `"pending" | "3d" | "2d"`.
  - On mount, `canUseWebGL(() => document.createElement("canvas"))` picks the mode.
  - Mount the scene only once `useInView(sectionRef, { once: true, margin: "400px" })` is true.
  - `onContextLost` → `"2d"`.
  - `"2d"` renders the existing `<Rail>` with the same `onOpen`.
  - `RailPlaceholder` is an empty div with the same height, so the layout doesn't jump.
- [ ] **Step 4: Verify.**
  - Run `npm test`, `npm run typecheck` and `npm run build`. Expected: all pass.
  - Then `npm run dev`, and in the browser check:
    - Garments hang side-on at 70°.
    - Hover turns one to face you smoothly while its neighbours swing aside.
    - Click opens the sheet.
    - Tab/Enter work.
    - Mobile emulation: tap-tap and swipe work.
    - With reduced motion emulated, there's no drift and turns are instant.
    - Forcing `canUseWebGL` false shows the 2D rail.
  - Check the console for errors.
- [ ] **Step 5: Commit** `feat(closet): render 3D closet with 2D fallback`

### Task 6: Look pass with the user

- [ ] **Step 1:** Screenshot desktop and mobile, then share them with the user.
- [ ] **Step 2:** Tune `SIDE_ANGLE`, light intensities, the rim colour, `ACTIVE_SCALE` and the shoulder arc and belly. These are constants only, with no structural changes.
- [ ] **Step 3:** Run `npm test && npm run typecheck && npm run build`, then commit `style(closet): tune 3D closet look`.
