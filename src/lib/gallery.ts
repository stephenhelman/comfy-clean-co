// Gallery source of truth for the public site. Rows are managed in the admin
// portal (/gallery); images live in a public Vercel Blob store.
import { db } from "@/lib/db";
import type { GalleryType } from "@/lib/galleryTypes";

export interface GalleryEntry {
  id: string;
  type: GalleryType;
  /** The photo; the "before" shot for before_after. */
  imageUrl: string;
  /** Set for before_after only. */
  afterImageUrl: string | null;
  /** Description in the requested locale. */
  description: string;
}

/**
 * Published items in admin-defined order. Spanish falls back to English when no
 * translation was entered. Returns [] on a read failure so the page shows its
 * empty state instead of erroring.
 */
export async function getGalleryItems(locale: string): Promise<GalleryEntry[]> {
  try {
    const rows = await db.galleryItem.findMany({
      where: { published: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return rows.map((r) => ({
      id: r.id,
      type: r.type as GalleryType,
      imageUrl: r.imageUrl,
      afterImageUrl: r.afterImageUrl,
      description: (locale === "es" && r.descriptionEs) || r.description,
    }));
  } catch (err) {
    console.error("Gallery read failed:", err);
    return [];
  }
}
