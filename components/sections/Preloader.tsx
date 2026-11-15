"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { markReady } from "@/lib/ready";

const SEEN_KEY = "ssncee-preloaded";

// Runs before first paint so repeat visits never flash the overlay.
const SKIP_SCRIPT = `try{if(sessionStorage.getItem("${SEEN_KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.preloaded="1"}}catch(e){}`;

export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element || document.documentElement.dataset.preloaded) {
      markReady();
      return;
    }

    const count = { value: 0 };
    const timeline = gsap.timeline({
      onComplete: () => {
        element.style.display = "none";
        sessionStorage.setItem(SEEN_KEY, "1");
      },
    });
    timeline
      .to(count, {
        value: 100,
        duration: 1.5,
        ease: "power2.inOut",
        onUpdate: () => {
          if (counter.current) {
            counter.current.textContent = String(Math.round(count.value)).padStart(3, "0");
          }
        },
      })
      .fromTo(
        fill.current,
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0% 0 0)", duration: 1.5, ease: "power2.inOut" },
        0,
      )
      .to("[data-preloader-content]", { opacity: 0, duration: 0.25 }, "+=0.1")
      .add(markReady)
      .to("[data-panel=top]", { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "expo.inOut" })
      .to(
        "[data-panel=bottom]",
        { clipPath: "inset(100% 0 0 0)", duration: 0.9, ease: "expo.inOut" },
        "<",
      );

    return () => {
      timeline.kill();
    };
  }, []);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SKIP_SCRIPT }} />
      <div ref={root} className="preloader" aria-hidden>
        <div data-panel="top" className="absolute inset-x-0 top-0 h-1/2 bg-ink" />
        <div data-panel="bottom" className="absolute inset-x-0 bottom-0 h-1/2 bg-ink" />
        <div data-preloader-content className="absolute inset-0">
          <div className="absolute top-1/2 left-1/2 w-[min(58vw,26rem)] -translate-1/2">
            <span className="logo-mark text-white/15" />
            <span ref={fill} className="logo-mark logo-mark--chrome absolute inset-0" />
          </div>
          <span
            ref={counter}
            className="absolute bottom-6 left-5 font-mono text-5xl font-bold text-white tabular-nums md:left-10 md:text-7xl"
          >
            000
          </span>
        </div>
      </div>
    </>
  );
}
