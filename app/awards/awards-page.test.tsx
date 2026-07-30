import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import { awardsMessages, homeMessages, LOCALE_COOKIE } from "@/utils/i18n";
import { AWARD_SLUGS } from "@/types/awards";
import type { Locale } from "@/types/i18n";

// `/awards` is an async Server Component whose whole job is composition: read
// the locale cookie and the session, then thread the bundle through the hero,
// the six cards, the nav and the Kudos panel. Every wiring mistake it can make
// — a dropped anchor id, a nav label out of step with a card title, an
// un-alternated ring, a locale that only reaches half the page — is invisible to
// the per-component tests, so the page is rendered for real here.
//
// Only three things are faked, and each is a genuine process boundary rather
// than behaviour under test:
//   * `next/headers` cookies() — the request-scoped store. Driving it IS the
//     locale test; nothing about the page's own logic is stubbed out.
//   * `@/utils/supabase/server` — a network call to the auth service.
//   * `next/navigation` — the router/pathname context the App Router supplies.
// The real hero, cards, nav, Kudos panel, header and footer all render.

let cookieJar: Record<string, string> = {};
let currentUser: { id: string } | null = null;

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name in cookieJar ? { name, value: cookieJar[name] } : undefined,
    getAll: () => Object.entries(cookieJar).map(([name, value]) => ({ name, value })),
    set: (name: string, value: string) => {
      cookieJar[name] = value;
    },
  }),
}));

vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: currentUser }, error: null }),
      signOut: async () => ({ error: null }),
    },
  }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/awards",
  useRouter: () => ({ refresh: () => {}, push: () => {}, replace: () => {} }),
  useSearchParams: () => new URLSearchParams(),
  redirect: () => {},
}));

const { default: AwardsPage } = await import("./page");

/** Render the page as the App Router would, for the given locale + session. */
async function renderPage({
  locale,
  signedIn = false,
}: { locale?: Locale; signedIn?: boolean } = {}) {
  cookieJar = locale ? { [LOCALE_COOKIE]: locale } : {};
  currentUser = signedIn ? { id: "user-1" } : null;
  return render(await AwardsPage());
}

/** The award cards, in the order they appear in the DOM. */
function awardArticles(container: HTMLElement) {
  return [...container.querySelectorAll("article[id]")] as HTMLElement[];
}

beforeEach(() => {
  cookieJar = {};
  currentUser = null;
});

afterEach(cleanup);

