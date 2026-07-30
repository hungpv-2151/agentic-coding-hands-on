import Image from "next/image";
import { Fragment } from "react";
import { IconTarget } from "@/components/icons";
import { montserrat } from "@/styles/fonts";
import type { AwardDetail } from "@/types/awards";
import { getAwardNameImage } from "@/utils/award-name-images";
import { AwardPrizeBlock, AwardPrizeSeparator, AwardQuantityRow } from "./award-meta-row";

/** Design thumbnail edge; the name graphic is scaled as a % of this. */
const THUMB_SIZE = 336;

export interface AwardCardDetailProps {
  award: AwardDetail;
  /** e.g. "Số lượng giải thưởng:" — locale-supplied. */
  quantityLabel: string;
  /** e.g. "Giá trị giải thưởng:" — locale-supplied. */
  prizeLabel: string;
  /** Word between two prize tiers ("Hoặc"). Only Signature renders a second tier. */
  prizeSeparatorLabel?: string;
  /** Ring side at `lg`+. Cards alternate down the page, starting `left`. */
  imageSide?: "left" | "right";
  /** Trailing rule below the card. The design omits it on the last card. */
  showDivider?: boolean;
}

/** 480×1px rule between content sections (mm:I313:8467;214:2532). */
function SectionRule() {
  return <div className="h-px w-full bg-divider" />;
}

/**
 * One full award record on `/awards` (Figma component set 214:2647 — variant
 * 214:2554 puts the ring left, 214:2646 puts it right). Renders the ring
 * artwork, title, description paragraphs, then the quantity and prize meta
 * rows separated by rules.
 *
 * The root carries `id={award.slug}`: the homepage deep-links `/awards#${slug}`
 * and the category nav scroll-spies on these ids, so they are load-bearing.
 * DOM order is always [ring, content] — that reads sensibly stacked on mobile
 * and `lg:flex-row-reverse` produces the image-left variant without reordering.
 */
export function AwardCardDetail({
  award,
  quantityLabel,
  prizeLabel,
  prizeSeparatorLabel = "Hoặc",
  imageSide = "left",
  showDivider = true,
}: AwardCardDetailProps) {
  const nameImage = getAwardNameImage(award.slug);
  const nameWidthPct = (nameImage.width / THUMB_SIZE) * 100;

  return (
    // mm:313:8467 — 80px between the card body and its trailing rule.
    // `scroll-mt-*` offsets hash navigation (`/awards#${slug}`) and the nav's
    // `scrollIntoView` so the card clears the sticky category nav — the
    // per-element alternative to a global `scroll-padding-top`, which would
    // also apply to routes that have no such nav. Below `lg` the nav is a
    // full-width strip pinned at the top, so the offset must cover its height;
    // at `lg`+ it is a side column and only breathing room is needed.
    <article
      id={award.slug}
      className={`${montserrat.className} flex w-full scroll-mt-[120px] flex-col gap-20 lg:scroll-mt-[72px]`}
    >
      {/* mm:I313:8467;214:2803 */}
      <div
        className={`flex flex-col items-start gap-10 lg:flex-row ${
          imageSide === "right" ? "lg:flex-row-reverse" : ""
        }`}
      >
        {/* mm:I313:8467;214:2525 — shared glow ring + per-award name graphic,
            the same composition as the homepage <AwardCard> thumbnail. */}
        <div
          className="relative flex aspect-square w-full max-w-[336px] shrink-0 items-center justify-center self-center overflow-hidden rounded-3xl border-[0.955px] border-gold mix-blend-screen lg:self-start"
          style={{ boxShadow: "0 4px 4px 0 rgba(0,0,0,0.25), 0 0 6px 0 #FAE287" }}
        >
          <Image src="/assets/images/award-bg.png" alt="" fill sizes="336px" className="object-cover" />
          {nameImage.src ? (
            <Image
              src={nameImage.src}
              // Decorative: the award name is already the <h2> two nodes below,
              // so naming this raster too would announce every title twice.
              alt=""
              width={nameImage.width}
              height={nameImage.height}
              className="relative z-10"
              // Scaled as a % of the 336px thumbnail so each award keeps its own
              // design ratio as the card narrows; `height: auto` preserves it.
              //
              // In dev this can still trip next/image's aspect-ratio warning for
              // the very wide graphics. That check compares the *rounded* rendered
              // `img.width`/`img.height` against the declared attributes and warns
              // when exactly one differs (see next/dist/client/image-component.js).
              // With a percentage width the height sometimes rounds back to the
              // declared integer while the width shrank, so only one reads as
              // "modified". Measured ratios match the declared ones to 4 decimals,
              // so this is a false positive — and the check is dev-only.
              style={{ width: `${nameWidthPct}%`, height: "auto" }}
            />
          ) : null}
        </div>

        {/* mm:I313:8467;214:2526 */}
        <div className="flex min-w-0 w-full flex-col gap-8 rounded-2xl backdrop-blur-[32px] lg:flex-1">
          {/* mm:I313:8467;214:2527 — title row and paragraphs share one 24px
              rhythm, which is exactly how the design spaces them. */}
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <span className="shrink-0 text-white">
                <IconTarget width={24} height={24} />
              </span>
              <h2 className="text-2xl font-bold leading-8 text-gold">{award.title}</h2>
            </div>
            {award.description.map((paragraph, index) => (
              <p
                key={index}
                className="text-justify text-base font-bold leading-6 tracking-[0.5px] text-white"
              >
                {paragraph}
              </p>
            ))}
          </div>

          <SectionRule />
          <AwardQuantityRow label={quantityLabel} quantity={award.quantity} />
          <SectionRule />

          {award.prizes.map((prize, index) => (
            <Fragment key={index}>
              {index > 0 ? <AwardPrizeSeparator label={prizeSeparatorLabel} /> : null}
              <AwardPrizeBlock label={prizeLabel} prize={prize} />
            </Fragment>
          ))}
        </div>
      </div>

      {/* mm:I313:8467;214:2771 */}
      {showDivider ? <SectionRule /> : null}
    </article>
  );
}
