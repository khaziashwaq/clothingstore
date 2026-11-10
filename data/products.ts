export const CATEGORIES = [
  "Puffers",
  "Jackets",
  "Tees",
  "Knits",
  "Jerseys",
  "Denim",
  "Pants",
] as const;

export type Category = (typeof CATEGORIES)[number];

/** All values are in inches. Only measurements the store has published are set. */
export type Measurements = {
  pitToPit?: number;
  chest?: number;
  length?: number;
  waist?: number;
  thighs?: number;
  legOpening?: number;
};

export type Product = {
  id: string;
  brand: string;
  name: string;
  /** Shorter wording for the closet label. Falls back to `name`. */
  shortName?: string;
  category: Category;
  price: number | null;
  sold: boolean;
  soldVia?: "pre-booking";
  measurements: Measurements;
  size: string;
  fit: string | null;
  notes: string;
  images: string[];
  /** Placeholder garment tint, used only by scripts/generate-placeholders.mjs. */
  tint?: string;
};

type Seed = Omit<Product, "images" | "sold" | "price" | "notes" | "measurements"> & {
  price?: number;
  soldVia?: "pre-booking";
  sold?: boolean;
  notes?: string;
  measurements?: Measurements;
};

const product = (seed: Seed): Product => ({
  ...seed,
  price: seed.price ?? null,
  sold: seed.sold ?? false,
  notes: seed.notes ?? "",
  measurements: seed.measurements ?? {},
  images: [`/products/${seed.id}/1.jpg`, `/products/${seed.id}/2.jpg`],
});

