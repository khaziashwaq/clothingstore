import { test } from "node:test";
import assert from "node:assert/strict";
import { searchTerms } from "./filters.ts";

test("each word becomes a prefix match, all words required", () => {
  assert.equal(searchTerms("north face"), "north:* & face:*");
});

test("plurals match their singular, and partial words match", () => {
  assert.equal(searchTerms("Puffers"), "puffer:*");
  assert.equal(searchTerms("puff"), "puff:*");
  assert.equal(searchTerms("jeans"), "jean:*");
});

test("apostrophes join, punctuation and tsquery operators are dropped", () => {
  assert.equal(searchTerms("Levi's"), "levi:*"); // the index stores "Levi's" as "levi" + "s"
  assert.equal(searchTerms("a & !b | (c) <-> d:*"), "a:* & b:* & c:* & d:*");
});

test("nothing searchable gives null", () => {
  assert.equal(searchTerms("  !!  "), null);
  assert.equal(searchTerms(""), null);
});

test("non-latin words are kept", () => {
  assert.equal(searchTerms("कुर्ता"), "कुर्ता:*");
});

test("Latin accents fold away, so plain typing finds accented brands", () => {
  assert.equal(searchTerms("Stüssy"), "stussy:*");
  assert.equal(searchTerms("stussy"), "stussy:*");
  assert.equal(searchTerms("Café Crème"), "cafe:* & creme:*");
});
