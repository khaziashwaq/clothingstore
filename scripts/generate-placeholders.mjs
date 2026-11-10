// Creates neutral stand-ins for any product, closet or hero image that does not
// exist yet. Existing files are never overwritten, so real photos are safe.
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { products } from "../data/products.ts";

const root = path.resolve(import.meta.dirname, "../public");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function wrap(text, max) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    if ((line + " " + word).trim().length > max) {
      lines.push(line);
      line = word;
    } else line = (line + " " + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}

const baffles = (ys, x1, x2, stroke) =>
  ys.map((y) => `<path d="M${x1} ${y} Q300 ${y + 16} ${x2} ${y}" fill="none" stroke="${stroke}" stroke-width="3"/>`).join("");

const TEE = "M215 20 Q300 66 385 20 L470 60 L560 210 L480 256 L440 190 L440 610 L160 610 L160 190 L120 256 L40 210 L130 60 Z";
const LONG = "M215 20 Q300 66 385 20 L470 60 L560 690 L490 702 L440 240 L440 740 L160 740 L160 240 L110 702 L40 690 L130 60 Z";
const JACKET = "M205 20 Q300 60 395 20 L490 60 L575 640 L490 656 L450 250 L450 660 L150 660 L150 250 L110 656 L25 640 L110 60 Z";
const PUFFER = "M195 24 Q300 70 405 24 L510 70 Q590 340 585 620 L490 640 L465 280 L470 640 Q300 668 130 640 L135 280 L110 640 L15 620 Q10 340 90 70 Z";
const PANTS = "M180 16 L420 16 L470 740 L335 740 L300 230 L265 740 L130 740 Z";

function shape(category) {
  switch (category) {
    case "Puffers":
      return { d: PUFFER, extra: (s) => baffles([150, 240, 330, 420, 510, 590], 135, 465, s) };
    case "Jackets":
      return { d: JACKET, extra: (s) => `<path d="M300 44 L300 660" stroke="${s}" stroke-width="3"/>` };
    case "Knits":
      return { d: LONG, extra: (s) => baffles([200, 300, 400, 500, 600], 160, 440, s) };
    case "Pants":
    case "Denim":
      return { d: PANTS, extra: (s) => `<path d="M178 60 L422 60" stroke="${s}" stroke-width="3"/>` };
    default:
      return { d: TEE, extra: () => "" };
  }
}

function isLight(hex) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 140;
}

function garment(product, { labelled }) {
  const tint = product.tint ?? "#888888";
  const light = isLight(tint);
  const ink = light ? "#0a0a0b" : "#f2f2f0";
  const seam = light ? "rgba(0,0,0,.22)" : "rgba(255,255,255,.2)";
  const { d, extra } = shape(product.category);
  const label = labelled
    ? wrap(product.brand, 18)
        .map((l, i) => `<text x="300" y="${310 + i * 32}" text-anchor="middle" font-family="Helvetica, Arial" font-weight="700" font-size="26" fill="${ink}">${esc(l)}</text>`)
        .join("")
    : "";
  const gid = `g-${product.id}`;
  return `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tint}"/><stop offset="1" stop-color="${tint}" stop-opacity=".82"/></linearGradient></defs>
  <path d="${d}" fill="${tint}"/><path d="${d}" fill="url(#${gid})"/>${extra(seam)}${label}`;
}

const save = async (file, svg, encode) => {
  const out = path.join(root, file);
  if (existsSync(out)) return false;
  mkdirSync(path.dirname(out), { recursive: true });
  await encode(sharp(Buffer.from(svg))).toFile(out);
  return true;
};

const concrete = `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3"/><feColorMatrix values="0 0 0 0 .4 0 0 0 0 .4 0 0 0 0 .4 0 0 0 .22 0"/></filter>
  <rect width="1000" height="1250" fill="#c9c9c7"/><rect width="1000" height="1250" filter="url(#n)"/>`;

let made = 0;
for (const product of products) {
  for (const [n, view] of [[1, "Front"], [2, "Detail"]]) {
    const lines = wrap(`${product.brand} ${product.name}`, 34);
    const scale = n === 1 ? 1 : 1.9;
    const y = n === 1 ? 180 : -40;
    const x = 500 - 300 * scale;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1250" viewBox="0 0 1000 1250">${concrete}
      <g transform="translate(${x} ${y}) scale(${scale})">${garment(product, { labelled: false })}</g>
      <rect y="950" width="1000" height="300" fill="#c9c9c7" opacity=".82"/>
      ${lines.map((l, i) => `<text x="500" y="${1020 + i * 42}" text-anchor="middle" font-family="Helvetica, Arial" font-weight="700" font-size="32" fill="#141416">${esc(l)}</text>`).join("")}
      <text x="500" y="${1020 + lines.length * 42}" text-anchor="middle" font-family="Menlo, monospace" font-size="20" fill="#55555a">Placeholder photo, ${view}</text></svg>`;
    if (await save(`products/${product.id}/${n}.jpg`, svg, (s) => s.jpeg({ quality: 78 }))) made++;
  }
  if (!product.sold) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="760" viewBox="0 0 600 760">${garment(product, { labelled: true })}</svg>`;
    if (await save(`closet/${product.id}.png`, svg, (s) => s.png())) made++;
  }
}

const hero = `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1500" viewBox="0 0 2400 1500">
<defs>
  <radialGradient id="glow" cx=".62" cy=".36" r=".62"><stop offset="0" stop-color="#3ba0ff"/><stop offset=".42" stop-color="#1478d4" stop-opacity=".75"/><stop offset="1" stop-color="#0a0a0b" stop-opacity="0"/></radialGradient>
  <linearGradient id="fig" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#2d7fd0"/><stop offset=".16" stop-color="#0f2740"/><stop offset=".6" stop-color="#07090c"/></linearGradient>
  <filter id="soft"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .08 0"/></filter>
</defs>
<rect width="2400" height="1500" fill="#0a0a0b"/><rect width="2400" height="1500" fill="url(#glow)"/>
<g fill="url(#fig)" filter="url(#soft)">
  <ellipse cx="1260" cy="500" rx="205" ry="262"/>
  <path d="M1140 700 L1380 700 L1400 880 Q1800 930 1900 1500 L620 1500 Q720 930 1120 880 Z"/>
</g>
<rect width="2400" height="1500" filter="url(#g)"/></svg>`;
if (await save("brand/hero.jpg", hero, (s) => s.jpeg({ quality: 82 }))) made++;

console.log(`Created ${made} placeholder image(s).`);
