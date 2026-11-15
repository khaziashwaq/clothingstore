import { Countdown } from "@/components/Countdown";
import { Magnetic } from "@/components/motion/Magnetic";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { drop } from "@/data/drop";
import { site } from "@/lib/site";

export function DropBanner() {
  return (
    <section
      aria-labelledby="drop-title"
      className="relative isolate overflow-hidden bg-brand px-5 py-20 text-white md:px-10 md:py-32"
    >
      <span
        aria-hidden
        className="logo-mark absolute top-1/2 -right-[12vw] -z-10 w-[92vw] -translate-y-1/2 text-white/10"
      />
      <div className="grid items-end gap-12 lg:grid-cols-[1fr_auto]">
        <SplitReveal id="drop-title" className="font-heading text-section max-w-[16ch]">
          {drop.headline}
        </SplitReveal>
        <div className="flex flex-col gap-3">
          <Countdown target={drop.date} />
          <Magnetic>
            <a
              href={site.dm}
              target="_blank"
              rel="noreferrer"
              className="mono-label flex min-h-14 items-center justify-center bg-ink px-8 font-bold text-white hover:bg-white hover:text-ink"
            >
              PRE-BOOK
            </a>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}
