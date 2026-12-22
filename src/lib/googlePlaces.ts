// Places API (New) client. Server only.
//
// COST RULE: this is the Places "Atmosphere" SKU (the `reviews` field). It is
// called by exactly ONE thing: the weekly poller at
// /api/cron/poll-google-reviews. Never import this from a page, layout,
// server component or client component; public pages read GoogleReview and
// BusinessSettings from the database.
//
// The legacy Place Details endpoint returns NOT_FOUND for this listing. The
// new API returns at most 5 reviews, chosen by Google, with no "newest" sort.
export interface PlaceReview {
  id: string;
  authorName: string;
  authorUrl: string | null;
  authorPhotoUri: string | null;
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
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
}

interface ApiPlace {
  rating?: number;
  userRatingCount?: number;
  reviews?: ApiReview[];
}

/** Returns null when Google can't be reached or isn't configured. */
export async function fetchPlaceData(placeId: string | null): Promise<PlaceData | null> {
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
          authorPhotoUri: r.authorAttribution?.photoUri ?? null,
          reviewUrl: r.googleMapsUri ?? null,
          rating: r.rating ?? 0,
          text: r.text?.text ?? r.originalText?.text ?? null,
          publishedAt: new Date(r.publishTime ?? 0),
        }))
        .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime()),
    };
  } catch (err) {
    console.error("Places API fetch failed:", err);
    return null;
  }
}
