"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { ScrambleText } from "@/components/ui/ScrambleText";
import { onReady } from "@/lib/ready";
import { site } from "@/lib/site";

const WORD_POSITION = "absolute inset-x-0 top-[calc(33svh-7.5vw)] md:top-[17svh]";

export function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia(root);
    let stopWaiting = () => {};

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const scrollTrigger = {
        trigger: root.current,
        start: "top top",
        end: "bottom top",
        scrub: true,
      };
      gsap.to("[data-scrub=figure]", { scale: 1.16, yPercent: 3, ease: "none", scrollTrigger });
      gsap.to("[data-scrub=word]", { yPercent: -60, ease: "none", scrollTrigger });

      gsap.set("[data-enter=figure]", { yPercent: 7, scale: 1.05 });
      // Transform only: hiding the wordmark would delay the page's largest paint.
      gsap.set("[data-enter=word]", { yPercent: 26 });
      stopWaiting = onReady(() => {
        gsap.to("[data-enter=figure]", { yPercent: 0, scale: 1, duration: 1.6, ease: "expo.out" });
        gsap.to("[data-enter=word]", {
          yPercent: 0,
          duration: 1.4,
          ease: "expo.out",
          delay: 0.08,
        });
      });
    });

    media.add("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)", () => {
      const layer = (selector: string, axis: "x" | "y") =>
        gsap.quickTo(selector, axis, { duration: 1, ease: "power3" });
      const figureX = layer("[data-depth=figure]", "x");
      const figureY = layer("[data-depth=figure]", "y");
      const wordX = layer("[data-depth=word]", "x");
      const wordY = layer("[data-depth=word]", "y");
      const onMove = (event: PointerEvent) => {
        const x = event.clientX / window.innerWidth - 0.5;
        const y = event.clientY / window.innerHeight - 0.5;
        figureX(x * 26);
        figureY(y * 12);
        wordX(x * -38);
        wordY(y * -14);
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      return () => window.removeEventListener("pointermove", onMove);
    });

    return () => {
      stopWaiting();
      media.revert();
    };
  }, []);

  return (
    <section ref={root} className="relative isolate h-svh min-h-[34rem] overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(58%_62%_at_50%_44%,rgb(0_112_188/0.95),rgb(20_40_190/0.5)_48%,transparent_78%)]"
      />

      <div className={WORD_POSITION}>
        <div data-depth="word">
          <div data-scrub="word">
            <div data-enter="word">
              <h1 className="hero-word chrome-text">SSNCEE</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex justify-center">
        <div data-depth="figure">
          <div data-scrub="figure" className="origin-bottom">
            <div data-enter="figure" className="origin-bottom">
              <div className="hero-figure relative aspect-[1080/1433] h-[74svh] md:h-[90svh]">
                <Image
                  src="/brand/hero-figure.png"
                  alt="Portrait of a model in black sunglasses, chrome rings and a silver grill"
                  fill
                  preload
                  fetchPriority="high"
                  sizes="(min-width: 768px) 70vh, 100vw"
                  className="object-contain object-bottom"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={`${WORD_POSITION} pointer-events-none`} aria-hidden>
        <div data-depth="word">
          <div data-scrub="word">
            <div data-enter="word">
              <p className="hero-word hero-word--outline">SSNCEE</p>
            </div>
          </div>
        </div>
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-linear-to-t from-ink to-transparent"
      />

      <div className="mono-label absolute inset-x-5 bottom-6 flex items-end justify-between gap-6 text-white md:inset-x-10 md:bottom-8">
        <ScrambleText text="ARCHIVE / VINTAGE / REWORKED" className="block max-w-[14rem] md:max-w-none" />
        <p className="text-right">
          Est. 2022, India
          <br />
          <a
            href={site.instagram}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-end underline underline-offset-4 hover:text-glow"
          >
            @ssncee
          </a>
        </p>
      </div>
    </section>
  );
}
