import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { BoardFeedLoader } from "./board-feed-loader";
import type { BoardFeedPage, BoardKudo } from "@/types/kudos-board";

/**
 * The loader no longer reaches for a server action itself — where pages come from
 * arrives as `loadPage`, so there is nothing left to mock. This stub stands in for
 * a caller that has no further pages.
 */
const loadNothing = async (): Promise<BoardFeedPage> => ({ items: [], nextCursor: null });

function createKudo(overrides: Partial<BoardKudo> = {}): BoardKudo {
  return {
    id: `kudo-${Math.random()}`,
    sender: {
      id: "person-1",
      fullName: "Person",
      avatarUrl: null,
      department: null,
      heroTier: null,
      hoaThi: 0,
    },
    anonymousName: null,
    recipient: {
      id: "person-2",
      fullName: "Recipient",
      avatarUrl: null,
      department: null,
      heroTier: null,
      hoaThi: 0,
    },
    title: "Test Kudo",
    bodyHtml: "<p>Body</p>",
    createdAt: "2025-01-15T14:30:00Z",
    hashtagLabels: [],
    imageUrls: [],
    heartCount: 0,
    heartedByMe: false,
    canHeart: true,
    ...overrides,
  };
}

describe("BoardFeedLoader", () => {
  describe("rendering", () => {
    it("renders initial items via renderFeed", () => {
      const initialKudos = [createKudo({ id: "initial-1" }), createKudo({ id: "initial-2" })];

      render(
        <BoardFeedLoader
          initialItems={initialKudos}
          initialCursor="next-cursor"
          loadPage={loadNothing}
          heartOverrides={{}}
          renderFeed={(kudos) => (
            <div data-testid="feed">
              {kudos.map((k) => (
                <div key={k.id} data-testid={`kudo-${k.id}`}>
                  {k.title}
                </div>
              ))}
            </div>
          )}
          loadingLabel="Loading..."
          endLabel="End of feed"
        />,
      );

      expect(screen.getByTestId("kudo-initial-1")).toBeInTheDocument();
      expect(screen.getByTestId("kudo-initial-2")).toBeInTheDocument();
    });

    it("renders sentinel element for infinite scroll", () => {
      render(
        <BoardFeedLoader
          initialItems={[]}
          initialCursor={null}
          loadPage={loadNothing}
          heartOverrides={{}}
          renderFeed={() => <div />}
          loadingLabel="Loading..."
          endLabel="End"
        />,
      );

      // Sentinel is aria-hidden element
      const sentinels = document.querySelectorAll("[aria-hidden='true']");
      expect(sentinels.length).toBeGreaterThan(0);
    });

    it("shows end label when initialCursor is null and items exist", () => {
      const initialKudos = [createKudo({ id: "initial-1" })];

      render(
        <BoardFeedLoader
          initialItems={initialKudos}
          initialCursor={null}
          loadPage={loadNothing}
          heartOverrides={{}}
          renderFeed={(kudos) => <div data-testid="feed">{kudos.length} items</div>}
          loadingLabel="Loading..."
          endLabel="No more Kudos"
        />,
      );

      expect(screen.getByText("No more Kudos")).toBeInTheDocument();
    });

    it("does not show end label when initialCursor is null but no items", () => {
      render(
        <BoardFeedLoader
          initialItems={[]}
          initialCursor={null}
          loadPage={loadNothing}
          heartOverrides={{}}
          renderFeed={(kudos) => <div data-testid="feed">{kudos.length} items</div>}
          loadingLabel="Loading..."
          endLabel="No more"
        />,
      );

      expect(screen.queryByText("No more")).not.toBeInTheDocument();
    });

    it("does not show loading state initially", () => {
      render(
        <BoardFeedLoader
          initialItems={[]}
          initialCursor="next"
          loadPage={loadNothing}
          heartOverrides={{}}
          renderFeed={() => <div />}
          loadingLabel="Loading..."
          endLabel="End"
        />,
      );

      expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    });
  });

  describe("component accepts props correctly", () => {
    it("receives loadPage prop", () => {
      const loadPage = loadNothing;

      render(
        <BoardFeedLoader
          initialItems={[]}
          initialCursor={null}
          loadPage={loadPage}
          heartOverrides={{}}
          renderFeed={() => <div>Feed</div>}
          loadingLabel="Loading..."
          endLabel="End"
        />,
      );

      expect(screen.getByText("Feed")).toBeInTheDocument();
    });

    it("receives and applies heartOverrides structure", () => {
      const initialKudos = [createKudo({ id: "kudo-1", heartedByMe: false, heartCount: 5 })];

      render(
        <BoardFeedLoader
          initialItems={initialKudos}
          initialCursor={null}
          loadPage={loadNothing}
          heartOverrides={{
            "kudo-1": { hearted: true, count: 6 },
          }}
          renderFeed={(kudos) => (
            <div>
              {kudos.map((k) => (
                <div key={k.id}>{k.heartCount}</div>
              ))}
            </div>
          )}
          loadingLabel="Loading..."
          endLabel="End"
        />,
      );

      // Initial items are passed pre-overridden; component applies to appended pages
      expect(screen.getByText("5")).toBeInTheDocument();
    });
  });

  describe("callback functions", () => {
    it("passes renderFeed function correctly", () => {
      const renderFeed = vi.fn(() => <div data-testid="custom-feed">Rendered</div>);

      render(
        <BoardFeedLoader
          initialItems={[]}
          initialCursor={null}
          loadPage={loadNothing}
          heartOverrides={{}}
          renderFeed={renderFeed}
          loadingLabel="Loading..."
          endLabel="End"
        />,
      );

      expect(renderFeed).toHaveBeenCalled();
      expect(screen.getByTestId("custom-feed")).toBeInTheDocument();
    });
  });
});
