import assert from "node:assert/strict";
import { test } from "node:test";
import { matchHost } from "./host.ts";

const P = "thriftplatform.com";

test("a store subdomain names the store", () => {
  assert.deepEqual(matchHost("rewear.thriftplatform.com", P), { kind: "subdomain", slug: "rewear" });
  assert.deepEqual(matchHost("ReWear.ThriftPlatform.com.", P), { kind: "subdomain", slug: "rewear" });
});

test("local development uses <store>.localhost with any port", () => {
  assert.deepEqual(matchHost("ssncee.localhost:3000", P), { kind: "subdomain", slug: "ssncee" });
});

test("the bare platform domain and localhost are the platform, not a store", () => {
  for (const host of ["thriftplatform.com", "localhost:3000", "127.0.0.1:3000", "", null]) {
    assert.deepEqual(matchHost(host, P), { kind: "platform" }, String(host));
  }
});

test("reserved and malformed subdomains never resolve to a store", () => {
  for (const host of ["www.thriftplatform.com", "admin.thriftplatform.com", "a.b.thriftplatform.com", "-bad.thriftplatform.com"]) {
    assert.deepEqual(matchHost(host, P), { kind: "platform" }, host);
  }
});

test("any other host is a store's custom domain", () => {
  assert.deepEqual(matchHost("shop.rewearstudio.in:443", P), { kind: "custom", domain: "shop.rewearstudio.in" });
});
