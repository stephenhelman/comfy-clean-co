import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import SectionLabel from "@/components/ui/SectionLabel";
import Reveal from "@/components/ui/Reveal";
import StarRating from "@/components/reviews/StarRating";
import GoogleBadge from "@/components/reviews/GoogleBadge";
import ReviewsCarousel from "@/components/reviews/ReviewsCarousel";
import { getReviewsData, pickHomeReviews } from "@/lib/businessData";
import { GOOGLE_WRITE_REVIEW_URL } from "@/lib/businessInfo";

/**
 * Home-page social proof: a carousel of live Google reviews, Google's overall
 * rating, a link to the full Reviews page and a "Review us on Google" CTA.
 * Renders nothing when there are no reviews to show (the dedicated page owns
 * the empty state).
 */
export default async function HomeReviews({ locale }: { locale: string }) {
  const data = await getReviewsData();
  const { reviews, live } = pickHomeReviews(data);
  if (reviews.length === 0) return null;

  const { rating, count } = data;

  const t = await getTranslations({ locale, namespace: "reviews" });

  return (
    <section className="section-py bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionLabel text={t("label")} />
        <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-section max-w-2xl font-poppins font-bold text-brand-navy">
            {t("homeHeadline")}
          </h2>
          {rating != null && (
            <div className="flex items-center gap-3">
              <span className="font-poppins text-3xl font-extrabold text-brand-navy">{rating.toFixed(1)}</span>
              <div>
                <StarRating rating={rating} />
                {count != null && count > 0 && (
                  <p className="mt-1 font-inter text-xs text-brand-navy-dark/70">{t("ratingCount", { count })}</p>
                )}
              </div>
            </div>
          )}
        </div>

        {live && <p className="mb-5 font-inter text-xs text-brand-navy-dark/60">{t("homeNotice")}</p>}
        <Reveal>
          <ReviewsCarousel
            reviews={reviews}
            locale={locale}
            labels={{ prev: t("prev"), next: t("next"), viewOnGoogle: t("viewOnGoogle") }}
          />
        </Reveal>

        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <Link
            href={`/${locale}/reviews`}
            className="group inline-flex items-center gap-1.5 font-poppins text-sm font-bold uppercase tracking-wider text-brand-green-dark transition-colors hover:text-brand-green"
          >
            {t("readAll")}
            <ArrowRight
              size={15}
              className="transition-transform duration-200 ease-out-quart group-hover:translate-x-0.5"
            />
          </Link>
          <GoogleBadge label={t("reviewUsCta")} href={GOOGLE_WRITE_REVIEW_URL} />
        </div>
      </div>
    </section>
  );
}
