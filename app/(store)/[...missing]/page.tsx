import { notFound } from "next/navigation";

/**
 * Any URL no other route matches. Rendering it here, rather than at the app root,
 * keeps the store's header and footer around the 404 page. Real routes always win
 * over a catch-all, so this only ever sees unknown paths.
 */
export default function Missing(): never {
  notFound();
}
