import type { GarmentType } from "@/lib/3d/fabric";

export type { GarmentType };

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
  /** Hangs on the Digital Closet rail. */
  closet?: boolean;
  /** How it hangs in the 3D closet: decides its thickness and drape. Falls back to the category. */
  type?: GarmentType;
  /** Has a hood, so the closet hanger sits lower, inside the shoulders. */
  hooded?: boolean;
  /** Photo 1 already has the SSNCEE line printed on it, so skip the overlay. */
  framed?: boolean;
};

type Seed = Omit<Product, "images" | "sold" | "price" | "notes" | "measurements" | "framed"> & {
  /** Folder name in public/closet, and how many numbered photos it holds. */
  post: string;
  photos: number;
  price?: number;
  sold?: boolean;
  notes?: string;
  measurements?: Measurements;
};

const product = ({ post, photos, ...seed }: Seed): Product => ({
  ...seed,
  price: seed.price ?? null,
  sold: seed.sold ?? false,
  notes: seed.notes ?? "",
  measurements: seed.measurements ?? {},
  framed: true,
  images: Array.from(
    { length: photos },
    (_, index) => `/closet/${post}/${String(index + 1).padStart(2, "0")}.jpg`,
  ),
});

export const products: Product[] = [
  product({ id: "acne-studios-sprayed-1996-logo-tee", post: "post04_DfcQ2r6E6RH", photos: 6, brand: "Acne Studios", name: "Sprayed 1996 Logo T-Shirt", shortName: "Sprayed 1996 Logo Tee", category: "Tees", price: 5500, size: "Fits M", fit: "Relaxed", notes: "Cornflower blue.", measurements: { chest: 46, length: 27.5 }, closet: true, type: "longsleeve" }),
  product({ id: "the-north-face-700-fill-down-puffer", post: "post05_DfcQsyYE9KW", photos: 7, brand: "The North Face", name: "700-Fill Pertex Quantum Down Puffer", shortName: "700-Fill Down Puffer", category: "Puffers", price: 4500, size: "Fits S", fit: "Regular", measurements: { pitToPit: 20, length: 24.5 }, closet: true, type: "puffer", hooded: true }),
  product({ id: "bering-blouson-moto-femme-jacket", post: "post06_DfcQgoiE8jH", photos: 6, brand: "Bering", name: "Blouson Moto Bering Femme Riding Jacket", shortName: "Blouson Moto Femme", category: "Jackets", price: 4500, size: "Fits S", fit: "Regular Cropped", measurements: { pitToPit: 20.5, length: 23.5 }, closet: true, type: "jacket" }),
  product({ id: "stussy-world-tour-polo-ls", post: "post08_DfcQK0Jk2Wo", photos: 6, brand: "Stüssy", name: "World Tour Polo Long Sleeve T-Shirt", shortName: "World Tour Polo L/S", category: "Tees", price: 4300, size: "Fits S/M", fit: "Regular", measurements: { chest: 46, length: 26.5 }, closet: true, type: "longsleeve" }),
  product({ id: "adidas-ac-milan-1998-99-home-jersey", post: "post13_DfcPRLAk1t_", photos: 8, brand: "Adidas", name: "Vintage AC Milan 1998–99 Home Jersey", shortName: "AC Milan 1998–99 Home", category: "Jerseys", price: 2600, size: "Fits S", fit: "Regular", measurements: { chest: 40, length: 28 }, closet: true, type: "jersey" }),
  product({ id: "ripen-cargo-pants", post: "post16_DfcOl7Pk8nL", photos: 6, brand: "Ripen", name: "Cargo Pants", category: "Pants", price: 1350, size: 'Waist 26"', fit: "Relaxed", measurements: { waist: 26, length: 43 }, closet: true, type: "pants" }),
  product({ id: "nice-ghost-club-hooded-puffer", post: "post17_DfcOW57EzBz", photos: 5, brand: "Nice Ghost Club", name: "Hooded Puffer Jacket", category: "Puffers", price: 4500, size: "Fits M/L", fit: "Regular", measurements: { pitToPit: 27, length: 26.5 }, closet: true, type: "puffer", hooded: true }),
  product({ id: "jack-wolfskin-hardshell-jacket", post: "post19_DfcOD6jE6Iw", photos: 7, brand: "Jack Wolfskin", name: "Hardshell Jacket", category: "Jackets", price: 3500, size: "Fits S", fit: "Regular", notes: "Minor fading.", measurements: { pitToPit: 24, length: 26 }, closet: true, type: "jacket" }),
  product({ id: "zavanas-bomber-jacket", post: "post23_DfcNVjKkz2R", photos: 6, brand: "Zavanas", name: "Bomber Jacket", category: "Jackets", price: 3500, size: "Fits L", fit: "Relaxed", measurements: { pitToPit: 29.5, length: 27.5 }, closet: true, type: "jacket" }),
  product({ id: "s-bin-jeans", post: "post25_DfcNAgLk3jp", photos: 5, brand: "S-BIN", name: "Jeans", category: "Denim", price: 1450, size: 'Waist 26"', fit: "Barrel Fit", measurements: { waist: 26, length: 39 }, closet: true, type: "pants" }),
  product({ id: "saint-michael-going-ls-tee", post: "post32_DfcMCaZE8VR", photos: 7, brand: "SAINT Michael", name: "“Going” Long-Sleeve Tee", category: "Tees", price: 6000, size: "Fits M", fit: "Regular", measurements: { chest: 46, length: 29 }, closet: true, type: "longsleeve" }),

  // In the posts but not in the price list yet. Named from the labels in the photos.
  product({ id: "the-north-face-mountain-jacket", post: "post29_DfcMbn_E8ZL", photos: 7, brand: "The North Face", name: "White and Black Mountain Jacket", category: "Jackets", size: "Ask in DM", fit: null }),
  product({ id: "adidas-hooded-down-puffer", post: "post26_DfcM2Sqk0O8", photos: 6, brand: "Adidas", name: "Black and Red Hooded Puffer", category: "Puffers", size: "Ask in DM", fit: null }),
  product({ id: "gallery-dept-galerie-ls-tee", post: "post27_DfcMu2gE5Dv", photos: 7, brand: "Gallery Dept.", name: "Dépt. de la Galerie Long-Sleeve Tee", category: "Tees", size: "Ask in DM", fit: null }),
  product({ id: "satoshi-nakamoto-ls-tee", post: "post21_DfcNn2ek2tx", photos: 7, brand: "Satoshi Nakamoto", name: "Long-Sleeve Tee", category: "Tees", size: "Ask in DM", fit: null }),
  product({ id: "nedra-corp-crewneck", post: "post10_DfcPsfIk_M0", photos: 5, brand: "Vintage", name: "Nedra Corp Crewneck Sweatshirt", category: "Knits", size: "Ask in DM", fit: null }),
  product({ id: "striped-knit-zip-hoodie", post: "post31_DfcMIbpkyDl", photos: 5, brand: "Archive", name: "Striped Knit Zip Hoodie", category: "Knits", size: "Ask in DM", fit: null }),
  product({ id: "ripen-two-tone-jeans", post: "post11_DfcPoWokyH8", photos: 5, brand: "Ripen", name: "Two-Tone Jeans", category: "Denim", size: "Ask in DM", fit: null }),
  product({ id: "8seconds-wide-leg-jeans", post: "post20_DfcN3VVE_Ij", photos: 6, brand: "8seconds", name: "Washed Wide-Leg Jeans", category: "Denim", size: "Ask in DM", fit: null }),
  product({ id: "three-quarter-dark-jeans", post: "post22_DfcNa8KE-98", photos: 5, brand: "Three Quarter", name: "Dark Wide Jeans", category: "Denim", size: "Ask in DM", fit: null }),
  product({ id: "diesel-distressed-bootcut-jeans", post: "post30_DfcMUFTky1c", photos: 6, brand: "Diesel", name: "Distressed Bootcut Jeans", category: "Denim", size: "Ask in DM", fit: null }),

  product({ id: "black-yak-extreme-peak-down-puffer", post: "post03_DfcQ8p0E_YW", photos: 8, brand: "Black Yak", name: "Extreme Peak Down Puffer", category: "Puffers", sold: true, soldVia: "pre-booking", size: "Fits M/L", fit: null }),
  product({ id: "the-north-face-nuptse-on-ball-jacket", post: "post07_DfcQTyLE87n", photos: 6, brand: "The North Face", name: "Nuptse On Ball Jacket", category: "Puffers", sold: true, size: "Fits S/M", fit: null }),
  product({ id: "project-gr-mastermind-zygon-hoodie", post: "post09_DfcP6nYk8Rl", photos: 8, brand: "Project G/R × Mastermind", name: "Zygon Zip-Up Hoodie", category: "Jackets", sold: true, soldVia: "pre-booking", size: "Fits S/M", fit: "Relaxed" }),
  product({ id: "musinsa-glossy-cropped-puffer", post: "post12_DfcPdFxEy6G", photos: 5, brand: "Musinsa", name: "Glossy Cropped Puffer", category: "Puffers", sold: true, size: "Fits M/L", fit: "Cropped Boxy" }),
  product({ id: "polo-ralph-lauren-striped-knit", post: "post14_DfcO7QpE-Vk", photos: 5, brand: "Polo Ralph Lauren", name: "Striped Knit Sweater", category: "Knits", sold: true, size: "Fits XS", fit: "Cropped Boxy" }),
  product({ id: "maison-margiela-numeric-ls-tee", post: "post15_DfcOw_-k1Z7", photos: 6, brand: "Maison Margiela", name: "Numeric Long-Sleeve Tee", category: "Tees", sold: true, size: "Fits S/M", fit: null }),
  product({ id: "chrome-hearts-usa-flag-dagger-ls-tee", post: "post24_DfcNOyaExkE", photos: 7, brand: "Chrome Hearts", name: "USA Flag Dagger L/S Tee", category: "Tees", sold: true, soldVia: "pre-booking", size: "Fits S/M", fit: null }),
  product({ id: "lacoste-colorblock-rugby-shirt", post: "post18_DfcOMpQE75r", photos: 5, brand: "Lacoste", name: "Colorblock Rugby Shirt", category: "Jerseys", sold: true, soldVia: "pre-booking", size: "Fits S", fit: null }),
  product({ id: "supreme-mm6-box-logo-tee", post: "post28_DfcMj_9EztE", photos: 6, brand: "Supreme × MM6 Maison Margiela", name: "Box Logo Tee", category: "Tees", sold: true, size: "Fits M", fit: null }),
];

export const getProduct = (id: string) => products.find((p) => p.id === id);

export const closetProducts = products.filter((p) => p.closet);

export const closetImage = (id: string) => `/rail/${id}.png`;
/** The same garment from behind, cut out and trimmed to the front's width. */
export const closetBackImage = (id: string) => `/rail-back/${id}.png`;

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
