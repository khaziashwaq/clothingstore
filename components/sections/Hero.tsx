"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { ScrambleText } from "@/components/ui/ScrambleText";

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const wordmark = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const scrollTrigger = {
        trigger: root.current,
        start: "top top",
        end: "bottom top",
        scrub: true,
      };
      gsap.to(photo.current, { yPercent: 14, ease: "none", scrollTrigger });
      gsap.to(wordmark.current, { yPercent: -70, ease: "none", scrollTrigger });
    });
    return () => media.revert();
  }, []);

  return (
    <section ref={root} className="relative h-svh min-h-[32rem] overflow-hidden">
      <div ref={photo} className="absolute inset-x-0 -top-[8%] h-[116%] will-change-transform">
        <Image
          src="/brand/hero.jpg"
          alt="Portrait lit in electric blue"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[52%_30%]"
        />
      </div>
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_40%,rgb(59_160_255/0.18),transparent_60%),linear-gradient(180deg,transparent_55%,var(--color-ink)_100%)]"
      />

      <div
        ref={wordmark}
        className="absolute inset-x-0 bottom-0 px-3 pb-8 will-change-transform md:px-6 md:pb-10"
      >
        <ScrambleText
          text="ARCHIVE / VINTAGE / REWORKED"
          className="mb-2 block pl-1 text-xs text-white md:mb-3 md:text-base"
        />
        <h1 className="font-heading chrome-text animate-wordmark text-[19vw] leading-[0.9] whitespace-nowrap">
          SSNCEE
        </h1>
      </div>
    </section>
  );
}
