import { existsSync } from "node:fs";
import path from "node:path";
import Image from "next/image";

const hasLogoFile = () => existsSync(path.join(process.cwd(), "public/brand/logo.png"));

/** Uses /public/brand/logo.png once it exists. Until then, draws a stand-in monogram. */
export function Logo({ size = 28 }: { size?: number }) {
  if (hasLogoFile()) {
    return <Image src="/brand/logo.png" alt="SSNCEE" width={size} height={size} priority />;
  }

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label="SSNCEE">
      <circle cx="20" cy="20" r="20" fill="#1478D4" />
      <g fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
        <path d="M18 12.5c-2-2-8-2-8.5 1.8-.6 5 9.2 3.6 8.8 8.8-.3 4-7 4.400-9.800 1.400" />
        <path d="M31 12h-7.200c-1.300 0-1.800 1-1.800 2v12c0 1 .5 2 1.800 2H31M22 20h7.500" />
      </g>
    </svg>
  );
}
