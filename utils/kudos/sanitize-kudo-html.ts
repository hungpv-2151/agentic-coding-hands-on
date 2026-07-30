import sanitizeHtml from "sanitize-html";

/**
 * Sanitize Kudo body HTML before it is stored.
 *
 * This is a real security boundary, not tidying. A Kudo is written by one Sunner
 * and rendered to others, so unsanitized markup here is stored XSS: it would run
 * in every reader's session, on an authenticated page. The editor is Tiptap and
 * Tiptap constrains its own output — but the Server Action is a plain POST
 * endpoint reachable by anyone who can send the request, so what the editor
 * *would* have produced says nothing about what actually arrives.
 *
 * Allowlist, never denylist: anything not named below is dropped.
 */

/** Exactly the marks the toolbar offers (specs C.1–C.6), plus mention spans. */
const ALLOWED_TAGS = [
  "p", "br",
  "strong", "b",
  "em", "i",
  "s", "strike", "del",
  "ol", "ul", "li",
  "blockquote",
  "a",
  "span",
] as const;

const ALLOWED_SCHEMES = ["http", "https", "mailto"] as const;

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [...ALLOWED_TAGS],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    // Tiptap's Mention node renders as a span carrying the mentioned profile's
    // id. Nothing else may carry attributes.
    span: ["data-type", "data-id", "data-label"],
  },
  // `javascript:` in the link button (test ID-31) is the obvious attack; so are
  // `data:` payloads. Anything outside this list is stripped.
  allowedSchemes: [...ALLOWED_SCHEMES],
  allowedSchemesAppliedToAttributes: ["href"],
  // Discard the contents of anything dangerous rather than leaving its text
  // behind — a stripped <script> should not deposit its source into the body.
  nonTextTags: ["style", "script", "textarea", "option", "noscript"],
  // Links open elsewhere; noopener/noreferrer is not optional on target=_blank.
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: {
        ...attribs,
        ...(attribs.target === "_blank"
          ? { rel: "noopener noreferrer" }
          : {}),
      },
    }),
  },
  // Strip every on* handler; sanitize-html drops unlisted attributes anyway,
  // this makes the intent explicit for anyone widening the allowlist later.
  disallowedTagsMode: "discard",
};

export function sanitizeKudoHtml(html: string): string {
  return sanitizeHtml(html, OPTIONS);
}

/**
 * Plain-text projection used for length validation and future search.
 *
 * Derived from the SANITIZED html, so markup that was stripped cannot inflate
 * the character count and smuggle an over-long or apparently-non-empty body
 * past validation.
 */
export function kudoHtmlToText(sanitized: string): string {
  const text = sanitizeHtml(sanitized, { allowedTags: [], allowedAttributes: {} });

  return decodeBasicEntities(text).replace(/\s+/g, " ").trim();
}

/**
 * Undo the entity encoding `sanitize-html` applies when it strips tags, so the
 * stored plain text reads as the sender typed it and length checks count real
 * characters rather than `&amp;` sequences.
 */
function decodeBasicEntities(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    // Ampersand last: decoding it first would let "&amp;lt;" become "<".
    .replace(/&amp;/g, "&");
}

/**
 * Whether a URL may be inserted by the link button.
 *
 * Used client-side for immediate feedback. The sanitizer above is what actually
 * enforces this — a caller bypassing the UI never reaches this function.
 */
export function isAllowedKudoLink(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return (ALLOWED_SCHEMES as readonly string[]).includes(
      parsed.protocol.replace(":", ""),
    );
  } catch {
    return false;
  }
}
