/** Images seeded from the old site live in /public; uploaded ones are served from object storage. */
export const imageUrl = (path: string) => (path.startsWith("/") ? path : `/media/${path}`);
