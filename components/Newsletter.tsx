"use client";

import { useState, type FormEvent } from "react";
import { site } from "@/lib/site";

type Status = "idle" | "sending" | "done" | "error" | "closed";

const MESSAGES: Partial<Record<Status, string>> = {
  done: "You’re on the list.",
  error: "That didn’t go through. Check your connection and try again.",
  closed: "Email sign-up isn’t open yet. Follow @ssncee on Instagram for drop news.",
};

export function Newsletter() {
  const [status, setStatus] = useState<Status>("idle");

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!site.newsletterEndpoint) {
      setStatus("closed");
      return;
    }
    const form = event.currentTarget;
    setStatus("sending");
    try {
      const response = await fetch(site.newsletterEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: new FormData(form).get("email") }),
      });
      if (!response.ok) throw new Error(String(response.status));
      form.reset();
      setStatus("done");
    } catch {
      setStatus("error");
    }
  };

  return (
    <form onSubmit={onSubmit} className="w-full max-w-md">
      <label htmlFor="newsletter-email" className="font-title text-xl text-white">
        Get drop dates by email
      </label>
      <div className="mt-2 flex border border-white/20 focus-within:border-glow">
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          aria-describedby="newsletter-status"
          className="min-h-11 min-w-0 flex-1 bg-transparent px-3 text-base text-white outline-none placeholder:text-concrete-dim"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="min-h-11 bg-white/10 mono-label px-4 font-bold text-white hover:bg-brand disabled:opacity-50"
        >
          {status === "sending" ? "Signing up" : "Sign up"}
        </button>
      </div>
      <p id="newsletter-status" className="mt-2 min-h-5 text-xs" role="status">
        {MESSAGES[status]}
      </p>
    </form>
  );
}
