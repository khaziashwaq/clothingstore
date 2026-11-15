"use client";

import { useActionState } from "react";
import { subscribeToNewsletter } from "@/lib/storefront/actions";

/** "Get first dibs": an invitation to the list, not a marketing form. */
export function NewsletterForm({ variant = "feature" }: { variant?: "feature" | "compact" }) {
  const [state, action, pending] = useActionState(subscribeToNewsletter, null);
  const done = state?.ok;
  return (
    <form action={action} className={variant === "feature" ? "flex w-full max-w-xl flex-col gap-4" : "flex max-w-md flex-col gap-2"}>
      {variant === "feature" ? (
        <>
          <h2 className="display text-[clamp(2.8rem,7vw,6rem)] leading-[0.9]">Get first dibs on the good stuff.</h2>
          <p className="text-lg text-ink-soft">One email when new pieces land. Most are one of one, so the list hears first. No spam.</p>
        </>
      ) : (
        <label htmlFor="newsletter-email-compact">Hear about new pieces first</label>
      )}
      {done ? (
        <p role="status" className="display text-2xl">You're on the list.</p>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor={`newsletter-${variant}`} className="sr-only">Email address</label>
          <input id={variant === "compact" ? "newsletter-email-compact" : `newsletter-${variant}`} name="email" type="email" required autoComplete="email" placeholder="you@example.com" aria-describedby={`newsletter-status-${variant}`}
            className="min-h-12 flex-1 border-b-2 border-ink bg-transparent px-1 text-lg outline-offset-4 placeholder:text-ink-soft/70" />
          <button type="submit" disabled={pending} className="min-h-12 cursor-pointer bg-ink px-7 text-paper transition-colors hover:bg-accent disabled:opacity-60">
            {pending ? "Joining…" : "Join the list"}
          </button>
        </div>
      )}
      <p id={`newsletter-status-${variant}`} role="status" className={`text-sm ${state?.ok === false ? "text-sold" : "text-ink-soft"}`}>{state?.ok === false ? state.message : ""}</p>
    </form>
  );
}
