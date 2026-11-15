# 3D digital closet: implementation plan

## What exists today

| Area | State |
|---|---|
| Framework | Next.js 16.4 App Router, React 19.3, TypeScript, Tailwind 4 |
| Motion | GSAP, Lenis, Framer Motion |
| Closet | 2D rail on the home page (`components/closet/Rail.tsx`, `Garment.tsx`). No closet route. |
| Garment assets | 30 Instagram post folders in `public/closet`, each with front, back and close-ups. No 3D files. |
| Supabase, auth, storage | None in the repo. No env files. |
| Tests and lint | No test suite and no lint config. Only `npm run typecheck` and `npm run build`. |

## Decisions

- The 3D closet is a new route, `/closet`. The home page rail stays as it is.
- 3D code lives in `components/closet` and `lib/3d`, using the suggested file names. New libraries: `three`, `@react-three/fiber`, `@react-three/drei`.
- Lighting uses drei light formers, so the scene has no runtime download of an HDRI.
- Tone mapping is Khronos Neutral, the mode built to keep product colours accurate.

## Sample models (Phase A)

Every piece has a real front and back photo, so `scripts/3d/build_sample_garments.py` builds a closed mesh for each one:

1. Cut out the front and back photos.
2. Grid the silhouette and inflate it by distance from the edge, by garment category.
3. Displace the surface with large folds taken from the photo's shading.
4. Curve the body, ripple the hem and fold hoods back.
5. Texture each side with its own photo, and add a normal map for fine fabric detail.
6. Export GLB, with the hanger attachment point at the origin.

These are real 3D meshes but their shape is an estimate. They are demo assets and are not the image-to-3D reconstruction in Phase E.

## Phases

| Phase | Scope | Needs |
|---|---|---|
| A | Wardrobe, rail, hangers, sample GLBs | Nothing external |
| B | Side-on camera tuning, positioning config, idle and hover animation | Phase A |
| C | Selection, frontal inspection, rotate and zoom, details panel | Phase B |
| D | Upload flow, `closet_items`, RLS, storage buckets | A Supabase project and a product decision (below) |
| E | Provider interface, background jobs, GLB validation and optimisation | Provider API key, and D |
| F | Draco or Meshopt, LOD, shared resources, mobile fallback, error handling | Phases A to E |

## Open before Phase D

1. **Whose closet is it?** This brief describes a signed-in user's private wardrobe (`user_id`, RLS per user). The site so far is one store's public catalogue. Both can use this scene, but the schema, auth and upload flow differ.
2. **Supabase project.** The account is at its project limit, and no local Supabase is possible without Docker.
3. **Provider.** Meshy and Tripo need comparing on current pricing, terms and test output when Phase E starts. Where a provider accepts several views, send front and back photos together.
