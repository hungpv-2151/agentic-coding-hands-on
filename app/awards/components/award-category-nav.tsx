"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { IconTarget } from "@/components/icons";
import { montserrat } from "@/styles/fonts";
import type { AwardSlug } from "@/types/awards";

export interface AwardCategoryNavItem {
  /** Must match the `id` of the matching card (`AwardDetail.slug`). */
  slug: AwardSlug;
  /** Visible label. Long titles wrap naturally in the 178px sticky column. */
  label: string;
}

export interface AwardCategoryNavProps {
  items: AwardCategoryNavItem[];
  /** Accessible name for the landmark, e.g. "Danh mục giải thưởng". */
  ariaLabel: string;
  /** Highlighted before the observer reports; defaults to the first item. */
  initialActiveSlug?: AwardSlug;
}

/**
 * How long to ignore observer callbacks after a click-initiated scroll. A
 * smooth scroll crosses every card between here and the target, which would
 * otherwise walk the highlight through them before settling.
 */
const PROGRAMMATIC_SCROLL_SETTLE_MS = 700;

/**
 * Spy band: from below the sticky nav down to 30% of the viewport. A card is
 * "current" once its top edge reaches that band.
 *
 * This MUST sit at or below the largest resting offset a jumped-to card can
 * have, i.e. the biggest `scroll-mt-*` on `AwardCardDetail` (120px below `lg`,
 * 72px at `lg`+). Otherwise a card parked at 120px never satisfies the band
 * line and the *previous* card stays highlighted — visible both after a tap and
 * on arriving at `/awards#<slug>` from the homepage, where nothing suppresses
 * the spy. 128px clears the mobile offset and still comfortably precedes the
 * next card at either breakpoint.
 */
const SPY_ROOT_MARGIN = "-128px 0px -70% 0px";

/** Top edge of the spy band; must stay in step with SPY_ROOT_MARGIN's top inset. */
const SPY_BAND_TOP_PX = 128;

/** Gold glow lifted from the design's active-item text-shadow (mm:I313:8460;186:1502). */
const ACTIVE_GLOW = "0 4px 4px rgba(0,0,0,0.25), 0 0 6px #FAE287";

/**
 * Sticky category nav for `/awards` (Figma 313:8459; active variant 186:1501,
 * idle variant 186:1433). Scroll-spies the six award cards via
 * `IntersectionObserver` and also jumps to them on click.
 *
 * Below `lg` this becomes a horizontally scrollable strip pinned under the
 * header (the page's only jump navigation, so it stays reachable on phones);
 * at `lg`+ it is the 178px sticky left column from the design.
 *
 * A slug with no matching element on the page is inert — no throw, no console
 * noise: the observer simply skips it and a click falls through to the plain
 * `href`, which the browser resolves to a no-op.
 */
export function AwardCategoryNav({ items, ariaLabel, initialActiveSlug }: AwardCategoryNavProps) {
  const [activeSlug, setActiveSlug] = useState<string>(initialActiveSlug ?? items[0]?.slug ?? "");
  const suppressUntilRef = useRef(0);

  useEffect(() => {
    const targets = items
      .map((item) => document.getElementById(item.slug))
      .filter((element): element is HTMLElement => element !== null);

    if (targets.length === 0) return;

    // Recomputed from live rects rather than from the observer's own entries:
    // entries only cover what just crossed the band, and their geometry is a
    // snapshot. Reading six rects is cheap and always consistent.
    const resolveActive = () => {
      if (Date.now() < suppressUntilRef.current) return;

      // Once the page can scroll no further, the last card is current even
      // though a short final card may never reach the band.
      const scrollBottom = window.scrollY + window.innerHeight;
      if (scrollBottom >= document.documentElement.scrollHeight - 2) {
        setActiveSlug(targets[targets.length - 1].id);
        return;
      }

      // Otherwise: the last card whose top edge has passed the band line.
      let current = targets[0];
      for (const target of targets) {
        if (target.getBoundingClientRect().top <= SPY_BAND_TOP_PX) current = target;
      }
      setActiveSlug(current.id);
    };

    // The observer is used purely as an extra tick source — its entries are
    // deliberately ignored (see `resolveActive` above). It stays despite the
    // rAF scroll listener below catching every scroll-driven crossing, because
    // it also fires on layout shifts that happen WITHOUT a scroll: each card's
    // 336px ring artwork is lazy-loaded, so cards below the fold move as those
    // images arrive. A scroll-only design would leave the highlight stale until
    // the visitor next scrolled.
    const observer = new IntersectionObserver(resolveActive, {
      rootMargin: SPY_ROOT_MARGIN,
      threshold: 0,
    });
    targets.forEach((target) => observer.observe(target));

    // The observer only wakes on band crossings, so it misses the final stretch
    // of scroll after the last card has entered. A passive rAF-throttled
    // listener covers that tail without adding per-frame work.
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        resolveActive();
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [items]);

  const handleClick = useCallback((event: React.MouseEvent<HTMLAnchorElement>, slug: string) => {
    const target = document.getElementById(slug);
    if (!target) return;

    event.preventDefault();
    suppressUntilRef.current = Date.now() + PROGRAMMATIC_SCROLL_SETTLE_MS;
    setActiveSlug(slug);

    // No manual offset arithmetic: `scrollIntoView` honours `scroll-margin-top`
    // on the target, and each card carries its own (`scroll-mt-[120px]`,
    // `lg:scroll-mt-[72px]` in `award-card-detail.tsx`). Deliberately NOT
    // `scroll-padding-top` on <html> — see the note in `app/globals.css`.
    //
    // INVARIANT: `SPY_BAND_TOP_PX` must stay >= the largest of those offsets, or
    // a card parked at its resting position never satisfies the band line and
    // the previous award keeps the highlight.
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
  }, []);

  return (
    <nav
      aria-label={ariaLabel}
      // Below `lg` this pins flush to the top (`top-0`): the site header is
      // `relative`, not sticky, so it scrolls away and there is nothing for the
      // strip to sit beneath — an offset here would leave a dead band with card
      // content sliding through it. At `lg`+ it is the design's 178px sticky
      // left column, where a 96px inset is the intended breathing room.
      className={`${montserrat.className} sticky top-0 z-10 -mt-2 flex w-full shrink-0 flex-row gap-2 overflow-x-auto bg-ink/95 py-2 backdrop-blur-sm lg:top-24 lg:mt-0 lg:w-[178px] lg:flex-col lg:items-start lg:gap-4 lg:self-start lg:overflow-visible lg:bg-transparent lg:py-0 lg:backdrop-blur-none`}
    >
      {items.map((item) => {
        const isActive = item.slug === activeSlug;
        return (
          // mm:313:8460 (active) / mm:313:8461 (idle)
          <a
            key={item.slug}
            href={`#${item.slug}`}
            aria-current={isActive ? "true" : undefined}
            onClick={(event) => handleClick(event, item.slug)}
            className={`flex shrink-0 items-center gap-1 border-b p-4 text-sm font-bold leading-5 tracking-[0.25px] transition-colors duration-200 ${
              isActive
                ? "border-gold text-gold"
                : "rounded border-transparent text-white hover:bg-gold/10 hover:text-gold"
            }`}
          >
            <IconTarget
              width={24}
              height={24}
              className="shrink-0"
              style={isActive ? { filter: "drop-shadow(0 0 6px #FAE287)" } : undefined}
            />
            <span style={isActive ? { textShadow: ACTIVE_GLOW } : undefined}>{item.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
