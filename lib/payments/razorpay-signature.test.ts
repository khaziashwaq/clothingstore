import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { verifyPaymentSignature, verifyWebhookSignature } from "./razorpay-signature.ts";

const sign = (data: string, key: string) => createHmac("sha256", key).update(data).digest("hex");

test("accepts a genuine checkout signature and rejects tampering", () => {
  const sig = sign("order_123|pay_456", "secret");
  assert.equal(verifyPaymentSignature("order_123", "pay_456", sig, "secret"), true);
  assert.equal(verifyPaymentSignature("order_123", "pay_999", sig, "secret"), false);
  assert.equal(verifyPaymentSignature("order_123", "pay_456", sig, "other-secret"), false);
  assert.equal(verifyPaymentSignature("order_123", "pay_456", "", "secret"), false);
  assert.equal(verifyPaymentSignature("order_123", "pay_456", "not-hex!", "secret"), false);
});

test("accepts a genuine webhook body and rejects any change to it", () => {
  const body = JSON.stringify({ event: "payment.captured", payload: { amount: 150000 } });
  const sig = sign(body, "whsec");
  assert.equal(verifyWebhookSignature(body, sig, "whsec"), true);
  assert.equal(verifyWebhookSignature(body.replace("150000", "1"), sig, "whsec"), false);
});
