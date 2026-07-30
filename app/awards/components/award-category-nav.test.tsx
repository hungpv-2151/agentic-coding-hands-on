import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, cleanup, act, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AwardCategoryNav, type AwardCategoryNavItem } from "./award-category-nav";
import { AWARD_SLUGS } from "@/types/awards";
import { mockIntersectionObservers } from "../../../vitest.setup";

// The nav resolves the active item from live element geometry, which jsdom does
// not compute (every rect is 0×0). These helpers install just enough geometry
// for the component's real logic to be exercised honestly rather than stubbed out.

const ITEMS: AwardCategoryNavItem[] = AWARD_SLUGS.map((slug) => ({
  slug,
  label: slug,
}));

/** Card height used to lay the fake page out; nav's band line is at 96px. */
const CARD_H = 600;
const VIEWPORT_H = 800;

/** Mount six card elements whose rects respond to a mutable scroll position. */
function mountCards() {
  const scroll = { y: 0 };
  AWARD_SLUGS.forEach((slug, index) => {
    const el = document.createElement("article");
    el.id = slug;
    // Card `index` starts at index*CARD_H in document space.
    el.getBoundingClientRect = () =>
      ({
        top: index * CARD_H - scroll.y,
        bottom: index * CARD_H - scroll.y + CARD_H,
        height: CARD_H,
        left: 0,
        right: 0,
        width: 0,
        x: 0,
        y: index * CARD_H - scroll.y,
        toJSON: () => ({}),
      }) as DOMRect;
    document.body.appendChild(el);
  });

  const total = AWARD_SLUGS.length * CARD_H;
  Object.defineProperty(window, "innerHeight", { value: VIEWPORT_H, configurable: true });
  Object.defineProperty(document.documentElement, "scrollHeight", {
    value: total,
    configurable: true,
  });
  Object.defineProperty(window, "scrollY", {
    get: () => scroll.y,
    configurable: true,
  });
  return {
    scrollTo(y: number) {
      scroll.y = y;
    },
  };
}

/** Dispatch a real scroll event and let the nav's rAF throttle run. */
async function flushScroll() {
  await act(async () => {
    window.dispatchEvent(new Event("scroll"));
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  });
}

function fireObservers() {
  act(() => {
    mockIntersectionObservers.forEach((o) => o.trigger());
  });
}

function activeLabel() {
  const active = screen.getByRole("navigation").querySelector("[aria-current]");
  return active?.textContent?.trim() ?? null;
}

