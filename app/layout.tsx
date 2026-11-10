import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Syncopate } from "next/font/google";
import type { ReactNode } from "react";
import { BagProvider } from "@/components/providers/BagProvider";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { SiteFooter } from "@/components/sections/SiteFooter";
import { CustomCursor } from "@/components/CustomCursor";
import { HudBar } from "@/components/HudBar";
import { Logo } from "@/components/ui/Logo";
import "./globals.css";

const syncopate = Syncopate({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-syncopate",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jetbrains",
  display: "swap",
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
    <html lang="en" className={`${syncopate.variable} ${jetbrains.variable}`}>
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
