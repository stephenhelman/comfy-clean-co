// Live Google reviews from the Places API (New). Server only.
//
// Google's Places policy does not allow saving or caching review content, so
// every call here is `no-store` and nothing is written to the database. React
// cache() only dedupes calls within a single request.
//
// The legacy Place Details endpoint is not an option: it returns NOT_FOUND for
// this listing. The new API returns at most 5 reviews, chosen by Google, and
// has no "newest" sort.
import { cache } from "react";

export interface PlaceReview {
  id: string;
  authorName: string;
  authorUrl: string | null;
  /** Link to this review on Google Maps. */
  reviewUrl: string | null;
  rating: number;
  text: string | null;
  publishedAt: Date;
}

export interface PlaceData {
  /** Google's overall rating across every rating, not just the reviews below. */
  rating: number | null;
  count: number | null;
  /** Newest first, among the reviews Google chose to return. */
  reviews: PlaceReview[];
}

interface ApiText {
  text?: string;
}

interface ApiReview {
  name: string;
  rating?: number;
  text?: ApiText;
  originalText?: ApiText;
  publishTime?: string;
  googleMapsUri?: string;
  authorAttribution?: { displayName?: string; uri?: string };
}

interface ApiPlace {
  rating?: number;
  userRatingCount?: number;
  reviews?: ApiReview[];
}

/** Returns null when Google can't be reached or isn't configured. */
export const getPlaceData = cache(async (placeId: string | null): Promise<PlaceData | null> => {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!placeId || !apiKey) return null;

  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "rating,userRatingCount,reviews",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      console.error("Places API error:", res.status, await res.text());
      return null;
    }
    const place = (await res.json()) as ApiPlace;

    return {
      rating: place.rating ?? null,
      count: place.userRatingCount ?? null,
      reviews: (place.reviews ?? [])
        .map((r) => ({
          id: r.name,
          authorName: r.authorAttribution?.displayName ?? "Google user",
          authorUrl: r.authorAttribution?.uri ?? null,
          reviewUrl: r.googleMapsUri ?? null,
          rating: r.rating ?? 0,
          // Show what the reviewer wrote, not a machine translation.
          text: r.originalText?.text ?? r.text?.text ?? null,
          publishedAt: new Date(r.publishTime ?? 0),
        }))
        .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime()),
    };
  } catch (err) {
    console.error("Places API fetch failed:", err);
    return null;
  }
});
