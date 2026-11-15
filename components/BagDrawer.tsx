"use client";

import Image from "next/image";
import Link from "next/link";
import { useBag } from "@/components/providers/BagProvider";
import { Sheet } from "@/components/ui/Sheet";
import { BLUR_DATA_URL, formatPrice, site } from "@/lib/site";

export function BagDrawer() {
  const { items, remove, isOpen, close } = useBag();
  const total = items.reduce((sum, item) => sum + (item.price ?? 0), 0);

  const copyList = () => {
    const list = items.map((i) => `${i.brand} ${i.name} (${formatPrice(i.price)})`).join("\n");
    void navigator.clipboard?.writeText(`I'd like to cop:\n${list}`).catch(() => undefined);
  };

  return (
    <Sheet open={isOpen} onClose={close} label="Your bag">
      <div className="flex flex-1 flex-col gap-6 px-5 pb-8 md:px-8">
        <h2 className="font-title text-3xl text-white">Your bag</h2>

        {items.length === 0 ? (
          <div className="flex flex-col items-start gap-2">
            <p>Your bag is empty. Add a piece from the shop and it will show up here.</p>
            <Link
              href="/#shop"
              onClick={close}
              className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 hover:text-glow"
            >
              Browse the shop
            </Link>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-white/10">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4 py-4">
                  <div className="relative h-24 w-20 shrink-0 bg-concrete">
                    <Image
                      src={item.images[0]}
                      alt=""
                      fill
                      sizes="80px"
                      placeholder="blur"
                      blurDataURL={BLUR_DATA_URL}
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col items-start gap-1 text-sm">
                    <p className="font-subhead text-white">
                      {item.brand} {item.name}
                    </p>
                    <p className="mono-label">{formatPrice(item.price)}</p>
                    <button
                      type="button"
                      onClick={() => remove(item.id)}
                      className="mt-auto inline-flex min-h-11 items-center text-xs underline underline-offset-4 hover:text-glow"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-auto flex flex-col gap-3">
              <p className="flex justify-between text-white">
                <span>Total</span>
                <span className="font-mono">{formatPrice(total)}</span>
              </p>
              <a
                href={site.dm}
                target="_blank"
                rel="noreferrer"
                onClick={copyList}
                className="mono-label flex min-h-14 items-center justify-center bg-glow px-6 font-bold text-ink hover:bg-white"
              >
                DM TO COP
              </a>
              <p className="text-xs">
                Orders are confirmed over Instagram. This button copies your list so you can paste
                it into the DM.
              </p>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}
