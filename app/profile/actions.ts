"use server";

import type { BoardFeedPage } from "@/types/kudos-board";
import type { ProfileKudosDirection } from "@/types/profile";
import { getProfileFeedPage } from "@/utils/profile/profile-feed";

/**
 * The profile page's feed, page by page.
 *
 * Two callers, one function: the infinite-scroll loader asks for the page after a
 * cursor, and switching between "Đã nhận" and "Đã gửi" asks for page 1 of the other
 * direction. Both go through the same `getProfileFeedPage` the initial server render
 * used — a second fetch path would be a second place for the anonymity masking and
 * the image-signing rules to be got wrong.
 *
 * WHAT THIS DOES NOT ACCEPT: an `isSelf` flag. Whether the caller may ask a "sent"
 * question is derived from the session inside `getProfileFeedPage`, not passed in
 * from the browser. The definer view would refuse to hand over another Sunner's rows
 * regardless, but a client-supplied permission flag should not get as far as being
 * harmless by luck.
 *
 * `profileId` IS client-supplied, and that is fine: it only ever selects which
 * public `recipient_id` to filter the masked feed on — the same thing the page's own
 * `?id` does, on a route every signed-in Sunner may already read.
 */
export async function loadProfileFeedPage(
  profileId: string,
  direction: ProfileKudosDirection,
  cursor: string | null,
): Promise<BoardFeedPage> {
  return getProfileFeedPage({ profileId, direction, cursor });
}
