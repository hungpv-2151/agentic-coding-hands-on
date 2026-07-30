import Image from "next/image";
import { montserrat } from "@/styles/fonts";

export interface AwardsHeroProps {
  /** Small centred line above the rule. */
  caption?: string;
  /** Page heading, rendered as the `<h1>`. */
  title?: string;
}

/**
 * `/awards` keyvisual (Figma nodes 313:8437 artwork + 313:8439 cover gradient,
 * 313:8450 Root Further logo, 313:8453 title block).
 *
 * The artwork is full-bleed and pulled up by the header's height (`-top-20`,
 * header is `h-20`) so it runs behind the translucent header exactly as the
 * design shows, while the content stays in normal flow. `object-position`
 * targets the lower-middle band of the shared keyvisual raster, which is the
 * crop Figma uses here — the homepage hero shows a different band of the same
 * image, so the asset is reused rather than duplicated.
 *
 * Padding reproduces the design's 96px top / 120px bottom on the `Bìa` frame,
 * so callers stack sections directly with no extra gap.
 */
export function AwardsHero({
  caption = "Sun* Annual Awards 2025",
  title = "Hệ thống giải thưởng SAA 2025",
}: AwardsHeroProps) {
  return (
    <section className={`${montserrat.className} relative`}>
      {/* mm:313:8437 + mm:313:8439 */}
      <div className="pointer-events-none absolute inset-x-0 -top-20 z-0 h-[627px] overflow-hidden">
        <Image
          src="/assets/images/hero-keyvisual-bg.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_61%]"
        />
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(0deg, #00101A -4.23%, rgba(0,19,32,0) 52.79%)" }}
        />
      </div>

      <div className="relative z-10 mx-auto flex max-w-[1224px] flex-col gap-30 px-6 pt-24 pb-30 sm:px-10 lg:px-9">
        {/* mm:2789:12915 */}
        <Image
          src="/assets/images/root-further-logo.png"
          alt="Root Further"
          width={451}
          height={200}
          priority
          className="h-auto w-[240px] sm:w-[300px] lg:w-[338px]"
        />

        {/* mm:313:8453 */}
        <div className="flex flex-col gap-4">
          {/* mm:313:8454 */}
          <p className="text-center text-2xl font-bold leading-8 text-white">{caption}</p>
          {/* mm:313:8455 */}
          <div className="h-px w-full bg-divider" />
          {/* mm:313:8457 */}
          <h1 className="text-center text-[32px] font-bold leading-10 tracking-[-0.25px] text-gold sm:text-[44px] sm:leading-[52px] lg:text-[57px] lg:leading-16">
            {title}
          </h1>
        </div>
      </div>
    </section>
  );
}
