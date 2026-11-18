/**
 * A small in-memory cache shared across requests on one server instance. For data
 * that is read on every page and changes rarely (which store a host is, its
 * settings), so a click doesn't wait on the database for it each time.
 */
export function memo<T>(ttlMs: number) {
  const entries = new Map<string, { value: T; expires: number }>();
  return {
    async get(key: string, load: () => Promise<T>, keep: (value: T) => boolean = () => true): Promise<T> {
      const hit = entries.get(key);
      if (hit && hit.expires > Date.now()) return hit.value;
      const value = await load();
      if (keep(value)) entries.set(key, { value, expires: Date.now() + ttlMs });
      return value;
    },
    clear: () => entries.clear(),
  };
}
