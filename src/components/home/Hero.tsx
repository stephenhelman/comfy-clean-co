import Link from "next/link";
import { getImageProps } from "next/image";
import { getTranslations } from "next-intl/server";
import { ArrowRight, Building2, CalendarCheck, Home, ShieldCheck } from "lucide-react";
import WaveDivider from "@/components/ui/WaveDivider";

interface HeroProps {
  locale: string;
  headline: string;
  subheadline: string;
}

const CHIPS = [
  { key: "residential", Icon: Home },
  { key: "commercial", Icon: Building2 },
  { key: "scheduling", Icon: CalendarCheck },
  { key: "trusted", Icon: ShieldCheck },
] as const;

/**
 * Full-bleed hero. The photo is art-directed by viewport: a `<picture>` (built from
 * next/image's getImageProps) picks one source by viewport — portrait crop below
 * `lg`, wide plate from `lg` — so each viewport downloads only its own asset. All copy is real HTML over the image — nothing baked in.
 *
 * The CTA is a relative link (`?source=home-hero#book`): the fragment scrolls to
 * the booking section, the query carries the lead source (read by BookingForm),
 * and the relative href keeps the current locale.
 */
export default async function Hero({ locale, headline, subheadline }: HeroProps) {
  const t = await getTranslations({ locale, namespace: "hero" });
  const common = { alt: "", fill: true, priority: true } as const;
  const { props: desktop } = getImageProps({
    ...common,
    src: "/images/hero-maria-desktop.jpg",
    sizes: "100vw",
  });
  const { props: mobile } = getImageProps({
    ...common,
    src: "/images/hero-maria-mobile.jpg",
    sizes: "100vw",
  });

  return (
    <section className="relative isolate flex items-end overflow-hidden bg-brand-navy-dark lg:min-h-[min(88vh,52rem)] lg:items-center">
      {/* Photo block: top of the section on portrait layouts (text starts below her face), full-bleed from lg */}
      <div className="absolute inset-x-0 top-0 -z-10 h-[133vw] max-h-[44rem] lg:inset-0 lg:h-auto lg:max-h-none">
        {/* Art-directed plate: <picture> picks one source by viewport, so mobile never fetches the desktop asset */}
        <picture>
          <source media="(min-width: 1024px)" srcSet={desktop.srcSet} sizes={desktop.sizes} />
          <source srcSet={mobile.srcSet} sizes={mobile.sizes} />
          <img
            {...mobile}
            alt={t("imageAlt")}
            className="absolute inset-0 h-full w-full object-cover object-top lg:object-[75%_center]"
          />
        </picture>

        {/* Legibility scrims: fades into navy under the stacked text, left-to-right from lg */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-brand-navy-dark via-brand-navy-dark/95 via-37% to-transparent to-60% lg:bg-gradient-to-r lg:from-brand-navy-dark lg:via-brand-navy-dark/88 lg:via-45% lg:to-transparent lg:to-78%"
        />
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-16 pt-[min(88vw,32rem)] sm:px-6 lg:py-24 lg:pt-24 lg:px-8">
        <div className="flex max-w-xl flex-col items-start">
          <div className="hero-in">
            <p className="mb-3 font-poppins text-xs font-bold uppercase tracking-[0.18em] text-brand-green-light sm:mb-4">
              {t("eyebrow")}
            </p>
          </div>

          <div className="hero-in" style={{ "--hero-delay": "60ms" } as React.CSSProperties}>
            <h1 className="mb-4 text-balance font-poppins text-[2.125rem] font-extrabold leading-[1.05] tracking-[-0.025em] text-white sm:text-display sm:mb-5">
              {headline}
            </h1>
          </div>

          <div className="hero-in" style={{ "--hero-delay": "120ms" } as React.CSSProperties}>
            <p className="mb-6 hidden max-w-xl text-pretty font-inter text-lg leading-relaxed text-white/90 min-[400px]:block">
              {subheadline}
            </p>
          </div>

          <div className="hero-in" style={{ "--hero-delay": "180ms" } as React.CSSProperties}>
            <ul className="mb-6 flex flex-wrap gap-1.5 sm:mb-8 sm:gap-2">
              {CHIPS.map(({ key, Icon }) => (
                <li
                  key={key}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-brand-navy-dark/60 px-3 py-1.5 font-inter text-sm font-medium text-white"
                >
                  <Icon size={15} aria-hidden="true" className="text-brand-green-light" />
                  {t(`chips.${key}`)}
                </li>
              ))}
            </ul>
          </div>

          <div className="hero-in" style={{ "--hero-delay": "240ms" } as React.CSSProperties}>
            <div className="flex flex-col items-start gap-4">
              <Link
                href="?source=home-hero#book"
                className="press inline-flex items-center justify-center rounded-lg bg-brand-green px-7 py-3.5 font-poppins text-sm font-bold uppercase tracking-wider text-white transition-colors hover:bg-brand-green-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {t("cta_estimate")}
              </Link>
              <Link
                href={`/${locale}/services`}
                className="group inline-flex items-center gap-1.5 font-inter text-sm font-medium text-white/85 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                {t("cta_secondary")}
                <ArrowRight
                  size={14}
                  aria-hidden="true"
                  className="transition-transform duration-200 ease-out-quart [@media(hover:hover)]:group-hover:translate-x-0.5"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Wave motif — drips the photo into the green WhyUs band */}
      <WaveDivider fill="var(--color-brand-green)" className="absolute inset-x-0 bottom-0 -mb-px" />
    </section>
  );
}
