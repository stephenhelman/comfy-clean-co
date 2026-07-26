interface GoogleBadgeProps {
  /** Visible label, e.g. "Reviews from Google" / "via Google". */
  label: string;
  href: string;
}

/** Multi-color Google "G" mark — attribution asset (not a decorative icon). */
export function GoogleG({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/**
 * Compact per-card attribution: marks an individual card as a real Google-sourced
 * review. Only rendered on poller rows — manual testimonials show no Google mark.
 */
export function GoogleReviewMark({ label = "Google" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-inter text-xs text-brand-navy-dark/60">
      <GoogleG size={13} />
      {label}
    </span>
  );
}

/**
 * Required Google attribution when Places review content is shown without a Map.
 * Visually distinguishes the Google-sourced content and links to the business
 * on Google.
 */
export default function GoogleBadge({ label, href }: GoogleBadgeProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="press inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 font-inter text-sm font-medium text-brand-navy-dark shadow-sm transition-colors hover:border-brand-green"
    >
      <GoogleG />
      {label}
    </a>
  );
}
