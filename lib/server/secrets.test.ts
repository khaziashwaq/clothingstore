import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { decryptSecret, encryptSecret } from "./secrets.ts";

const k = randomBytes(32).toString("base64");

test("round-trips a secret, with a fresh nonce each time", () => {
  const a = encryptSecret("rzp_test_secret", k);
  const b = encryptSecret("rzp_test_secret", k);
  assert.notEqual(a, b);
  assert.equal(decryptSecret(a, k), "rzp_test_secret");
  assert.ok(!a.includes("rzp_test_secret"));
});

test("refuses a tampered value or the wrong key", () => {
  const sealed = encryptSecret("secret", k);
  const parts = sealed.split(".");
  parts[3] = Buffer.from("tampered").toString("base64url");
  assert.throws(() => decryptSecret(parts.join("."), k));
  assert.throws(() => decryptSecret(sealed, randomBytes(32).toString("base64")));
});

test("refuses a missing or short key", () => {
  assert.throws(() => encryptSecret("x", ""), /32 bytes/);
});
