"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth/client";

type AuthError = { message?: string; status?: number; code?: string } | null | undefined;

/**
 * Shoppers and staff sign in with Google only. Neon Auth sends the browser to
 * Google and back to the page they were headed for; a new Google user gets an
 * account on the way, so there is no separate sign-up.
 */
function message(error: AuthError) {
  if (error?.status === 429) return "Too many attempts. Wait a minute, then try again.";
  return "Google sign-in didn't start. Try again.";
}

export function AuthForm({ redirectTo, failed = false }: { redirectTo: string; failed?: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(failed ? "Google sign-in didn't finish. Try again, or use a different Google account." : "");

  async function google() {
    setPending(true);
    setError("");
    const back = (path: string) => new URL(path, window.location.origin).href;
    try {
      const result: { error?: AuthError } = await authClient.signIn.social({
        provider: "google",
        callbackURL: back(redirectTo),
        // A cancelled or failed Google sign-in comes back here with a message, not to a blank page.
        errorCallbackURL: back(`/auth/sign-in?redirectTo=${encodeURIComponent(redirectTo)}&error=google`),
      });
      if (result?.error) { setError(message(result.error)); setPending(false); }
      // On success the browser is already leaving for Google; keep the button disabled.
    } catch (thrown) {
      // The auth client rejects failed requests with an error carrying the HTTP status;
      // only a missing status means the request never reached the server.
      const status = (thrown as { status?: number })?.status;
      setError(status ? message({ status }) : "We couldn't reach Google sign-in. Check your connection and try again.");
      setPending(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6 px-4 py-16">
      <h1 className="display text-4xl">Sign in</h1>
      <p className="text-ink-soft">Use your Google account. New here? Signing in creates your account.</p>
      <button type="button" onClick={google} disabled={pending}
        className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-[var(--control-radius)] border border-ink bg-paper-raised font-semibold disabled:opacity-60">
        <svg aria-hidden viewBox="0 0 48 48" className="size-5">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        {pending ? "Opening Google…" : "Continue with Google"}
      </button>
      <p role="alert" className="min-h-6 text-sold">{error}</p>
    </div>
  );
}
