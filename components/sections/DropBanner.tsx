import { Countdown } from "@/components/Countdown";
import { drop } from "@/data/drop";
import { site } from "@/lib/site";

export function DropBanner() {
  return (
    <section
      aria-labelledby="drop-title"
      className="grid items-end gap-8 border-b border-white/10 bg-carbon px-5 py-14 md:grid-cols-[1fr_auto] md:gap-14 md:px-10 md:py-20"
    >
      <h2 id="drop-title" className="font-heading max-w-[18ch] text-3xl text-white md:text-5xl">
        {drop.headline}
      </h2>
      <div className="flex flex-col gap-4">
        <Countdown target={drop.date} />
        <a
          href={site.dm}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-12 items-center justify-center bg-glow px-8 text-sm font-bold text-ink hover:bg-white"
        >
          PRE-BOOK
        </a>
      </div>
    </section>
  );
}
