import type { ProductCard } from "./catalog";

/** One issue of the archive: the pieces a store listed in one week (Monday to Sunday, India time). */
export type ArchiveIssue = { number: number; week: string; pieces: ProductCard[]; available: number };

/** Groups listings (newest first) into weekly issues, numbered from the store's first week with listings. */
export function groupIssues<T extends ProductCard & { week: string }>(rows: T[]): ArchiveIssue[] {
  const weeks: string[] = [];
  const byWeek = new Map<string, ProductCard[]>();
  for (const { week, ...piece } of rows) {
    if (!byWeek.has(week)) { byWeek.set(week, []); weeks.push(week); }
    byWeek.get(week)!.push(piece);
  }
  return weeks.map((week, i) => {
    const pieces = byWeek.get(week)!;
    return { number: weeks.length - i, week, pieces, available: pieces.filter((p) => p.available).length };
  });
}

/** "Issue 03". */
export const issueLabel = (n: number) => `Issue ${String(n).padStart(2, "0")}`;

/** "16 Nov 2026" from "2026-11-16". */
export const weekLabel = (week: string) =>
  new Date(`${week}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
