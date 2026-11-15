/** Money is stored as integer paise. These helpers are the only place it is formatted. */
const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 });

export const formatPaise = (paise: number): string => rupees.format(paise / 100);

/** Percentage off, rounded down, or null when there's no real discount. */
export const discountPercent = (price: number, original: number | null | undefined): number | null =>
  original && original > price ? Math.floor(((original - price) / original) * 100) : null;
