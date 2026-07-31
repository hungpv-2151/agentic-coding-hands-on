import type { BoardKudo, BoardPerson } from "@/types/kudos-board";
import { heroTierFor, hoaThiFor } from "./board-hero-tier";

/**
 * One row of `public.kudos_feed`, mapped to the shape the cards render.
 *
 * Shared by the feed and the highlight carousel — they differ only in ordering
 * and page size, so duplicating the mapper would be the obvious way to let the
 * two views quietly disagree about how an anonymous sender is presented.
 */

/**
 * The view's row shape. Hand-written rather than generated because this repo has
 * no generated Supabase types; the field list mirrors the `create view` in
 * `..._extend_kudos_feed_and_profile_stats.sql` and the columns are asserted by
 * the evidence script.
 *
 * Every `sender_*` field is nullable because the view NULLs all of them together
 * when `is_anonymous`.
 */
export interface KudosFeedRow {
  id: string;
  recipient_id: string;
  recipient_name: string;
  recipient_avatar_url: string | null;
  recipient_department: string | null;
  recipient_kudos_received: number;
  recipient_distinct_senders: number;
  is_anonymous: boolean;
  sender_id: string | null;
  sender_name: string | null;
  sender_avatar_url: string | null;
  sender_department: string | null;
  sender_kudos_received: number | null;
  sender_distinct_senders: number | null;
  anonymous_name: string | null;
  title: string;
  body_html: string;
  created_at: string;
  hashtag_labels: string[] | null;
  image_count: number;
  heart_count: number;
}

/** The columns to request from `kudos_feed`. Kept beside the row type above. */
export const KUDOS_FEED_COLUMNS = `
  id,
  recipient_id, recipient_name, recipient_avatar_url, recipient_department,
  recipient_kudos_received, recipient_distinct_senders,
  is_anonymous,
  sender_id, sender_name, sender_avatar_url, sender_department,
  sender_kudos_received, sender_distinct_senders,
  anonymous_name,
  title, body_html, created_at,
  hashtag_labels, image_count, heart_count
`;

function toPerson(
  id: string | null,
  fullName: string | null,
  avatarUrl: string | null,
  department: string | null,
  kudosReceived: number | null,
  distinctSenders: number | null,
): BoardPerson {
  return {
    id,
    fullName,
    avatarUrl,
    department,
    // Both reputation scales come from the SAME pure helpers the sidebar uses, so
    // a card and the sidebar can never disagree about someone's tier.
    heroTier: heroTierFor(distinctSenders ?? 0),
    hoaThi: hoaThiFor(kudosReceived ?? 0),
  };
}

export interface MapKudoOptions {
  /** Ready-to-render signed URLs for this Kudo, from `signKudoImageUrls`. */
  imageUrls?: string[];
  /** Whether the viewer has already hearted this Kudo. */
  heartedByMe?: boolean;
  /** The viewer's profile id, or null when signed out. */
  viewerProfileId: string | null;
}

/**
 * Map one feed row to a `BoardKudo`.
 *
 * The `sender` decision is the part worth reading twice: when `is_anonymous`, the
 * sender is `null` — not a placeholder person with blank fields. A placeholder
 * would tempt a component into rendering a default avatar beside a masked name,
 * and a card that shows *something* where the sender should be invites the reader
 * to guess. `null` forces the component down its anonymous branch.
 */
export function mapKudoRow(row: KudosFeedRow, options: MapKudoOptions): BoardKudo {
  const { imageUrls = [], heartedByMe = false, viewerProfileId } = options;

  const sender = row.is_anonymous
    ? null
    : toPerson(
        row.sender_id,
        row.sender_name,
        row.sender_avatar_url,
        row.sender_department,
        row.sender_kudos_received,
        row.sender_distinct_senders,
      );

  return {
    id: row.id,
    sender,
    anonymousName: row.is_anonymous ? row.anonymous_name : null,
    recipient: toPerson(
      row.recipient_id,
      row.recipient_name,
      row.recipient_avatar_url,
      row.recipient_department,
      row.recipient_kudos_received,
      row.recipient_distinct_senders,
    ),
    title: row.title,
    bodyHtml: row.body_html,
    createdAt: row.created_at,
    hashtagLabels: row.hashtag_labels ?? [],
    imageUrls,
    heartCount: row.heart_count,
    heartedByMe,
    /**
     * Signed-out visitors cannot heart, and neither can a Kudo's own sender
     * (spec C.4.1, test case 63645b03).
     *
     * For an ANONYMOUS Kudo `sender_id` is masked, so we cannot tell from the row
     * whether the viewer sent it. Rather than leak that fact to find out, the
     * button stays enabled and the server refuses — the RLS policy on
     * `kudo_hearts` compares against the real `kudos.sender_id`, which it can see
     * and we cannot. Being told "no" by the server is the acceptable cost of not
     * disclosing authorship through a disabled button.
     */
    canHeart:
      viewerProfileId !== null &&
      (row.is_anonymous || row.sender_id !== viewerProfileId),
  };
}
