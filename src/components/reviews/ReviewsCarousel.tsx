"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ReviewFigure from "./ReviewFigure";
import type { ReviewCard } from "@/lib/businessData";

interface ReviewsCarouselProps {
  reviews: ReviewCard[];
  locale: string;
  labels: { prev: string; next: string; viewOnGoogle: string };
}

/**
 * Lightweight CSS scroll-snap carousel (no JS animation dependency). Prev/next
 * scroll by one card; keyboard-operable buttons; honors reduced motion by using
 * instant scrolling when requested.
 */
export default function ReviewsCarousel({ reviews, locale, labels }: ReviewsCarouselProps) {
  const trackRef = useRef<HTMLUListElement>(null);

  function scrollByCards(dir: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>("[data-review-card]");
    const amount = card ? card.offsetWidth + 24 : track.clientWidth * 0.8;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: dir * amount, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <div className="relative">
      <ul
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {reviews.map((r) => (
          <li
            key={r.id}
            data-review-card
            className="w-[85%] shrink-0 snap-start sm:w-[360px]"
          >
            <ReviewFigure review={r} locale={locale} viewOnGoogleLabel={labels.viewOnGoogle} clamp />
          </li>
        ))}
      </ul>

      {reviews.length > 1 && (
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => scrollByCards(-1)}
            aria-label={labels.prev}
            className="press flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 bg-white text-brand-navy transition-colors hover:border-brand-green hover:text-brand-green"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => scrollByCards(1)}
            aria-label={labels.next}
            className="press flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 bg-white text-brand-navy transition-colors hover:border-brand-green hover:text-brand-green"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
