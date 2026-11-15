"use client";

import Image from "next/image";
import { useRef } from "react";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { ArrowButton } from "@/components/ui/ArrowButton";
import { reviews, type Review } from "@/data/reviews";
import { preferredScrollBehavior } from "@/lib/useReducedMotionSafe";

function ReviewSlide({ review }: { review: Review }) {
  if (review.image) {
    return (
      <Image
        src={review.image}
        alt={review.source ? `Review from ${review.source}` : "Customer review screenshot"}
        fill
        sizes="280px"
        className="object-cover"
      />
    );
  }

  if (review.quote) {
    return (
      <blockquote className="flex h-full flex-col justify-between p-5 text-sm text-white">
        <p>{review.quote}</p>
        {review.source && <footer className="text-concrete">{review.source}</footer>}
      </blockquote>
    );
  }

  return (
    <div className="flex h-full items-center justify-center border border-dashed border-white/25 p-6 text-center text-xs">
      Placeholder. A real customer review screenshot goes here.
    </div>
  );
}

export function Reviews() {
  const list = useRef<HTMLUListElement>(null);

  const move = (direction: 1 | -1) => {
    const first = list.current?.firstElementChild as HTMLElement | null;
    if (!first) return;
    list.current?.scrollBy({
      left: direction * (first.offsetWidth + 12),
      behavior: preferredScrollBehavior(),
    });
  };

  return (
    <section aria-labelledby="reviews-title" className="pb-20 md:pb-28">
      <div className="flex items-end justify-between gap-4 px-5 md:px-10">
        <SplitReveal id="reviews-title" className="font-heading text-section text-white" lineClassName="chrome-text chrome-line">
          Reviews
        </SplitReveal>
        <div className="flex gap-2">
          <ArrowButton direction="previous" label="Previous reviews" onClick={() => move(-1)} />
          <ArrowButton direction="next" label="Next reviews" onClick={() => move(1)} />
        </div>
      </div>
      <ul
        ref={list}
        tabIndex={0}
        aria-label="Customer reviews, scrolls sideways"
        className="no-scrollbar mt-10 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 md:scroll-px-10 md:px-10"
      >
        {reviews.map((review) => (
          <li key={review.id} className="glass relative aspect-[3/4] w-70 shrink-0 snap-start">
            <ReviewSlide review={review} />
          </li>
        ))}
      </ul>
    </section>
  );
}
