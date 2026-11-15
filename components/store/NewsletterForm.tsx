"use client";

import { useActionState } from "react";
import { subscribeToNewsletter } from "@/lib/storefront/actions";

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeToNewsletter, null);
  return (
    <form action={action} className="flex max-w-md flex-col gap-2">
      <label htmlFor="newsletter-email">Hear about new drops first</label>
      <div className="flex gap-2">
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          aria-describedby="newsletter-status"
          className="min-h-11 flex-1 rounded-[var(--control-radius)] border border-rule bg-paper px-3"
        />
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-[var(--control-radius)] bg-ink px-5 font-bold text-paper disabled:opacity-60"
        >
          {pending ? "Subscribing…" : "Subscribe"}
        </button>
      </div>
      <p id="newsletter-status" role="status" className={`text-sm ${state?.ok === false ? "text-sold" : "text-ink-soft"}`}>
        {state?.message}
      </p>
    </form>
  );
}
