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

/** Google profile photo, or the name's initial when there is none (hand-entered rows). */
function Avatar({ name, src }: { name: string; src?: string | null }) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- Google-hosted avatar, tiny
      <img
        src={src}
        alt=""
        width={32}
        height={32}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="h-8 w-8 shrink-0 rounded-full bg-gray-200 object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-navy/10 font-poppins text-sm font-bold text-brand-navy"
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

/**
 * One review. Google reviews show the author's photo and name (linked to their
 * profile) and a View on Google link, as Google's attribution rules require.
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
        <span className="flex min-w-0 items-center gap-2.5 font-poppins text-sm font-bold text-brand-navy">
          {review.isGoogle && <Avatar name={review.authorName} src={review.authorPhotoUri} />}
          <span className="min-w-0 truncate">
            {review.authorUrl ? (
              <a href={review.authorUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {review.authorName}
              </a>
            ) : (
              review.authorName
            )}
          </span>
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
