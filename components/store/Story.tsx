import Image from "next/image";
import Link from "next/link";
import { imageUrl, type Storefront } from "@/lib/storefront/catalog";
import { EDITORIAL_DEFAULTS } from "@/lib/storefront/settings";
import { Parallax } from "./Parallax";
import { Reveal } from "./Reveal";

export function Story({ storefront, image }: { storefront: Storefront; image: string | null }) {
  const story = storefront.settings.branding.story;
  const heading = story.heading || EDITORIAL_DEFAULTS.storyHeading;
  const body = story.body || EDITORIAL_DEFAULTS.storyBody;
  return (
    <section aria-labelledby="story-heading" className="scroll-tint mt-28 bg-accent py-24 text-accent-ink md:py-32">
      <div className="mx-auto grid max-w-[1440px] grid-cols-12 items-center gap-6 px-4 md:px-8">
        <Reveal className="col-span-12 md:col-span-7">
          <h2 id="story-heading" className="display text-[clamp(3rem,8vw,8rem)] leading-[0.9] [text-wrap:balance]">{heading}</h2>
        </Reveal>
        <div className="col-span-12 flex flex-col gap-6 md:col-span-4 md:col-start-9">
          {image && (
            <Parallax strength={0.06}>
              <div className="scroll-unveil relative aspect-[3/4] w-2/3 overflow-hidden md:w-full">
                <Image src={imageUrl(image)} alt="" fill sizes="(min-width: 768px) 30vw, 66vw" className="scroll-unveil-photo object-cover" />
              </div>
            </Parallax>
          )}
          <p className="text-lg leading-relaxed opacity-90">{body.split(/\n{2,}/)[0]}</p>
          <Link href="/about" className="nav-link label inline-flex min-h-11 w-fit items-center">Our story</Link>
        </div>
      </div>
    </section>
  );
}
