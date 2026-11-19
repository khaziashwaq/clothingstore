import type { Metadata } from "next";
import { Anton, Archivo, Barlow_Condensed, Bodoni_Moda, Bricolage_Grotesque, IBM_Plex_Mono, Instrument_Sans, Instrument_Serif, Inter, Newsreader, Permanent_Marker, Shrikhand, VT323 } from "next/font/google";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";

// Each storefront theme has its own type. Only the active theme's faces are
// used on a page, so none are preloaded.
const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
  preload: false,
});

// Vintage Editorial: a fashion-magazine didone for headlines, condensed sans for labels.
const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-bodoni",
  display: "swap",
  preload: false,
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-condensed",
  display: "swap",
  preload: false,
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
  preload: false,
});

// Y2K Archive: one variable grotesk stretched wide for headlines and narrow for
// labels; a segmented digital face only for the camera date stamp.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
  preload: false,
});

const vt323 = VT323({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-stamp",
  display: "swap",
  preload: false,
});

// Dhobi Ghat (the indie_sleaze theme): a fat Gujarati-born script-italic for
// headlines, a plain grotesk for reading, a serif italic for captions.
const shrikhand = Shrikhand({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-shrikhand",
  display: "swap",
  preload: false,
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  display: "swap",
  preload: false,
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
  preload: false,
});

// Underground Archive: a poster face for headlines, a neutral grotesk for reading,
// a typewriter mono for catalogue numbers and a marker for the odd handwritten note.
const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton", display: "swap", preload: false });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", preload: false });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex-mono", display: "swap", preload: false });
const marker = Permanent_Marker({ subsets: ["latin"], weight: "400", variable: "--font-marker", display: "swap", preload: false });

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

export const metadata: Metadata = {
  title: "Thrift",
  description: "Online stores for independent thrift and vintage sellers.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en-IN"
      className={`${newsreader.variable} ${bodoni.variable} ${barlowCondensed.variable} ${bricolage.variable} ${clash.variable} ${satoshi.variable} ${archivo.variable} ${vt323.variable} ${shrikhand.variable} ${instrumentSans.variable} ${instrumentSerif.variable} ${anton.variable} ${inter.variable} ${plexMono.variable} ${marker.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
