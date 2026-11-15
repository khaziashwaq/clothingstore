export const site = {
  name: "SSNCEE",
  dm: "https://ig.me/m/ssncee",
  instagram: "https://www.instagram.com/ssncee",
  threads: "https://www.threads.net/@ssncee",
  /** Set NEXT_PUBLIC_NEWSLETTER_ENDPOINT to a form endpoint that accepts POST { email }. */
  newsletterEndpoint: process.env.NEXT_PUBLIC_NEWSLETTER_ENDPOINT ?? "",
};

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const formatPrice = (price: number | null) => (price === null ? "Price in DM" : inr.format(price));

/** Tiny grey frame shown while a photo loads. It matches the concrete backdrop. */
export const BLUR_DATA_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='5'%3E%3Crect width='4' height='5' fill='%23c9c9c7'/%3E%3C/svg%3E";
