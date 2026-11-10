export type Review = {
  id: string;
  /** Path to a real review screenshot in /public/reviews. */
  image?: string;
  /** Real customer wording, only once you have permission to use it. */
  quote?: string;
  /** Real source, such as an Instagram handle. */
  source?: string;
};

/**
 * Empty slots. Each one renders as a clearly marked placeholder until `image`
 * or `quote` is filled in with a real review.
 */
export const reviews: Review[] = [
  { id: "slot-1" },
  { id: "slot-2" },
  { id: "slot-3" },
  { id: "slot-4" },
  { id: "slot-5" },
  { id: "slot-6" },
];
