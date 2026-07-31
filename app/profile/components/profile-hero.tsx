import Image from "next/image";
import { montserrat } from "@/styles/fonts";
import { HeroBadge } from "@/components/hero-badge";
import type { HeroTierSlug, HoaThiCount } from "@/types/kudos-board";

export interface ProfileHeroProps {
  /** Null for a Sunner who has never signed in — `types/profile.ts` `ProfileHeader`. */
  fullName: string | null;
  department: string | null;
  avatarUrl: string | null;
  /** From `heroTierFor(distinct_senders)`. Null below the first threshold. */
  heroTier: HeroTierSlug | null;
  /** "Số hoa thị" — a different denominator from `heroTier` (total Kudos received). */
  hoaThi: HoaThiCount;
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2L14.9 8.7L22 9.4L16.7 14.1L18.2 21.2L12 17.6L5.8 21.2L7.3 14.1L2 9.4L9.1 8.7L12 2Z"
        fill={filled ? "#FFEA9E" : "none"}
        stroke="#FFEA9E"
        strokeWidth="1.5"
      />
    </svg>
  );
}

/**
 * "Số hoa thị" (spec B.3.2/B.3.6) mirrors `KudoPostPerson`'s star renderer
 * (kudo-post-person.tsx) one for one, but drops its hover tooltip — the
 * phase's integration contract fixes `ProfileHero`'s props at exactly
 * `{ fullName, department, avatarUrl, heroTier, hoaThi }`, with no tooltip-copy
 * slot. Kept as its own copy per code-rules 2a rather than imported, same as
 * the board sidebar's icon.
 */
function HoaThiStars({ count }: { count: HoaThiCount }) {
  if (count === 0) return null;

  return (
    <span className="flex items-center gap-0.5">
      {[0, 1, 2].map((i) => (
        <StarIcon key={i} filled={i < count} />
      ))}
    </span>
  );
}

/**
 * `/profile` keyvisual banner + identity block (Figma `mms_A_Info`, node
 * 362:5052, plus the `mms_3_Keyvisual` banner group `1210:12622`/`2167:5140`
 * on screen `3FoIx6ALVb`).
 *
 * Renders only the avatar/name/department/Hero-tier/hoa-thị row — the 6
 * collectible badges below it (`mms_A.3_Huy Hiệu`) are `ProfileBadgeRow`, a
 * sibling component per the phase's Integration contract (this file's props
 * carry no `badges` slot), composed at the call site the same way
 * `board-hero.tsx`'s write bar and `SunnerSearch` are two components stacked
 * by their caller rather than one nesting the other.
 *
 * The Hero tier pill reuses `HeroBadge` (components/hero-badge.tsx) rather
 * than rebuilding art from the Figma "danh hiệu" instance: that instance's
 * layers export at fractional widths (103.5px, 66px, two overlapping
 * "Root further mo rong" rectangles) — resize-export noise, not real
 * geometry, matching the same artifact already documented for this
 * component elsewhere in the app.
 *
 * KNOWN DEVIATION — how `profile-keyvisual.png` was produced.
 * `mms_3_Keyvisual`'s background rectangle (`I1210:12622;2167:5141`, layer
 * name "image 20") is not tagged `MM_MEDIA_*` in Figma, so it has no entry
 * in `get_media_files`/`list_media_items`, and `get_figma_image` 500s for
 * every node in this file (the rectangle, its group, the Keyvisual instance
 * and the instance's master all fail — a file-wide failure, not a bad id).
 * The asset is therefore derived from the authoritative MoMorph frame render
 * (`get_frame_image`) — real pixels, never an invented placeholder — and
 * reduced to a BACKGROUND-ONLY band by three measured steps, each of which
 * removes something that otherwise ghosts under this component's live
 * output:
 *   1. rows 0-79 dropped — the design's own navigation bar, which rendered
 *      as a second, offset nav strip below the real `SiteHeader`;
 *   2. cropped to 340px, stopping 4px short of the mock person's gold name
 *      (measured to start at frame y424) so no baked name/department text
 *      sits behind the live ones, and the six baked badge circles below
 *      them are excluded too;
 *   3. the mock avatar (frame x620-820, y184-384) filled from the SAME rows
 *      shifted 300px left, through a feathered ellipse — the keyvisual is a
 *      field of flowing horizontal ribbons, so a horizontal shift lands on
 *      continuous colour bands. Relying on the live avatar to cover its own
 *      baked copy does not work: the two are 24px out of vertical alignment,
 *      so a crescent of the mock photo showed below the live one.
 * The band's height is therefore 340px at `lg` — the asset's true height, so
 * `object-cover` neither upscales nor re-crops it — and the Cover gradient
 * below fades its bottom edge into the same ink the page uses, which is
 * where the live name and department then sit. A future pass with working
 * Figma image export can replace all of this with a clean export; the
 * geometry above is what makes the workaround artefact-free meanwhile.
 */
