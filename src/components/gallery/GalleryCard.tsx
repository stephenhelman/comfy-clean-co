import type { GalleryEntry } from "@/lib/gallery";

interface GalleryCardProps {
  item: GalleryEntry;
  labels: { before: string; after: string };
}

/**
 * One gallery card: a before/after pair when there is a second photo, otherwise
 * a single photo. Plain <img> — images are already resized before upload.
 */
export default function GalleryCard({ item, labels }: GalleryCardProps) {
  const shots = item.afterImageUrl
    ? [
        { url: item.imageUrl, label: labels.before },
        { url: item.afterImageUrl, label: labels.after },
      ]
    : [{ url: item.imageUrl, label: null }];

  return (
    <figure className="overflow-hidden rounded-2xl border border-gray-200/80 bg-brand-off-white shadow-sm">
      <div className={`grid ${shots.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
        {shots.map((shot) => (
          <div key={shot.url} className="relative aspect-[4/3] bg-brand-green-pale">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shot.url}
              alt={shot.label ? `${shot.label} — ${item.description}` : item.description}
              loading="lazy"
              className="h-full w-full object-cover"
            />
            {shot.label && (
              <span className="absolute left-2 top-2 rounded-md bg-brand-navy/85 px-2 py-0.5 font-poppins text-[10px] font-bold uppercase tracking-wider text-white">
                {shot.label}
              </span>
            )}
          </div>
        ))}
      </div>
      <figcaption className="px-5 py-4 font-inter text-sm text-brand-navy-dark">{item.description}</figcaption>
    </figure>
  );
}
