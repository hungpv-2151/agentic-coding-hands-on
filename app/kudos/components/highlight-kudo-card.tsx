import Image from "next/image";
import Link from "next/link";
import { IconArrowUpRight, IconChevronDown, IconUserProfile } from "@/components/icons";
import { HeroBadge } from "@/components/hero-badge";
import type { BoardPerson, HighlightKudo } from "@/types/kudos-board";

export interface HighlightKudoCardProps {
  kudo: HighlightKudo;
  /** Shown for an anonymous sender when `kudo.anonymousName` is also null. */
  anonymousLabel: string;
  copyLinkLabel: string;
  detailLabel: string;
  onHashtagClick: (label: string) => void;
  onToggleHeart?: (kudoId: string) => void;
  onCopyLink?: (kudoId: string) => void;
  /** False for the faded neighbour cards — no handlers fire, nothing is focusable. */
  interactive?: boolean;
  className?: string;
}

const MAX_VISIBLE_HASHTAGS = 5;
const HEART_PATH =
  "M12.3364 21.1076L10.8864 19.7876C5.73643 15.1176 2.33643 12.0276 2.33643 8.25757C2.33643 5.16757 4.75643 2.75757 7.83643 2.75757C9.57643 2.75757 11.2464 3.56757 12.3364 4.83757C13.4264 3.56757 15.0964 2.75757 16.8364 2.75757C19.9164 2.75757 22.3364 5.16757 22.3364 8.25757C22.3364 12.0276 18.9364 15.1176 13.7864 19.7876L12.3364 21.1076Z";
const LINK_PATH =
  "M10.9619 13.1547C11.3719 13.5447 11.3719 14.1847 10.9619 14.5747C10.5719 14.9647 9.93189 14.9647 9.54189 14.5747C7.5919 12.6247 7.5919 9.4547 9.54189 7.5047L13.0819 3.9647C15.0319 2.0147 18.2019 2.0147 20.1519 3.9647C22.1019 5.9147 22.1019 9.0847 20.1519 11.0347L18.6619 12.5247C18.6719 11.7047 18.5419 10.8847 18.2619 10.1047L18.7319 9.6247C19.9119 8.4547 19.9119 6.5547 18.7319 5.3847C17.5619 4.2047 15.6619 4.2047 14.4919 5.3847L10.9619 8.9147C9.7819 10.0847 9.7819 11.9847 10.9619 13.1547ZM13.7819 8.9147C14.1719 8.5247 14.8119 8.5247 15.2019 8.9147C17.1519 10.8647 17.1519 14.0347 15.2019 15.9847L11.6619 19.5247C9.71189 21.4747 6.54189 21.4747 4.59189 19.5247C2.64189 17.5747 2.64189 14.4047 4.59189 12.4547L6.08189 10.9647C6.07189 11.7847 6.20189 12.6047 6.48189 13.3947L6.01189 13.8647C4.83189 15.0347 4.83189 16.9347 6.01189 18.1047C7.18189 19.2847 9.08189 19.2847 10.2519 18.1047L13.7819 14.5747C14.9619 13.4047 14.9619 11.5047 13.7819 10.3347C13.3719 9.9447 13.3719 9.3047 13.7819 8.9147Z";