beforeEach(() => {
  mockIntersectionObservers.length = 0;
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("AwardCategoryNav", () => {
  it("renders one link per award with the accessible landmark name", () => {
    render(<AwardCategoryNav items={ITEMS} ariaLabel="Danh mục giải thưởng" />);
    const nav = screen.getByRole("navigation", { name: "Danh mục giải thưởng" });
    const links = nav.querySelectorAll("a");
    expect(links).toHaveLength(6);
    expect([...links].map((a) => a.getAttribute("href"))).toEqual(
      AWARD_SLUGS.map((s) => `#${s}`),
    );
  });

  it("marks the first item active before the observer reports", () => {
    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);
    expect(activeLabel()).toBe("top-talent");
    expect(screen.getByRole("navigation").querySelectorAll("[aria-current]")).toHaveLength(1);
  });

  it("honours an explicit initialActiveSlug", () => {
    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" initialActiveSlug="best-manager" />);
    expect(activeLabel()).toBe("best-manager");
  });

  it("follows manual scrolling — the last card past the band line wins", () => {
    const page = mountCards();
    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);

    // Scrolled so card 2 (top-project-leader, doc top 1200) sits at the band.
    page.scrollTo(1200);
    fireObservers();
    expect(activeLabel()).toBe("top-project-leader");

    page.scrollTo(2400); // card 4 → signature
    fireObservers();
    expect(activeLabel()).toBe("signature-2025-creator");
  });

  it("keeps exactly one item active as the active card changes", () => {
    const page = mountCards();
    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);
    for (const y of [0, 600, 1800, 2400]) {
      page.scrollTo(y);
      fireObservers();
      expect(
        screen.getByRole("navigation").querySelectorAll("[aria-current]"),
      ).toHaveLength(1);
    }
  });

  it("activates the last award once the page can scroll no further", () => {
    const page = mountCards();
    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);
    // Bottom of the document: a short final card may never reach the band, so
    // the clamp must still mark it current.
    page.scrollTo(AWARD_SLUGS.length * CARD_H - VIEWPORT_H);
    fireObservers();
    expect(activeLabel()).toBe("mvp");
  });

  it("sets the clicked item active and scrolls its card into view", async () => {
    mountCards();
    const scrollIntoView = vi.fn();
    AWARD_SLUGS.forEach((slug) => {
      const el = document.getElementById(slug)!;
      el.scrollIntoView = scrollIntoView;
    });

    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);
    await userEvent.click(screen.getByRole("link", { name: "best-manager" }));

    expect(activeLabel()).toBe("best-manager");
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
  });

  it("ignores observer updates while a click-initiated scroll settles", async () => {
    const page = mountCards();
    AWARD_SLUGS.forEach((slug) => {
      document.getElementById(slug)!.scrollIntoView = vi.fn();
    });
    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);

    await userEvent.click(screen.getByRole("link", { name: "mvp" }));
    expect(activeLabel()).toBe("mvp");

    // A smooth scroll crosses every intervening card; those crossings must not
    // walk the highlight backwards before the scroll settles.
    page.scrollTo(600);
    fireObservers();
    expect(activeLabel()).toBe("mvp");
  });

  // Test case ID-13: a nav entry with no matching section must not throw.
  it("is inert for a slug with no card on the page", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    // No cards mounted at all.
    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);
    await userEvent.click(screen.getByRole("link", { name: "mvp" }));

    // Click falls through to the plain href; nothing throws, nothing logs.
    expect(consoleError).not.toHaveBeenCalled();
    expect(screen.getByRole("navigation").querySelectorAll("a")).toHaveLength(6);
  });

  it("renders no active item for an empty list without throwing", () => {
    render(<AwardCategoryNav items={[]} ariaLabel="nav" />);
    const nav = screen.getByRole("navigation");
    expect(nav.querySelectorAll("a")).toHaveLength(0);
    expect(nav.querySelectorAll("[aria-current]")).toHaveLength(0);
  });

  it("disconnects its observer and scroll listener on unmount", () => {
    mountCards();
    const removeSpy = vi.spyOn(window, "removeEventListener");
    const { unmount } = render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);
    const observer = mockIntersectionObservers.at(-1)!;
    expect(observer.observed.size).toBe(6);

    unmount();
    expect(observer.observed.size).toBe(0);
    expect(removeSpy).toHaveBeenCalledWith("scroll", expect.any(Function));
  });

  it("jumps without animation when the visitor prefers reduced motion", () => {
    mountCards();
    const scrollIntoView = vi.fn();
    AWARD_SLUGS.forEach((slug) => {
      document.getElementById(slug)!.scrollIntoView = scrollIntoView;
    });
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: query.includes("prefers-reduced-motion"),
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }) as MediaQueryList,
    );

    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);
    fireEvent.click(screen.getByRole("link", { name: "mvp" }));

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", block: "start" });
  });

  it("lets the last of several rapid clicks win", async () => {
    const page = mountCards();
    const calls: string[] = [];
    AWARD_SLUGS.forEach((slug) => {
      const el = document.getElementById(slug)!;
      el.scrollIntoView = () => calls.push(slug);
    });
    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);

    await userEvent.click(screen.getByRole("link", { name: "top-project" }));
    await userEvent.click(screen.getByRole("link", { name: "best-manager" }));
    await userEvent.click(screen.getByRole("link", { name: "mvp" }));

    // Every click must actually move the page — a debounce that swallowed the
    // second and third would leave the highlight and the viewport disagreeing.
    expect(calls).toEqual(["top-project", "best-manager", "mvp"]);
    expect(activeLabel()).toBe("mvp");

    // The suppression window is refreshed by the newest click, so crossings
    // from the still-running scroll cannot drag the highlight back.
    page.scrollTo(600);
    fireObservers();
    expect(activeLabel()).toBe("mvp");
  });

  it("stops responding to scroll once unmounted mid-scroll", async () => {
    const page = mountCards();
    // React 19 no longer warns about setState after unmount, so a console spy
    // would prove nothing. Instead count the geometry reads the spy resolver
    // makes: if the listener survived, unmounting then scrolling still reads.
    let rectReads = 0;
    AWARD_SLUGS.forEach((slug) => {
      const el = document.getElementById(slug)!;
      const original = el.getBoundingClientRect.bind(el);
      el.getBoundingClientRect = () => {
        rectReads += 1;
        return original();
      };
    });

    const { unmount } = render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);
    const observer = mockIntersectionObservers.at(-1)!;

    // Prove the wiring is live before unmounting, so a zero below means
    // "detached", not "never attached".
    page.scrollTo(1200);
    await flushScroll();
    expect(rectReads).toBeGreaterThan(0);

    unmount();
    expect(observer.observed.size).toBe(0);

    rectReads = 0;
    page.scrollTo(1800);
    await flushScroll();
    expect(rectReads).toBe(0);
  });

  it("activates an item from the keyboard", async () => {
    mountCards();
    const scrollIntoView = vi.fn();
    AWARD_SLUGS.forEach((slug) => {
      document.getElementById(slug)!.scrollIntoView = scrollIntoView;
    });
    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);

    // Two tabs reach the second link; Enter on an anchor fires a click.
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "top-project" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");

    expect(activeLabel()).toBe("top-project");
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it("spies only the cards that exist when the page is partially rendered", () => {
    // A nav built from the locale bundle can outrun the DOM (a card behind a
    // flag, a truncated render). The observer must watch what is there and the
    // highlight must still track it.
    const scroll = { y: 0 };
    ["top-talent", "top-project", "mvp"].forEach((slug, index) => {
      const el = document.createElement("article");
      el.id = slug;
      el.getBoundingClientRect = () =>
        ({ top: index * CARD_H - scroll.y, height: CARD_H, toJSON: () => ({}) }) as DOMRect;
      document.body.appendChild(el);
    });
    Object.defineProperty(window, "innerHeight", { value: VIEWPORT_H, configurable: true });
    Object.defineProperty(document.documentElement, "scrollHeight", {
      value: 10_000,
      configurable: true,
    });
    Object.defineProperty(window, "scrollY", { get: () => scroll.y, configurable: true });

    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);
    const observer = mockIntersectionObservers.at(-1)!;
    expect(observer.observed.size).toBe(3);

    scroll.y = 1200; // past the third mounted card (mvp, doc top 1200)
    fireObservers();
    expect(activeLabel()).toBe("mvp");
  });

  // Regression: the spy band line must sit at or below the largest resting
  // offset a jumped-to card can have, or the card parked there never satisfies
  // it and the PREVIOUS award stays highlighted. `AwardCardDetail` rests cards
  // at `scroll-mt-[120px]` below `lg` and `lg:scroll-mt-[72px]` above it, so
  // both offsets must resolve to the jumped-to card. A band of 96px passed the
  // desktop case and silently failed every mobile tap and hash arrival.
  it.each([
    [72, "lg+ resting offset"],
    [120, "below-lg resting offset"],
  ])("highlights the jumped-to card resting at %ipx (%s)", (restingOffset) => {
    const page = mountCards();
    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" />);

    // Park card 3 (best-manager) exactly where a hash jump would leave it.
    const index = AWARD_SLUGS.indexOf("best-manager");
    page.scrollTo(index * CARD_H - restingOffset);
    fireObservers();

    expect(activeLabel()).toBe("best-manager");
  });

  it("keeps a hover affordance on idle items and none on the active one", () => {
    // Test case ID-10 is a hover highlight; the class list is where that
    // requirement actually lives, so dropping it fails here.
    render(<AwardCategoryNav items={ITEMS} ariaLabel="nav" initialActiveSlug="top-talent" />);
    const active = screen.getByRole("link", { name: "top-talent" });
    const idle = screen.getByRole("link", { name: "mvp" });

    expect(idle.className).toContain("hover:text-gold");
    expect(active.className).not.toContain("hover:text-gold");
    expect(active.className).toContain("text-gold");
    expect(active.className).toContain("border-gold");
  });
});
