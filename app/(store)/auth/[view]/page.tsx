import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { safeRedirect } from "@/lib/auth/redirect";
import { getStorefront } from "@/lib/storefront/catalog";

/** Email and password were removed: these older links now lead to Google sign-in. */
const RETIRED_VIEWS = ["sign-up", "forgot-password", "verify-email"];

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

type PageProps = {
  params: Promise<{ view: string }>;
  searchParams: Promise<{ redirectTo?: string; error?: string }>;
};

export default async function AuthPage({ params, searchParams }: PageProps) {
  const [{ view }, query] = await Promise.all([params, searchParams]);
  const redirectTo = safeRedirect(query.redirectTo);
  if (RETIRED_VIEWS.includes(view)) redirect(`/auth/sign-in?redirectTo=${encodeURIComponent(redirectTo)}`);
  if (view !== "sign-in" || !(await getStorefront())) notFound();
  return <AuthForm redirectTo={redirectTo} failed={query.error === "google"} />;
}
