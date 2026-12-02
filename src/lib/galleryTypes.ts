// Shared gallery constants. No server imports — safe in client components.

export const GALLERY_TYPES = ["solo", "before_after", "other"] as const;

export type GalleryType = (typeof GALLERY_TYPES)[number];

export const GALLERY_TYPE_LABELS: Record<GalleryType, string> = {
  solo: "Single photo",
  before_after: "Before / after",
  other: "Other",
};

/** Blob pathname prefix every gallery upload lives under. */
export const GALLERY_BLOB_PREFIX = "gallery/";

export const GALLERY_MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
