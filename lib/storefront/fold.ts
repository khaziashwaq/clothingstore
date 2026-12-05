/**
 * Accent folding for search, so "stussy" finds "Stüssy" and "cafe" finds "Café".
 * The same two strings are in db/migrations/0008_accent_insensitive_search.sql
 * (app.fold), which folds the stored text; a test keeps the copies identical.
 * Only Latin letters are folded: marks in Indic scripts carry meaning and stay.
 */
export const FOLD_FROM = "àáâãäåçèéêëìíîïðñòóôõöøùúûüýþÿāăąćĉċčďđēĕėęěĝğġģĥħĩīĭįıĵķĺļľŀłńņňōŏőŕŗřśŝşšţťŧũūŭůűųŵŷźżž";
export const FOLD_TO = "aaaaaaceeeeiiiidnoooooouuuuytyaaaccccddeeeeegggghhiiiiijklllllnnnooorrrsssstttuuuuuuwyzzz";

const FOLD = new Map([...FOLD_FROM].map((ch, i) => [ch, FOLD_TO[i]]));

/** Lowercases and folds Latin accents, like app.fold() in the database. */
export function fold(text: string): string {
  return [...text.toLowerCase()].map((ch) => FOLD.get(ch) ?? ch).join("");
}
