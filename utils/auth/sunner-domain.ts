/**
 * Who may hold an account: Sun* addresses only.
 *
 * The rule is enforced in three places, and this module is the one definition
 * they share on the TypeScript side:
 *
 *   1. `signInWithGoogle` passes `hd` so Google's own account picker offers
 *      Sun* accounts only. **A hint, nothing more** — `hd` is a UI convenience
 *      and a determined caller can complete the flow without it.
 *   2. `/auth/callback` re-checks the email server-side after the code
 *      exchange and rejects anything else. This is the gate that actually holds.
 *   3. `public.is_allowed_sunner_email` repeats the check in the database, so a
 *      disallowed address can never gain a roster row even if application code
 *      is bypassed entirely.
 *
 * Layer 3 mirrors this predicate in SQL. Change one, change both — the
 * `sunner-domain.test.ts` cases and the `profiles_email_is_sunner` CHECK
 * constraint are what keep them honest.
 */

export const SUNNER_EMAIL_DOMAIN = "sun-asterisk.com";

/**
 * True when `email` belongs to the Sun* domain.
 *
 * Compared against the `@domain` suffix rather than a `split("@")[1]`, because
 * an address may legitimately contain more than one `@` inside a quoted local
 * part. Case and surrounding whitespace are normalized first — Google returns
 * addresses verbatim, and `User@Sun-Asterisk.com` is the same account.
 *
 * Subdomains are deliberately NOT accepted: `evil.sun-asterisk.com.attacker.io`
 * must not pass, and neither should `mail.sun-asterisk.com` unless someone
 * decides it should.
 */
export function isSunnerEmail(email: string | null | undefined): boolean {
  if (!email) return false;

  const normalized = email.trim().toLowerCase();
  const suffix = `@${SUNNER_EMAIL_DOMAIN}`;

  if (!normalized.endsWith(suffix)) return false;

  // Reject a bare "@sun-asterisk.com" with no local part.
  return normalized.length > suffix.length;
}

/** Query param the callback appends when it turns a non-Sunner away. */
export const AUTH_ERROR_PARAM = "auth_error";

/** Its only value today; kept as a constant so the toast cannot drift from it. */
export const AUTH_ERROR_DOMAIN = "domain";
