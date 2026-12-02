import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import StarRating from "./StarRating";
import { GoogleReviewMark } from "./GoogleBadge";
import type { ReviewCard } from "@/lib/businessData";

interface ReviewFigureProps {
  review: ReviewCard;
  locale: string;
  viewOnGoogleLabel: string;
  /** Truncate long text (carousel). */
  clamp?: boolean;
}

const linkClass = "underline-offset-2 hover:underline";

/**
 * One review. Live Google reviews link the author's profile and the review
 * itself, as Google's attribution rules require.
 */
export default function ReviewFigure({ review, locale, viewOnGoogleLabel, clamp }: ReviewFigureProps) {
  return (
    <figure className="flex h-full flex-col rounded-2xl border border-gray-200/80 bg-brand-off-white p-6 shadow-sm">
      <StarRating rating={review.rating} className="mb-3" />
      {review.text && (
        <blockquote
          className={`mb-5 flex-1 font-inter text-sm leading-relaxed text-brand-navy-dark/90 ${clamp ? "line-clamp-6" : ""}`}
        >
          {review.text}
        </blockquote>
      )}
      <figcaption className="mt-auto flex items-center justify-between gap-3 border-t border-gray-200/70 pt-4">
        <span className="font-poppins text-sm font-bold text-brand-navy">
          {review.authorUrl ? (
            <a href={review.authorUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
              {review.authorName}
            </a>
          ) : (
            review.authorName
          )}
        </span>
        <span className="flex flex-col items-end gap-1 text-right">
          {review.isGoogle && <GoogleReviewMark />}
          <span className="font-inter text-xs text-brand-navy-dark/60">
            {formatDistanceToNow(review.publishedAt, { addSuffix: true, locale: locale === "es" ? es : undefined })}
          </span>
          {review.reviewUrl && (
            <a
              href={review.reviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`font-inter text-xs text-brand-green-dark ${linkClass}`}
            >
              {viewOnGoogleLabel}
            </a>
          )}
        </span>
      </figcaption>
    </figure>
  );
}
