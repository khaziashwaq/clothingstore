import assert from "node:assert/strict";
import { test } from "node:test";
import { EMAIL_KINDS, renderEmail, type EmailOrder } from "./templates.ts";

const order: EmailOrder = {
  storeName: "ReWear", storeUrl: "https://rewear.example", orderUrl: "https://rewear.example/orders/1?t=x",
  number: 1001, total: 159900, paymentMethod: "cod", customerName: "Asha",
  items: [{ title: "Levi's 501 <Jeans>", size: "W30", quantity: 1, unitPrice: 150000 }],
};

test("every kind renders a subject, text and HTML with the order link", () => {
  for (const kind of EMAIL_KINDS) {
    const email = renderEmail(kind, order);
    assert.ok(email.subject.includes("1001"), kind);
    assert.ok(email.text.includes(order.orderUrl), kind);
    assert.ok(email.html.includes("View your order"), kind);
  }
});

test("cash-on-delivery confirmations say how much cash to have ready", () => {
  assert.match(renderEmail("order_confirmation", order).text, /₹1,599 ready in cash/);
});

test("shipping emails include tracking when there is some", () => {
  const email = renderEmail("order_shipped", { ...order, tracking: { courier: "Delhivery", number: "DL1", url: null } });
  assert.match(email.text, /Delhivery tracking number: DL1/);
});

test("product names are escaped in HTML", () => {
  const html = renderEmail("order_confirmation", order).html;
  assert.ok(html.includes("&lt;Jeans&gt;") && !html.includes("<Jeans>"));
});
