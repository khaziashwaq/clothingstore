# Making the closet cut-outs

The closet hangs transparent PNGs from `public/rail/<slug>.png`. The slug is the product `id` in `data/products.ts`.

## Setup

```bash
pipx install "rembg[cli]"
```

## One image

```bash
rembg i public/closet/<post-folder>/01.jpg public/rail/ripen-cargo-pants.png
```

## Getting a clean result

- Shoot or crop the garment flat and front-on, with the collar at the top centre.
- Trim the transparent edges so the collar touches the top of the PNG. The hanger sits on that edge.
- Use a portrait canvas of about 600 × 760 px. The closet scales each PNG to fit.
- If edges look ragged on the grey concrete backdrop, try `rembg i -a input.jpg output.png` for alpha matting.


## Backs (for the 3D closet)

The 3D closet gives each garment depth by closing its front cut-out against a back cut-out. The back is photo `02.jpg` in each post folder, saved to `public/rail-back/<slug>.png`:

```bash
rembg i -a public/closet/<post-folder>/02.jpg back.png   # drop -a if the edges come out jagged
```

Trim the transparent edges, then resize it to the **same width** as the front PNG in `public/rail/`. Don't mirror it; the scene does that.
