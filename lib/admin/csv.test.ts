import assert from "node:assert/strict";
import { test } from "node:test";
import { csvRecords, parseCsv } from "./csv.ts";

test("parses quotes, escaped quotes, commas and newlines inside fields", () => {
  assert.deepEqual(parseCsv('a,b\n"x, y","say ""hi""\nthere"\r\n'), [["a", "b"], ["x, y", 'say "hi"\nthere']]);
});

test("skips blank lines and a byte-order mark, and maps headers", () => {
  assert.deepEqual(csvRecords("﻿Title,Price\n\nTee,500\n"), [{ title: "Tee", price: "500" }]);
});
