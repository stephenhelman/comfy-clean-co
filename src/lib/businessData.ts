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

/** Sources that count as genuinely Google-originated for badge + aggregate. */
export const GOOGLE_SOURCES = ["poll", "manual_google"] as const;

export interface ReviewCard {
  id: string;
  authorName: string;
  rating: number;
  text: string | null;
  publishedAt: Date;
  /** True for genuinely Google-sourced reviews (poll / manual_google); false for testimonials. */
  isGoogle: boolean;
}

export interface ReviewsData {
  reviews: ReviewCard[];
  rating: number | null;
  count: number | null;
  placeId: string | null;
}

/**
 * Reviews for public display: non-flagged, rating >= 4, newest first, take 8.
 * `isGoogle` is derived from the explicit `source` column (poll / manual_google
 * count as Google; testimonial does not). Read-only — no polling or writes.
 */
export const getReviewsData = cache(async (): Promise<ReviewsData> => {
  try {
    const [bs, reviews] = await Promise.all([
      db.businessSettings.findFirst({
        select: { googleOverallRating: true, googleTotalRatings: true, googlePlaceId: true },
      }),
      db.googleReview.findMany({
        where: { flagged: false, rating: { gte: 4 } },
        orderBy: { publishedAt: "desc" },
        take: 8,
        select: { id: true, source: true, authorName: true, rating: true, text: true, publishedAt: true },
      }),
    ]);
    return {
      reviews: reviews.map(({ source, ...r }) => ({
        ...r,
        isGoogle: source != null && (GOOGLE_SOURCES as readonly string[]).includes(source),
      })),
      rating: bs?.googleOverallRating ?? null,
      count: bs?.googleTotalRatings ?? null,
      placeId: bs?.googlePlaceId ?? null,
    };
  } catch {
    return { reviews: [], rating: null, count: null, placeId: null };
  }
});

export interface GoogleAggregate {
  /** Average rating to one decimal (e.g. 5.0), or null when no qualifying reviews. */
  rating: number | null;
  /** Number of qualifying Google reviews. */
  count: number;
}

/**
 * Live aggregate for the homepage trust stat, computed from GoogleReview rows —
 * NOT from BusinessSettings.googleOverallRating/googleTotalRatings (those are the
 * Places-poll figures, which cap at 5 and undercount the hand-entered rows).
 *
 * Same visibility filter as the carousel (flagged = false, rating >= 4) and only
 * genuinely-Google sources (poll / manual_google). Returns rating = null when
 * there are zero qualifying reviews so the caller can hide the stat.
 */
export const getGoogleReviewAggregate = cache(async (): Promise<GoogleAggregate> => {
  try {
    const agg = await db.googleReview.aggregate({
      where: { flagged: false, rating: { gte: 4 }, source: { in: [...GOOGLE_SOURCES] } },
      _avg: { rating: true },
      _count: { _all: true },
    });
    const count = agg._count._all;
    if (count === 0 || agg._avg.rating == null) return { rating: null, count: 0 };
    return { rating: Math.round(agg._avg.rating * 10) / 10, count };
  } catch {
    return { rating: null, count: 0 };
  }
});
