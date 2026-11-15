import { notFound } from "next/navigation";
import { AuthForm, type AuthView } from "@/components/auth/AuthForm";
import { safeRedirect } from "@/lib/auth/redirect";
import { getStorefront } from "@/lib/storefront/catalog";

const VIEWS: AuthView[] = ["sign-in", "sign-up", "forgot-password", "verify-email"];

type PageProps = {
  params: Promise<{ view: string }>;
  searchParams: Promise<{ redirectTo?: string; email?: string; reset?: string }>;
};

export default async function AuthPage({ params, searchParams }: PageProps) {
  const [{ view }, query] = await Promise.all([params, searchParams]);
  if (!VIEWS.includes(view as AuthView) || !(await getStorefront())) notFound();
  return (
    <>
      {query.reset === "1" && (
        <p role="status" className="mx-auto mt-8 max-w-sm px-4">Your password has been changed. Sign in with the new one.</p>
      )}
      <AuthForm view={view as AuthView} redirectTo={safeRedirect(query.redirectTo)} email={query.email} />
    </>
  );
}
