/**
 * "Copy Link" on a Kudo card (spec C.4.2, test case 0adfd7ce).
 *
 * Returns whether it worked rather than throwing, so the caller can show the
 * confirmation toast or a failure — silently doing nothing is the one outcome to
 * avoid, since the user has no way to tell a copied link from a broken button.
 */
export async function copyKudoLink(kudoId: string): Promise<boolean> {
  const url = `${window.location.origin}/kudos/${kudoId}`;

  // `navigator.clipboard` is undefined outside a secure context — plain http on a
  // LAN address, which is exactly how a board gets demoed on an event network. Worth
  // handling rather than letting it throw a TypeError.
  if (!navigator.clipboard?.writeText) {
    console.warn("[kudos-board] clipboard unavailable (needs a secure context)");
    return false;
  }

  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch (err) {
    // Permission refused, or the document lost focus mid-write.
    console.warn("[kudos-board] could not copy the Kudo link:", err);
    return false;
  }
}
