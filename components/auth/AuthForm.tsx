"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";

export type AuthView = "sign-in" | "sign-up" | "forgot-password" | "verify-email";

type Result = { error?: { message?: string; status?: number; code?: string } | null };


const field = "min-h-11 w-full rounded-[var(--control-radius)] border border-rule bg-paper px-3";
const button = "min-h-12 w-full rounded-[var(--control-radius)] bg-ink font-bold text-paper disabled:opacity-60";

function message(error: Result["error"], fallback: string) {
  if (!error) return fallback;
  if (error.status === 401 || error.code === "INVALID_EMAIL_OR_PASSWORD") return "That email and password don't match. Check them and try again.";
  if (error.code === "USER_ALREADY_EXISTS" || error.status === 422) return "There's already an account with that email. Sign in instead.";
  if (error.code === "EMAIL_NOT_VERIFIED") return "Verify your email first. We've sent you a code.";
  if (error.status === 429) return "Too many attempts. Wait a minute, then try again.";
  return error.message || fallback;
}

export function AuthForm({ view, redirectTo, email: initialEmail = "" }: { view: AuthView; redirectTo: string; email?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [codeSent, setCodeSent] = useState(view === "verify-email");
  const [email, setEmail] = useState(initialEmail);

  async function run(work: () => Promise<Result>, onSuccess: () => void, fallback: string) {
    setPending(true);
    setError("");
    try {
      const result = await work();
      if (result.error) setError(message(result.error, fallback));
      else onSuccess();
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();

    if (view === "sign-in") {
      await run(
        () => authClient.signIn.email({ email: value("email"), password: String(form.get("password")) }),
        () => { router.replace(redirectTo); router.refresh(); },
        "Sign-in failed. Try again.",
      );
    } else if (view === "sign-up") {
      await run(
        () => authClient.signUp.email({ name: value("name"), email: value("email"), password: String(form.get("password")) }),
        () => { router.replace(redirectTo); router.refresh(); },
        "We couldn't create your account. Try again.",
      );
    } else if (view === "forgot-password" && !codeSent) {
      await run(
        () => authClient.emailOtp.sendVerificationOtp({ email: value("email"), type: "forget-password" }),
        () => { setEmail(value("email")); setCodeSent(true); setNotice(`If ${value("email")} has an account, we've emailed it a 6-digit code.`); },
        "We couldn't send a code. Try again.",
      );
    } else if (view === "forgot-password") {
      await run(
        () => authClient.emailOtp.resetPassword({ email, otp: value("code"), password: String(form.get("password")) }),
        () => router.replace(`/auth/sign-in?redirectTo=${encodeURIComponent(redirectTo)}&reset=1`),
        "That code didn't work. Check it, or ask for a new one.",
      );
    } else {
      await run(
        () => authClient.emailOtp.verifyEmail({ email, otp: value("code") }),
        () => { router.replace(redirectTo); router.refresh(); },
        "That code didn't work. Check it, or ask for a new one.",
      );
    }
  }

  // Google sign-in through Neon Auth: the browser goes to Google and comes back to
  // the page the shopper was headed for. A new Google user gets an account on the way.
  async function google() {
    setPending(true);
    setError("");
    try {
      const result: Result = await authClient.signIn.social({ provider: "google", callbackURL: new URL(redirectTo, window.location.origin).href });
      if (result?.error) { setError(message(result.error, "Google sign-in didn't start. Try again.")); setPending(false); }
      // On success the browser is already leaving for Google; keep the button disabled.
    } catch {
      setError("We couldn't reach Google sign-in. Check your connection and try again.");
      setPending(false);
    }
  }

  const titles: Record<AuthView, string> = {
    "sign-in": "Sign in",
    "sign-up": "Create an account",
    "forgot-password": "Reset your password",
    "verify-email": "Verify your email",
  };

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6 px-4 py-16">
      <h1 className="display text-4xl">{titles[view]}</h1>
      {(view === "sign-in" || view === "sign-up") && (
        <>
          <button type="button" onClick={google} disabled={pending}
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-[var(--control-radius)] border border-ink bg-paper-raised font-semibold disabled:opacity-60">
            <svg aria-hidden viewBox="0 0 48 48" className="size-5">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
            </svg>
            Continue with Google
          </button>
          <p className="flex items-center gap-3 text-sm text-ink-soft" aria-hidden><span className="h-px flex-1 bg-rule" />or with email<span className="h-px flex-1 bg-rule" /></p>
        </>
      )}
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate={false}>
        {view === "sign-up" && (
          <label className="flex flex-col gap-1">Name<input name="name" required autoComplete="name" className={field} /></label>
        )}
        {(view !== "forgot-password" || !codeSent) && view !== "verify-email" && (
          <label className="flex flex-col gap-1">
            Email
            <input name="email" type="email" required autoComplete="email" defaultValue={email} className={field} />
          </label>
        )}
        {(view === "verify-email" || (view === "forgot-password" && codeSent)) && (
          <>
            {view === "verify-email" && <label className="flex flex-col gap-1">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={field} /></label>}
            <label className="flex flex-col gap-1">
              6-digit code
              <input name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" className={`${field} tracking-[0.4em]`} />
            </label>
          </>
        )}
        {(view === "sign-in" || view === "sign-up" || (view === "forgot-password" && codeSent)) && (
          <label className="flex flex-col gap-1">
            {view === "forgot-password" ? "New password" : "Password"}
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={view === "sign-in" ? "current-password" : "new-password"}
              aria-describedby={view === "sign-in" ? undefined : "password-hint"}
              className={field}
            />
            {view !== "sign-in" && <span id="password-hint" className="text-sm text-ink-soft">At least 8 characters.</span>}
          </label>
        )}
        <p role="alert" className="min-h-6 text-sold">{error}</p>
        {notice && <p role="status">{notice}</p>}
        <button type="submit" disabled={pending} className={button}>
          {pending
            ? "Working…"
            : view === "sign-in" ? "Sign in"
            : view === "sign-up" ? "Create account"
            : view === "forgot-password" ? (codeSent ? "Set new password" : "Email me a code")
            : "Verify email"}
        </button>
      </form>
      <div className="flex flex-col gap-2 text-sm">
        {view === "sign-in" && (
          <>
            <Link href={`/auth/sign-up?redirectTo=${encodeURIComponent(redirectTo)}`} className="underline underline-offset-4">New here? Create an account</Link>
            <Link href="/auth/forgot-password" className="underline underline-offset-4">Forgot your password?</Link>
          </>
        )}
        {view !== "sign-in" && (
          <Link href={`/auth/sign-in?redirectTo=${encodeURIComponent(redirectTo)}`} className="underline underline-offset-4">Back to sign in</Link>
        )}
      </div>
    </div>
  );
}