export const products: Product[] = [
  product({
    id: "acne-studios-sprayed-1996-logo-tee",
    brand: "Acne Studios",
    name: "Sprayed 1996 Logo T-Shirt",
    shortName: "Sprayed 1996 Logo Tee",
    category: "Tees",
    price: 5500,
    size: "Fits M",
    fit: "Relaxed",
    notes: "Cornflower blue.",
    measurements: { chest: 46, length: 27.5 },
    tint: "#7f9fe0",
  }),
  product({
    id: "the-north-face-700-fill-down-puffer",
    brand: "The North Face",
    name: "700-Fill Pertex Quantum Down Puffer",
    shortName: "700-Fill Down Puffer",
    category: "Puffers",
    price: 4500,
    size: "Fits S",
    fit: "Regular",
    measurements: { pitToPit: 20, length: 24.5 },
    tint: "#3a3d42",
  }),
  product({
    id: "bering-blouson-moto-femme-jacket",
    brand: "Bering",
    name: "Blouson Moto Bering Femme Riding Jacket",
    shortName: "Blouson Moto Femme",
    category: "Jackets",
    price: 4500,
    size: "Fits S",
    fit: "Regular Cropped",
    measurements: { pitToPit: 20.5, length: 23.5 },
    tint: "#55585c",
  }),
  product({
    id: "stussy-world-tour-polo-ls",
    brand: "Stüssy",
    name: "World Tour Polo Long Sleeve T-Shirt",
    shortName: "World Tour Polo L/S",
    category: "Tees",
    price: 4300,
    size: "Fits S/M",
    fit: "Regular",
    measurements: { chest: 46, length: 26.5 },
    tint: "#d8d8d4",
  }),
  product({
    id: "adidas-ac-milan-1998-99-home-jersey",
    brand: "Adidas",
    name: "Vintage AC Milan 1998–99 Home Jersey",
    shortName: "AC Milan 1998–99 Home",
    category: "Jerseys",
    price: 2600,
    size: "Fits S",
    fit: "Regular",
    measurements: { chest: 40, length: 28 },
    tint: "#2b2c30",
  }),
  product({
    id: "ripen-cargo-pants",
    brand: "Ripen",
    name: "Cargo Pants",
    category: "Pants",
    price: 1350,
    size: 'Waist 26"',
    fit: "Relaxed",
    measurements: { waist: 26, length: 43 },
    tint: "#6c6e6a",
  }),
  product({
    id: "nice-ghost-club-hooded-puffer",
    brand: "Nice Ghost Club",
    name: "Hooded Puffer Jacket",
    category: "Puffers",
    price: 4500,
    size: "Fits M/L",
    fit: "Regular",
    measurements: { pitToPit: 27, length: 26.5 },
    tint: "#b9bcc0",
  }),
  product({
    id: "jack-wolfskin-hardshell-jacket",
    brand: "Jack Wolfskin",
    name: "Hardshell Jacket",
    category: "Jackets",
    price: 3500,
    size: "Fits S",
    fit: "Regular",
    notes: "Minor fading.",
    measurements: { pitToPit: 24, length: 26 },
    tint: "#4a5560",
  }),
  product({
    id: "zavanas-bomber-jacket",
    brand: "Zavanas",
    name: "Bomber Jacket",
    category: "Jackets",
    price: 3500,
    size: "Fits L",
    fit: "Relaxed",
    measurements: { pitToPit: 29.5, length: 27.5 },
    tint: "#26282c",
  }),
  product({
    id: "s-bin-jeans",
    brand: "S-BIN",
    name: "Jeans",
    category: "Denim",
    price: 1450,
    size: 'Waist 26"',
    fit: "Barrel Fit",
    measurements: { waist: 26, length: 39 },
    tint: "#50688a",
  }),
  product({
    id: "saint-michael-going-ls-tee",
    brand: "SAINT Michael",
    name: "“Going” Long-Sleeve Tee",
    category: "Tees",
    price: 6000,
    size: "Fits M",
    fit: "Regular",
    measurements: { chest: 46, length: 29 },
    tint: "#e4e4e0",
  }),
  product({
    id: "black-yak-extreme-peak-down-puffer",
    brand: "Black Yak",
    name: "Extreme Peak Down Puffer",
    category: "Puffers",
    sold: true,
    soldVia: "pre-booking",
    size: "Fits M/L",
    fit: null,
    tint: "#303236",
  }),
  product({
    id: "the-north-face-nuptse-on-ball-jacket",
    brand: "The North Face",
    name: "Nuptse On Ball Jacket",
    category: "Puffers",
    sold: true,
    size: "Fits S/M",
    fit: null,
    tint: "#44464a",
  }),
  product({
    id: "project-gr-mastermind-zygon-hoodie",
    brand: "Project G/R × Mastermind",
    name: "Zygon Zip-Up Hoodie",
    category: "Jackets",
    sold: true,
    soldVia: "pre-booking",
    size: "Fits S/M",
    fit: "Relaxed",
    tint: "#2a2b2e",
  }),
  product({
    id: "musinsa-glossy-cropped-puffer",
    brand: "Musinsa",
    name: "Glossy Cropped Puffer",
    category: "Puffers",
    sold: true,
    size: "Fits M/L",
    fit: "Cropped Boxy",
    tint: "#8d9096",
  }),
  product({
    id: "polo-ralph-lauren-striped-knit",
    brand: "Polo Ralph Lauren",
    name: "Striped Knit Sweater",
    category: "Knits",
    sold: true,
    size: "Fits XS",
    fit: "Cropped Boxy",
    tint: "#a4a6a2",
  }),
  product({
    id: "maison-margiela-numeric-ls-tee",
    brand: "Maison Margiela",
    name: "Numeric Long-Sleeve Tee",
    category: "Tees",
    sold: true,
    size: "Fits S/M",
    fit: null,
    tint: "#dadad6",
  }),
  product({
    id: "chrome-hearts-usa-flag-dagger-ls-tee",
    brand: "Chrome Hearts",
    name: "USA Flag Dagger L/S Tee",
    category: "Tees",
    sold: true,
    soldVia: "pre-booking",
    size: "Fits S/M",
    fit: null,
    tint: "#28292c",
  }),
  product({
    id: "lacoste-colorblock-rugby-shirt",
    brand: "Lacoste",
    name: "Colorblock Rugby Shirt",
    category: "Jerseys",
    sold: true,
    soldVia: "pre-booking",
    size: "Fits S",
    fit: null,
    tint: "#6f7a72",
  }),
  product({
    id: "supreme-mm6-box-logo-tee",
    brand: "Supreme × MM6 Maison Margiela",
    name: "Box Logo Tee",
    category: "Tees",
    sold: true,
    size: "Fits M",
    fit: null,
    tint: "#cfcfcb",
  }),
];

export const getProduct = (id: string) => products.find((p) => p.id === id);

/** The closet only hangs pieces that can still be bought. */
export const closetProducts = products.filter((p) => !p.sold).slice(0, 12);

export const closetImage = (id: string) => `/closet/${id}.png`;

const LETTER_SIZES = ["XS", "S", "M", "L", "XL"] as const;

/** Turns "Fits S/M" into ["S", "M"] and 'Waist 26"' into ["W26"]. */
export function sizeTokens(size: string): string[] {
  const waist = size.match(/Waist\s+(\d+)/i);
  if (waist) return [`W${waist[1]}`];
  return size
    .replace(/^Fits\s+/i, "")
    .split("/")
    .map((s) => s.trim())
    .filter((s) => (LETTER_SIZES as readonly string[]).includes(s));
}

export const SIZE_OPTIONS: string[] = Array.from(
  new Set(products.flatMap((p) => sizeTokens(p.size))),
).sort((a, b) => {
  const rank = (s: string) => {
    const i = (LETTER_SIZES as readonly string[]).indexOf(s);
    return i === -1 ? LETTER_SIZES.length : i;
  };
  return rank(a) - rank(b) || a.localeCompare(b);
});
