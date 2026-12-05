"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { confirmRazorpayPayment, placeOrder, quoteCart, type Quote } from "@/lib/commerce/checkout-actions";
import { useCart } from "@/lib/cart/store";
import { formatPaise } from "@/lib/money";

type Prefill = { email?: string; name?: string; phone?: string; address?: { line1: string; line2: string; city: string; state: string; postalCode: string } };

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open(): void; on(event: string, handler: (response: { error?: { description?: string } }) => void): void };
  }
}

function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const field = "min-h-11 w-full rounded-[var(--control-radius)] border border-rule bg-paper px-3 aria-[invalid=true]:border-sold";

export function CheckoutForm({ storeId, prefill }: { storeId: string; prefill: Prefill }) {
  const router = useRouter();
  const cart = useCart(storeId);
  const [coupon, setCoupon] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [method, setMethod] = useState<"razorpay" | "cod">("razorpay");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const lines = JSON.stringify(cart.lines);
  // A quote is used only for the bag it priced, so a slower, older reply (say,
  // for the empty bag before it was read) can never show. While a new code is
  // being checked, the last quote for this same bag stays up so the form (and
  // what the shopper typed) isn't torn down.
  const [priced, setPriced] = useState<{ lines: string; coupon: string; quote: Quote | null } | null>(null);
  const quote = priced?.lines === lines ? priced.quote : null;
  const failed = priced?.lines === lines && priced.coupon === appliedCoupon && !priced.quote;
  const repricing = priced?.lines !== lines || priced.coupon !== appliedCoupon;

  useEffect(() => {
    if (!cart.ready || lines === "[]") return;
    let live = true;
    quoteCart(JSON.parse(lines), appliedCoupon).then((q) => {
      if (!live) return;
      setPriced({ lines, coupon: appliedCoupon, quote: q });
      if (q && !q.onlinePayment && q.codEnabled) setMethod("cod");
    });
    return () => { live = false; };
  }, [lines, appliedCoupon, cart.ready]);

  if (cart.ready && !cart.lines.length) return <p className="prose-body">Your bag is empty, so there's nothing to check out.</p>;
  if (failed) return <p role="status">We couldn't load your order. Refresh to try again.</p>;
  if (!quote) return <p role="status">Loading your order…</p>;
  const canPay = quote.onlinePayment || quote.codEnabled;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setPending(true);
    setMessage("");
    setErrors({});
    try {
      const result = await placeOrder({ ...form, paymentMethod: method, couponCode: appliedCoupon || undefined, lines: cart.lines });
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.message);
        return;
      }
      if (result.kind === "cod") {
        cart.clear();
        router.push(result.redirect);
        return;
      }
      if (!(await loadRazorpay()) || !window.Razorpay) {
        setMessage("The payment window couldn't load. Check your connection and try again. Your pieces are held for 15 minutes.");
        return;
      }
      const checkout = new window.Razorpay({
        key: result.keyId,
        order_id: result.providerOrderId,
        amount: result.amount,
        currency: "INR",
        name: result.storeName,
        prefill: result.prefill,
        handler: async (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
          setPending(true);
          const confirmed = await confirmRazorpayPayment({ providerOrderId: response.razorpay_order_id, paymentId: response.razorpay_payment_id, signature: response.razorpay_signature });
          if (confirmed.ok) {
            cart.clear();
            router.push(confirmed.redirect);
          } else {
            setMessage(confirmed.message);
            setPending(false);
          }
        },
        modal: { ondismiss: () => setMessage("Payment cancelled. Your pieces are held for 15 minutes if you want to try again.") },
      });
      checkout.on("payment.failed", (response) => setMessage(response.error?.description ?? "The payment didn't go through. Try again or use another method."));
      checkout.open();
    } finally {
      setPending(false);
    }
  }

  const input = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="flex flex-col gap-1">
      {label}
      <input name={name} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `${name}-error` : undefined} className={field} {...props} />
      {errors[name] && <span id={`${name}-error`} className="text-sm text-sold">{errors[name]}</span>}
    </label>
  );

  return (
    <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[3fr_2fr]">
      <div className="flex flex-col gap-8">
        <fieldset className="flex flex-col gap-3">
          <legend className="display mb-3 text-2xl">Contact</legend>
          {input("email", "Email", { type: "email", required: true, autoComplete: "email", defaultValue: prefill.email })}
          {input("phone", "Mobile number", { type: "tel", required: true, autoComplete: "tel-national", inputMode: "numeric", maxLength: 10, defaultValue: prefill.phone })}
        </fieldset>
        <fieldset className="flex flex-col gap-3">
          <legend className="display mb-3 text-2xl">Delivery address</legend>
          {input("name", "Full name", { required: true, autoComplete: "name", defaultValue: prefill.name })}
          {input("line1", "House, building, street", { required: true, autoComplete: "address-line1", defaultValue: prefill.address?.line1 })}
          {input("line2", "Area, landmark (optional)", { autoComplete: "address-line2", defaultValue: prefill.address?.line2 })}
          <div className="grid grid-cols-2 gap-3">
            {input("city", "City", { required: true, autoComplete: "address-level2", defaultValue: prefill.address?.city })}
            {input("state", "State", { required: true, autoComplete: "address-level1", defaultValue: prefill.address?.state })}
          </div>
          {input("postalCode", "PIN code", { required: true, autoComplete: "postal-code", inputMode: "numeric", maxLength: 6, defaultValue: prefill.address?.postalCode })}
          <p className="text-sm text-ink-soft">Delivered by standard shipping within India.</p>
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className="display mb-3 text-2xl">Payment</legend>
          {!canPay && <p role="alert" className="font-bold text-sold">This store isn't taking payments yet. Contact them to buy.</p>}
          {quote.onlinePayment && (
            <label className="flex min-h-11 items-center gap-3">
              <input type="radio" name="method" checked={method === "razorpay"} onChange={() => setMethod("razorpay")} className="size-4 accent-[var(--ink)]" />
              UPI, cards, net banking or wallets
            </label>
          )}
          {quote.codEnabled && (
            <label className="flex min-h-11 items-center gap-3">
              <input type="radio" name="method" checked={method === "cod"} onChange={() => setMethod("cod")} className="size-4 accent-[var(--ink)]" />
              Cash on delivery
            </label>
          )}
          {!quote.onlinePayment && quote.codEnabled && <p className="text-sm text-ink-soft">Online payment isn't set up for this store yet.</p>}
        </fieldset>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start" aria-label="Order summary">
        <h2 className="display text-2xl">Order summary</h2>
        <ul className="flex flex-col gap-2">
          {quote.lines.map((l) => (
            <li key={l.variantId} className={`flex justify-between gap-4 ${quote.unavailable.includes(l.variantId) ? "text-sold line-through" : ""}`}>
              <span>{l.title} <span className="text-ink-soft">({l.size}{l.quantity > 1 ? ` × ${l.quantity}` : ""})</span></span>
              <span className="tabular-nums">{formatPaise(l.price * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="coupon">Discount code</label>
          <input id="coupon" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="Discount code" aria-invalid={Boolean(errors.couponCode || quote.couponMessage)} className={field} />
          <button type="button" onClick={() => setAppliedCoupon(coupon.trim())} className="min-h-11 rounded-[var(--control-radius)] border border-ink px-4 font-bold">Apply</button>
        </div>
        {appliedCoupon && <p role="status" className={quote.couponMessage ? "text-sold" : ""}>{quote.couponMessage ?? `${appliedCoupon} applied.`}</p>}
        <dl className="grid grid-cols-[1fr_auto] gap-y-2 border-t border-rule pt-4">
          <dt>Subtotal</dt><dd className="text-right tabular-nums">{formatPaise(quote.totals.subtotal)}</dd>
          {quote.totals.discount > 0 && (<><dt>Discount</dt><dd className="text-right tabular-nums">−{formatPaise(quote.totals.discount)}</dd></>)}
          <dt>Shipping</dt><dd className="text-right tabular-nums">{quote.totals.shipping ? formatPaise(quote.totals.shipping) : "Free"}</dd>
          <dt className="border-t border-rule pt-2 text-lg font-bold">Total</dt><dd className="border-t border-rule pt-2 text-right text-lg font-bold tabular-nums">{formatPaise(quote.totals.total)}</dd>
        </dl>
        <p role="alert" className="min-h-6 font-bold text-sold">{message}</p>
        <button type="submit" disabled={pending || repricing || !canPay || quote.unavailable.length > 0} className="min-h-13 rounded-[var(--control-radius)] bg-ink px-6 text-lg font-bold text-paper disabled:opacity-50">
          {pending ? "Placing your order…" : method === "cod" ? `Place order, ${formatPaise(quote.totals.total)}` : `Pay ${formatPaise(quote.totals.total)}`}
        </button>
        <p className="text-sm text-ink-soft">Your pieces are held for you for 15 minutes while you pay.</p>
      </aside>
    </form>
  );
}
