import { cache } from "react";
import { db } from "@/lib/db";
import { PHONE_FALLBACK } from "@/lib/businessInfo";

/**
 * Server-only reads of admin-managed business info from BusinessSettings.
 * Request-deduped with React cache() so the shared marketing layout can call
 * getBusinessPhone() without N duplicate queries per render.
 */

export const getBusinessPhone = cache(async (): Promise<string> => {
  try {
    const bs = await db.businessSettings.findFirst({ select: { businessPhone: true } });
    return bs?.businessPhone?.trim() || PHONE_FALLBACK;
  } catch {
    return PHONE_FALLBACK;
  }
});

export interface ReviewCard {
  id: string;
  authorName: string;
  rating: number;
  text: string | null;
  publishedAt: Date;
  /** True for Google reviews (live or hand-entered); false for testimonials. */
  isGoogle: boolean;
  /** Google attribution; null on hand-entered rows. */
  authorUrl?: string | null;
  authorPhotoUri?: string | null;
  reviewUrl?: string | null;
}

export interface ReviewsData {
  /** Google reviews saved by the weekly poller (source = "poll"), newest first. */
  google: ReviewCard[];
  /** Hand-entered Google reviews and testimonials, newest first. */
  stored: ReviewCard[];
  /** Google's own overall figures; null until the poller has run. */
  rating: number | null;
  count: number | null;
  placeId: string | null;
}

const authorKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * Reviews for public display, read entirely from the database. Google is only
 * ever called by the weekly poller (/api/cron/poll-google-reviews); nothing on
 * a request path touches the Places API. A hand-entered copy of a review the
 * poller already saved is dropped.
 */
export const getReviewsData = cache(async (): Promise<ReviewsData> => {
  let placeId: string | null = null;
  let rating: number | null = null;
  let count: number | null = null;
  let rows: (ReviewCard & { source: string | null })[] = [];

  try {
    const [bs, reviews] = await Promise.all([
      db.businessSettings.findFirst({
        select: { googlePlaceId: true, googleOverallRating: true, googleTotalRatings: true },
      }),
      db.googleReview.findMany({
        where: { source: { in: ["poll", "manual_google", "testimonial"] } },
        orderBy: { publishedAt: "desc" },
        select: {
          id: true, source: true, authorName: true, rating: true, text: true, publishedAt: true,
          authorPhotoUri: true, authorUri: true, reviewUri: true,
        },
      }),
    ]);
    placeId = bs?.googlePlaceId ?? null;
    rating = bs?.googleOverallRating ?? null;
    count = bs?.googleTotalRatings ?? null;
    rows = reviews.map(({ authorUri, reviewUri, ...r }) => ({
      ...r,
      authorUrl: authorUri,
      reviewUrl: reviewUri,
      isGoogle: r.source !== "testimonial",
    }));
  } catch (err) {
    console.error("Reviews read failed:", err);
  }

  const toCard = (r: ReviewCard & { source: string | null }): ReviewCard => ({ ...r, source: undefined } as ReviewCard);
  const google = rows.filter((r) => r.source === "poll").map(toCard);
  const polledAuthors = new Set(google.map((r) => authorKey(r.authorName)));

  return {
    google,
    stored: rows
      .filter((r) => r.source !== "poll" && !(r.isGoogle && polledAuthors.has(authorKey(r.authorName))))
      .map(toCard),
    rating,
    count,
    placeId,
  };
});

/**
 * Home-page selection: polled Google reviews at 4 stars and up. Falls back to
 * stored ones when none have been polled yet.
 */
export function pickHomeReviews({ google, stored }: ReviewsData): { reviews: ReviewCard[]; live: boolean } {
  const live = google.filter((r) => r.rating >= 4);
  if (live.length > 0) return { reviews: live, live: true };
  return { reviews: stored.filter((r) => r.rating >= 4).slice(0, 5), live: false };
}
