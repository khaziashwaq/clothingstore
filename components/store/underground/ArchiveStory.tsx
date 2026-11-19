import Link from "next/link";
import type { Storefront } from "@/lib/storefront/catalog";
import { ARCHIVE_DEFAULTS } from "@/lib/storefront/settings";

/** The brand statement: short and confident, the owner's words when they've written them. */
export function ArchiveStory({ storefront }: { storefront: Storefront }) {
  const story = storefront.settings.branding.story;
  const heading = story.heading || ARCHIVE_DEFAULTS.storyHeading;
  const body = story.body ? story.body.split(/\n{2,}/)[0] : ARCHIVE_DEFAULTS.storyBody;
  return (
    <section aria-labelledby="story-heading" className="relative mx-auto max-w-[1440px] overflow-hidden px-4 pt-24 md:px-8 md:pt-32">
      <div className="relative grid grid-cols-12 gap-x-6 gap-y-8 border-y-2 border-ink py-14 md:py-20">
        <span aria-hidden className="ua-halftone pointer-events-none absolute -top-10 right-[-4rem] size-72 rounded-full text-[var(--rust)] opacity-35 md:size-[26rem]" />
        <p className="ua-mono col-span-12 text-ink-soft md:col-span-2">Who we are</p>
        <h2 id="story-heading" className="display relative col-span-12 text-[clamp(2.8rem,7.5vw,7rem)] [text-wrap:balance] md:col-span-9">{heading}</h2>
        <div className="relative col-span-12 flex flex-col gap-6 md:col-span-6 md:col-start-3">
          <p className="text-xl leading-relaxed">{body}</p>
          <Link href="/about" className="ua-promo inline-flex min-h-11 w-fit items-center gap-2 border-b-2 border-[var(--rust)] text-lg">
            Read our story
            <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
