import "@testing-library/jest-dom";
import React from "react";
import { vi } from "vitest";

interface ImageProps {
  src?: string;
  alt?: string;
  width?: number;
  height?: number;
  className?: string;
  [key: string]: unknown;
}

// Mock Next.js Image component
vi.mock("next/image", () => ({
  default: (props: ImageProps) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { fill, priority, quality, alt = "", ...imgProps } = props;
    return React.createElement("img", { ...imgProps, alt });
  },
}));

// jsdom implements neither of these. `IntersectionObserver` is required by the
// awards-page category nav (scroll-spy); `matchMedia` by its reduced-motion
// check. Both are inert by default — tests that exercise the spy drive the
// observer callback themselves via the captured instances below.
class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = "";
  readonly thresholds: ReadonlyArray<number> = [];
  readonly observed = new Set<Element>();

  constructor(
    public callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ) {
    this.rootMargin = options?.rootMargin ?? "";
    mockIntersectionObservers.push(this);
  }

  observe(target: Element) {
    this.observed.add(target);
  }
  unobserve(target: Element) {
    this.observed.delete(target);
  }
  disconnect() {
    this.observed.clear();
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
  /** Test helper: fire the callback as a real band crossing would. */
  trigger() {
    this.callback([], this);
  }
}

/** Every observer constructed during a test, so specs can drive them. */
export const mockIntersectionObservers: MockIntersectionObserver[] = [];

vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

if (!window.matchMedia) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }));
}

/**
 * `useRouter` only exists inside Next's app runtime, so any component that
 * navigates throws when rendered directly. `mockRouter` is shared, so a spec can
 * assert where a component sent the user — the Kudo trigger bouncing a
 * signed-out visitor to /login, for instance.
 *
 * `usePathname` is left to the real module's consumers via a default; specs that
 * care override it themselves.
 */
export const mockRouter = {
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  prefetch: vi.fn(),
};

vi.mock("next/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/navigation")>();
  return {
    ...actual,
    useRouter: () => mockRouter,
    usePathname: () => "/",
    useSearchParams: () => new URLSearchParams(),
  };
});

// jsdom has no object-URL implementation; the Kudo image picker depends on it.
if (!URL.createObjectURL) {
  let counter = 0;
  vi.stubGlobal("URL",
    Object.assign(URL, {
      createObjectURL: () => `blob:mock/${++counter}`,
      revokeObjectURL: () => {},
    }),
  );
}

// Mock next/font/google
vi.mock("next/font/google", () => ({
  Montserrat: () => ({
    className: "montserrat",
  }),
  Montserrat_Alternates: () => ({
    className: "montserrat-alternates",
  }),
  Geist: () => ({
    className: "geist-sans",
    variable: "--font-geist-sans",
  }),
  Geist_Mono: () => ({
    className: "geist-mono",
    variable: "--font-geist-mono",
  }),
}));