export function ProfileHero({ fullName, department, avatarUrl, heroTier, hoaThi }: ProfileHeroProps) {
  return (
    // mm:1210:12622 (Keyvisual) + mm:362:5052 (mms_A_Info)
    <section className={`${montserrat.className} relative flex flex-col items-center`}>
      {/* mm:I1210:12622;2167:5140 (mms_3_Keyvisual) */}
      {/* Heights track the asset's own 340px at `lg` (see the note above), scaled
          down proportionally at the narrower breakpoints. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[146px] overflow-hidden sm:h-[227px] lg:h-[340px]">
        <Image
          src="/assets/images/profile-keyvisual.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        {/*
          mm:I1210:12622;1210:12612 (Cover gradient) — adapted, not copied
          verbatim. The Figma "Cover" rectangle is 957px tall (spans past
          the 512px Keyvisual into the page below) and only fades dark→
          transparent once, over its first ~37%; that reads correctly there
          because the SAME rectangle still covers the page background past
          the fade. This component's overlay is sized to the shorter,
          re-cropped banner only (see the crop note above), so a literal
          copy of those stops would clear to full color and then hard-cut
          to the page's solid ink at the crop edge. This version keeps the
          same dark-behind-header effect at the top but adds a second stop
          back to solid ink at the bottom, so the banner still fades into
          the page background exactly the way the original's longer
          rectangle did.
        */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, #00101A 0%, rgba(0,16,26,0.65) 12%, rgba(0,16,26,0) 32%, rgba(0,16,26,0) 62%, #00101A 100%)",
          }}
        />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-4 px-6 pt-14 pb-6 sm:gap-6 sm:pt-24 sm:pb-8 lg:pt-32 lg:pb-8">
        {/* mm:362:5053 (mms_A.1_Avatar) */}
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt={fullName ?? ""}
            width={200}
            height={200}
            priority
            className="h-28 w-28 shrink-0 rounded-full border-4 border-white object-cover sm:h-40 sm:w-40 lg:h-[200px] lg:w-[200px]"
          />
        ) : (
          <div className="h-28 w-28 shrink-0 rounded-full border-4 border-white bg-[#EEE] sm:h-40 sm:w-40 lg:h-[200px] lg:w-[200px]" />
        )}

        {/* mm:362:5054 (mms_A.2_Name) */}
        <div className="flex flex-col items-center gap-2">
          {/* mm:362:5055 */}
          <h1 className="text-center text-[22px] leading-tight font-bold text-gold sm:text-[28px] lg:text-[36px] lg:leading-[44px]">
            {fullName}
          </h1>
          {/* mm:362:5056 */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {department && (
              <span className="text-base leading-6 font-bold text-white sm:text-[22px] sm:leading-7">
                {department}
              </span>
            )}
            {heroTier && <HeroBadge slug={heroTier} alt={heroTier} />}
            {/*
              mm:362:5060 (Ellipse 70) — a SEPARATOR, so it only earns its place when
              there is something on both sides of it. `hoaThi` is 0 until 10 Kudos
              received and `heroTier` is null until the first sender, so rendering it
              unconditionally left a dangling "CTO ·" on every brand-new Sunner's
              profile — the state every account is in on the day it is created.
            */}
            {hoaThi > 0 && (department || heroTier) && (
              <span className="h-1 w-1 shrink-0 rounded-full bg-[#999999] opacity-40" />
            )}
            <HoaThiStars count={hoaThi} />
          </div>
        </div>
      </div>
    </section>
  );
}
