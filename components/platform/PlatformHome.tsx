/** The platform's own domain. Stores live on their subdomains or custom domains. */
export function PlatformHome() {
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col justify-center gap-6 px-6 font-sans">
      <h1 className="text-5xl font-bold tracking-tight">Online stores for thrift sellers</h1>
      <p className="text-lg text-neutral-600">
        Each store has its own catalogue, checkout, inventory and admin, on its own address.
      </p>
      <p className="text-neutral-600">
        Store owners: sign in at your store&apos;s address, then open <code>/admin</code>.
      </p>
    </main>
  );
}
