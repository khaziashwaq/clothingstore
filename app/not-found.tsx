import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="flex min-h-svh flex-col items-start justify-center gap-6 px-5 md:px-10">
      <h1 className="font-heading chrome-text text-4xl md:text-6xl">This piece isn’t here</h1>
      <p className="max-w-prose">The link may be old, or the piece may have come off the rail.</p>
      <Link href="/#shop" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-glow">
        Browse the shop
      </Link>
    </main>
  );
}
