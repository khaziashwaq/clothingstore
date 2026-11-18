import Image from "next/image";
import Link from "next/link";
import { imageUrl, type DiaryEntry, type Storefront } from "@/lib/storefront/catalog";
import { CONDITION_LABELS } from "@/lib/storefront/filters";
import { EDITORIAL_DEFAULTS } from "@/lib/storefront/settings";

const day = (d: DiaryEntry["publishedAt"]) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "";

/**
 * The Thrift Diaries: the store's own words beside a log of what it found
 * lately, dated, with the seller's notes on each piece. Everything here is real
 * listing data; nothing is written for the page.
 */
export function ThriftDiaries({ storefront, entries }: { storefront: Storefront; entries: DiaryEntry[] }) {
  const story = storefront.settings.branding.story;
  const heading = story.heading || EDITORIAL_DEFAULTS.storyHeading;
  const body = (story.body || EDITORIAL_DEFAULTS.storyBody).split(/\n{2,}/)[0];
  return (
    <section aria-labelledby="diaries-heading" className="mt-28 bg-ink py-20 text-paper md:py-28">
      <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 gap-y-12 px-4 md:px-8">
        <div className="col-span-12 flex flex-col gap-6 lg:col-span-5">
          <h2 id="diaries-heading" className="display text-[clamp(3.2rem,8vw,7.5rem)] leading-[0.86]">The Thrift Diaries</h2>
          <p className="caption-italic text-2xl text-[var(--silver)] [text-wrap:balance]">{heading}</p>
          <p className="max-w-md text-lg leading-relaxed text-paper/85">{body}</p>
          <Link href="/about" className="w-fit border-b-2 border-[var(--cherry)] pb-0.5 font-semibold">Read our story</Link>
        </div>
        {entries.length > 0 && (
          <ol aria-label="Recently found" className="col-span-12 flex flex-col border-t border-[var(--concrete)] lg:col-span-6 lg:col-start-7">
            {entries.map((e) => (
              <li key={e.id} className="border-b border-[var(--concrete)]">
                <Link href={`/products/${e.slug}`} className="group grid grid-cols-[4.5rem_1fr] items-start gap-4 py-5 md:grid-cols-[6rem_1fr] md:gap-6">
                  <span className="relative block aspect-[3/4] overflow-hidden bg-paper/10">
                    {e.image && <Image src={imageUrl(e.image)} alt="" fill sizes="96px" className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />}
                  </span>
                  <span className="flex flex-col gap-1.5">
                    <span className="label text-[var(--silver)]"><time dateTime={new Date(e.publishedAt!).toISOString()}>{day(e.publishedAt)}</time>, found</span>
                    <span className="display text-2xl leading-none group-hover:text-[var(--silver)] md:text-3xl">{e.title}</span>
                    <span className="text-paper/80">
                      {[e.description.trim(), `${CONDITION_LABELS[e.condition]} condition.`, e.defects.trim() && `Flaws: ${e.defects.trim()}`].filter(Boolean).join(" ")}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
