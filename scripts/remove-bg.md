# Making the closet cut-outs

The closet hangs transparent PNGs from `public/closet/<slug>.png`. The slug is the product `id` in `data/products.ts`.

## Setup

```bash
pipx install "rembg[cli]"
```

## One image

```bash
rembg i public/products/ripen-cargo-pants/1.jpg public/closet/ripen-cargo-pants.png
```

## Every available product

```bash
for dir in public/products/*/; do
  slug=$(basename "$dir")
  rembg i "$dir/1.jpg" "public/closet/$slug.png"
done
```

## Getting a clean result

- Shoot or crop the garment flat and front-on, with the collar at the top centre.
- Trim the transparent edges so the collar touches the top of the PNG. The hanger sits on that edge.
- Use a portrait canvas of about 600 × 760 px. The closet scales each PNG to fit.
- If edges look ragged on the grey concrete backdrop, try `rembg i -a input.jpg output.png` for alpha matting.

`npm run placeholders` never overwrites an existing file, so real images are safe. To bring a placeholder back, delete the real file and run it again.