const STAR_PATH = "M12 2.5l2.9 6.6 7.1.7-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7-5.4-4.7 7.1-.7L12 2.5z";

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())} - ${pad(date.getMonth() + 1)}/${pad(date.getDate())}/${date.getFullYear()}`;
}

/** Sender/recipient block (mm:B.3.2/B.3.6). `person === null` is anonymous —
 * never falls back to an avatar or name that could identify someone. */
function PersonBlock({
  person,
  anonymousName,
  anonymousLabel,
}: {
  person: BoardPerson | null;
  anonymousName?: string | null;
  anonymousLabel?: string;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      {person?.avatarUrl ? (
        <Image src={person.avatarUrl} alt="" width={64} height={64} className="h-16 w-16 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink/10 text-ink/60">
          <IconUserProfile width={32} height={32} />
        </span>
      )}
      {!person ? (
        <span className="truncate text-base leading-6 font-bold tracking-[0.15px] text-ink">{anonymousName ?? anonymousLabel}</span>
      ) : (
        <div className="flex min-w-0 flex-col gap-1">
          <span className="truncate text-base leading-6 font-bold tracking-[0.15px] text-ink">{person.fullName}</span>
          <div className="flex items-center gap-1.5">
            {person.department && (
              <span className="text-sm leading-5 font-bold tracking-[0.1px] text-[#999999]">{person.department}</span>
            )}
            {person.heroTier && <HeroBadge slug={person.heroTier} alt={person.heroTier} />}
            {person.hoaThi > 0 && (
              <span className="flex items-center gap-0.5 text-xs font-bold text-gold" title={`${person.hoaThi} hoa thị`}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
                  <path d={STAR_PATH} />
                </svg>
                ×{person.hoaThi}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** One card in the HIGHLIGHT KUDOS carousel (mm:2940:13465). Cream card on the
 * dark page — text colors below target that light background, not the page's
 * usual white-on-ink. */
export function HighlightKudoCard({
  kudo,
  anonymousLabel,
  copyLinkLabel,
  detailLabel,
  onHashtagClick,
  onToggleHeart,
  onCopyLink,
  interactive = true,
  className = "",
}: HighlightKudoCardProps) {
  const visibleTags = kudo.hashtagLabels.slice(0, MAX_VISIBLE_HASHTAGS);
  const overflowCount = kudo.hashtagLabels.length - visibleTags.length;
  const tabIndex = interactive ? 0 : -1;

  return (
    // mm:2940:13465
    <article
      aria-hidden={!interactive}
      className={`flex w-[528px] shrink-0 flex-col gap-4 rounded-2xl border-4 border-gold bg-[#FFF8E1] p-6 pb-4 ${className}`}
    >
      {/* mm:I2940:13465;335:9442 */}
      <div className="flex items-start justify-between gap-2">
        <PersonBlock person={kudo.sender} anonymousName={kudo.anonymousName} anonymousLabel={anonymousLabel} />
        <IconChevronDown width={24} height={24} className="mt-6 shrink-0 -rotate-90 text-[#999999]" aria-hidden="true" />
        <PersonBlock person={kudo.recipient} />
      </div>

      {/* mm:I2940:13465;335:9447 */}
      <div className="h-px w-full bg-gold" />

      <div className="flex w-full flex-col gap-2">
        <p className="text-base leading-6 font-bold tracking-[0.5px] text-[#999999]">{formatTimestamp(kudo.createdAt)}</p>
        <h3 className="text-center text-base leading-6 font-bold tracking-[0.5px] text-ink uppercase">{kudo.title}</h3>
        {/* mm:B.4.2 */}
        <div className="rounded-xl border border-gold bg-gold/40 px-6 py-4">
          {/* A DIV, not a P. `bodyHtml` is authored in Tiptap and always arrives
              wrapped in its own <p> tags, and a <p> inside a <p> is invalid HTML —
              the browser's parser hoists the inner one out, so the hydrated DOM
              stops matching the server's string and React throws a hydration
              mismatch. Sanitized upstream by utils/kudos/sanitize-kudo-html.ts. */}
          <div
            className="line-clamp-3 text-justify text-xl leading-8 font-bold text-ink"
            dangerouslySetInnerHTML={{ __html: kudo.bodyHtml }}
          />
        </div>
        {/* mm:B.4.3 */}
        {visibleTags.length > 0 && (
          <div className="flex items-center gap-2 overflow-hidden">
            {visibleTags.map((tag) => (
              <button
                key={tag}
                type="button"
                tabIndex={tabIndex}
                onClick={() => interactive && onHashtagClick(tag)}
                className="shrink-0 truncate text-base leading-6 font-bold tracking-[0.5px] text-alert hover:underline"
              >
                #{tag}
              </button>
            ))}
            {overflowCount > 0 && <span className="text-base leading-6 font-bold text-alert">...</span>}
          </div>
        )}
      </div>

      {/* mm:I2940:13465;335:9460 */}
      <div className="h-px w-full bg-gold" />

      {/* mm:B.4.4_Action */}
      <div className="flex w-full items-center justify-between gap-6">
        <button
          type="button"
          tabIndex={tabIndex}
          disabled={!kudo.canHeart}
          onClick={() => interactive && onToggleHeart?.(kudo.id)}
          className="flex items-center gap-1 text-2xl leading-8 font-bold text-ink disabled:cursor-not-allowed disabled:opacity-60"
        >
          {new Intl.NumberFormat("vi-VN").format(kudo.heartCount)}
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            className={kudo.heartedByMe ? "" : "text-[#999999]"}
            aria-hidden="true"
          >
            <path d={HEART_PATH} fill={kudo.heartedByMe ? "#D4271D" : "currentColor"} />
          </svg>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            tabIndex={tabIndex}
            onClick={() => interactive && onCopyLink?.(kudo.id)}
            className="flex items-center gap-1 rounded p-4 text-base leading-6 font-bold tracking-[0.15px] text-ink hover:bg-ink/5"
          >
            {copyLinkLabel}
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6" aria-hidden="true">
              <path d={LINK_PATH} />
            </svg>
          </button>
          <Link
            href={`/kudos/${kudo.id}`}
            tabIndex={tabIndex}
            className="flex items-center gap-1 rounded p-4 text-base leading-6 font-bold tracking-[0.15px] text-ink hover:bg-ink/5"
          >
            {detailLabel}
            <IconArrowUpRight width={24} height={24} />
          </Link>
        </div>
      </div>
    </article>
  );
}
