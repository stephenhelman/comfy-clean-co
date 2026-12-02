import { cache } from "react";
import { db } from "@/lib/db";
import { PHONE_FALLBACK } from "@/lib/businessInfo";
import { getPlaceData } from "@/lib/googlePlaces";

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
  /** Present on live Google reviews only. */
  authorUrl?: string | null;
  reviewUrl?: string | null;
}

export interface ReviewsData {
  /** Live from the Places API: at most 5, newest first, unfiltered. */
  google: ReviewCard[];
  /** Hand-entered Google reviews and testimonials, newest first. */
  stored: ReviewCard[];
  /** Google's own overall figures; null when Google can't be reached. */
  rating: number | null;
  count: number | null;
  placeId: string | null;
}

const authorKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * Reviews for public display. Poller rows (source = "poll") are saved copies of
 * Places content, so they are never shown; the live call replaces them. A
 * hand-entered copy of a review Google is already returning is dropped.
 */
export const getReviewsData = cache(async (): Promise<ReviewsData> => {
  let placeId: string | null = null;
  let rows: ReviewCard[] = [];

  try {
    const [bs, reviews] = await Promise.all([
      db.businessSettings.findFirst({ select: { googlePlaceId: true } }),
      db.googleReview.findMany({
        where: { source: { in: ["manual_google", "testimonial"] } },
        orderBy: { publishedAt: "desc" },
        select: { id: true, source: true, authorName: true, rating: true, text: true, publishedAt: true },
      }),
    ]);
    placeId = bs?.googlePlaceId ?? null;
    rows = reviews.map(({ source, ...r }) => ({ ...r, isGoogle: source === "manual_google" }));
  } catch (err) {
    console.error("Stored reviews read failed:", err);
  }

  const place = await getPlaceData(placeId);
  const google = (place?.reviews ?? []).map((r) => ({ ...r, isGoogle: true }));
  const liveAuthors = new Set(google.map((r) => authorKey(r.authorName)));

  return {
    google,
    stored: rows.filter((r) => !(r.isGoogle && liveAuthors.has(authorKey(r.authorName)))),
    rating: place?.rating ?? null,
    count: place?.count ?? null,
    placeId,
  };
});

/**
 * Home-page selection: live Google reviews at 4 stars and up. Falls back to
 * stored ones so the section survives a Google outage.
 */
export function pickHomeReviews({ google, stored }: ReviewsData): { reviews: ReviewCard[]; live: boolean } {
  const live = google.filter((r) => r.rating >= 4);
  if (live.length > 0) return { reviews: live, live: true };
  return { reviews: stored.filter((r) => r.rating >= 4).slice(0, 5), live: false };
}