describe("AwardsPage", () => {
  it("renders for a signed-out visitor", async () => {
    // Test cases ID-0/ID-1 assert an auth redirect; the locked decision keeps
    // /awards public (proxy.ts PUBLIC_ROUTES). This pins the page half of that:
    // with no session it still renders in full rather than bailing.
    const { container } = await renderPage({ signedIn: false });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      awardsMessages.vi.heading,
    );
    expect(awardArticles(container)).toHaveLength(6);
  });

  it("renders identically whether or not there is a session", async () => {
    const { container: anon } = await renderPage({ signedIn: false });
    const anonIds = awardArticles(anon).map((a) => a.id);
    const anonHeading = screen.getByRole("heading", { level: 1 }).textContent;
    cleanup();

    const { container: signed } = await renderPage({ signedIn: true });
    expect(awardArticles(signed).map((a) => a.id)).toEqual(anonIds);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(anonHeading);
  });

  it("anchors all six awards with the frozen slugs, in design order", async () => {
    const { container } = await renderPage();
    expect(awardArticles(container).map((a) => a.id)).toEqual([...AWARD_SLUGS]);
  });

  it("leaves no category-nav entry pointing at a missing section", async () => {
    // Test case ID-13's inverse: the nav is built from the locale bundle while
    // the anchors come from the cards, so the two can drift apart silently.
    const { container } = await renderPage();
    const nav = screen.getByRole("navigation", { name: awardsMessages.vi.navAriaLabel });
    const targets = [...nav.querySelectorAll("a")].map((a) => a.getAttribute("href")!);
    expect(targets).toHaveLength(6);
    targets.forEach((href) => {
      expect(href.startsWith("#")).toBe(true);
      expect(container.querySelector(`article#${CSS.escape(href.slice(1))}`)).not.toBeNull();
    });
  });

  it("labels each nav entry with its award's title", async () => {
    await renderPage();
    const nav = screen.getByRole("navigation", { name: awardsMessages.vi.navAriaLabel });
    expect([...nav.querySelectorAll("a")].map((a) => a.textContent?.trim())).toEqual(
      awardsMessages.vi.awards.map((award) => award.title),
    );
  });

  it("has one h1 and the six award titles as h2s beneath it", async () => {
    const { container } = await renderPage();
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    const cardHeadings = awardArticles(container).map(
      (article) => article.querySelector("h2")?.textContent,
    );
    expect(cardHeadings).toEqual(awardsMessages.vi.awards.map((a) => a.title));
    // No heading level is skipped between the page title and the cards.
    expect(container.querySelectorAll("h3, h4, h5, h6")).toHaveLength(0);
  });

  it("alternates the ring side down the page, starting on the left", async () => {
    const { container } = await renderPage();
    const reversed = awardArticles(container).map(
      (article) => article.querySelector(".lg\\:flex-row-reverse") !== null,
    );
    expect(reversed).toEqual([false, true, false, true, false, true]);
  });

  it("drops the trailing rule on the last card only", async () => {
    const { container } = await renderPage();
    const articles = awardArticles(container);
    // The trailing rule is the article's own last child; inner rules sit deeper.
    const hasTrailingRule = articles.map((article) =>
      (article.lastElementChild as HTMLElement).className.includes("bg-divider"),
    );
    expect(hasTrailingRule).toEqual([true, true, true, true, true, false]);
  });

  it("renders every award's quantity and prize figures on its own card", async () => {
    const { container } = await renderPage();
    awardsMessages.vi.awards.forEach((award) => {
      const card = within(container.querySelector(`#${CSS.escape(award.slug)}`) as HTMLElement);
      expect(card.getByText(award.quantity.value)).toBeInTheDocument();
      expect(card.getByText(award.quantity.unit)).toBeInTheDocument();
      award.prizes.forEach((prize) => {
        expect(card.getByText(prize.value)).toBeInTheDocument();
        if (prize.note) expect(card.getByText(prize.note)).toBeInTheDocument();
      });
      expect(card.getAllByText(awardsMessages.vi.prizeLabel)).toHaveLength(award.prizes.length);
    });
  });

  it("renders the Sun* Kudos panel with its CTA", async () => {
    await renderPage();
    const home = homeMessages.vi;
    expect(screen.getByRole("heading", { level: 2, name: home.kudos.title })).toBeInTheDocument();
    const cta = screen.getByRole("link", { name: new RegExp(home.kudos.detail) });
    expect(cta).toHaveAttribute("href", "/kudos");
    expect(screen.getByText(new RegExp(home.kudos.badge))).toBeInTheDocument();
  });

  it("marks the Awards item as the current page in the header nav", async () => {
    await renderPage();
    // Scoped to the banner: the footer renders the same link set, so an
    // unscoped query is ambiguous rather than wrong.
    const header = within(screen.getByRole("banner"));
    const current = header.getByRole("link", { name: homeMessages.vi.nav.awards });
    expect(current).toHaveAttribute("href", "/awards");
    expect(current).toHaveAttribute("aria-current", "page");
    // The other header links must not claim to be current.
    expect(header.getByRole("link", { name: homeMessages.vi.nav.kudos })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("offers the same three site links in the header and four in the footer", async () => {
    await renderPage();
    const home = homeMessages.vi;
    const header = within(screen.getByRole("banner"));
    [home.nav.about, home.nav.awards, home.nav.kudos].forEach((label) => {
      expect(header.getByRole("link", { name: label })).toBeInTheDocument();
    });
    const footer = within(screen.getByRole("contentinfo"));
    expect(footer.getByRole("link", { name: home.nav.generalStandards })).toHaveAttribute(
      "href",
      "/general-standards",
    );
  });

  it("defaults to Vietnamese when no locale cookie is set", async () => {
    await renderPage();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(awardsMessages.vi.heading);
    expect(screen.getAllByText(awardsMessages.vi.quantityLabel)).toHaveLength(6);
  });

  it.each(["vi", "en"] as const)(
    "threads the %s bundle through hero, cards, nav and Kudos",
    async (locale) => {
      const { container } = await renderPage({ locale });
      const t = awardsMessages[locale];
      const home = homeMessages[locale];

      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(t.heading);
      expect(screen.getAllByText(t.quantityLabel)).toHaveLength(6);
      expect(screen.getByRole("navigation", { name: t.navAriaLabel })).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 2, name: home.kudos.title })).toBeInTheDocument();
      expect(
        within(screen.getByRole("banner")).getByRole("link", { name: home.nav.awards }),
      ).toBeInTheDocument();

      // Slugs are structure, not copy — they must survive the locale switch.
      expect(awardArticles(container).map((a) => a.id)).toEqual([...AWARD_SLUGS]);
      // Signature's "Or" separator is the one string a partial translation
      // typically strands, so it is checked per locale too.
      expect(screen.getByText(t.orSeparator)).toBeInTheDocument();
    },
  );

  it("does not leak the other locale's copy onto the page", async () => {
    await renderPage({ locale: "en" });
    expect(screen.queryByText(awardsMessages.vi.quantityLabel)).not.toBeInTheDocument();
    expect(screen.queryByText(awardsMessages.vi.prizeLabel)).not.toBeInTheDocument();
    expect(screen.queryByText(awardsMessages.vi.heading)).not.toBeInTheDocument();
  });

  it("satisfies every deep link the homepage award grid emits", async () => {
    // `app/(home)/components/awards-section.tsx` links `/awards#${card.slug}`
    // from the home bundle's card list. A slug that exists there but not here
    // is a dead link with no runtime error to reveal it.
    const { container } = await renderPage();
    (["vi", "en"] as const).forEach((locale) => {
      homeMessages[locale].awards.cards.forEach((card) => {
        expect(container.querySelector(`article#${CSS.escape(card.slug)}`)).not.toBeNull();
      });
    });
  });
});
