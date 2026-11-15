import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { BagProvider } from "@/components/providers/BagProvider";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { SiteFooter } from "@/components/sections/SiteFooter";
import { CustomCursor } from "@/components/CustomCursor";
import { HudBar } from "@/components/HudBar";
import { Logo } from "@/components/ui/Logo";
import "./globals.css";

const panchang = localFont({
  src: [{ path: "../public/fonts/Panchang-800.woff2", weight: "800" }],
  variable: "--font-panchang",
  display: "swap",
});

const clash = localFont({
  src: [
    { path: "../public/fonts/ClashDisplay-500.woff2", weight: "500" },
    { path: "../public/fonts/ClashDisplay-600.woff2", weight: "600" },
  ],
  variable: "--font-clash",
  display: "swap",
  preload: false,
});

const satoshi = localFont({
  src: [
    { path: "../public/fonts/Satoshi-400.woff2", weight: "400" },
    { path: "../public/fonts/Satoshi-700.woff2", weight: "700" },
  ],
  variable: "--font-satoshi",
  display: "swap",
  preload: false,
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jetbrains",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "SSNCEE | Archive, vintage and reworked clothing",
    template: "%s | SSNCEE",
  },
  description:
    "SSNCEE is an Indian archive, vintage and reworked store, est. 2022. New drops daily, shipping worldwide.",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0b",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${panchang.variable} ${clash.variable} ${satoshi.variable} ${jetbrains.variable}`}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[70] focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-ink"
        >
          Skip to main content
        </a>
        <SmoothScroll />
        <BagProvider>
          <HudBar logo={<Logo />} />
          {children}
          <SiteFooter />
        </BagProvider>
        <CustomCursor />
        <div className="grain" aria-hidden />
      </body>
    </html>
  );
}
