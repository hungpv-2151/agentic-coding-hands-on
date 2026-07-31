import { describe, expect, it } from "vitest";
import {
  boardRealtimeReducer,
  INITIAL_REALTIME_STATE,
  REALTIME_BUFFER_CAP,
  type BoardRealtimeState,
} from "./board-realtime-buffer";

/**
 * The reducer exists so this behaviour can be tested without a websocket. The
 * scenarios below are the ones an event day actually produces: replayed messages
 * after a reconnect, and a burst larger than anyone planned for.
 */

function fold(events: Parameters<typeof boardRealtimeReducer>[1][]): BoardRealtimeState {
  return events.reduce(boardRealtimeReducer, INITIAL_REALTIME_STATE);
}

describe("new Kudos", () => {
  it("collects them oldest first", () => {
    const state = fold([
      { type: "kudo-created", kudoId: "a" },
      { type: "kudo-created", kudoId: "b" },
    ]);
    expect(state.pendingKudoIds).toEqual(["a", "b"]);
  });

  it("deduplicates a replayed message", () => {
    // Realtime is at-least-once: a reconnect can redeliver. Without dedupe, a
    // network blip would show the same new card twice.
    const state = fold([
      { type: "kudo-created", kudoId: "a" },
      { type: "kudo-created", kudoId: "a" },
      { type: "kudo-created", kudoId: "a" },
    ]);
    expect(state.pendingKudoIds).toEqual(["a"]);
  });

  it("returns the identical state object for a duplicate", () => {
    // Referential equality matters: a new object would re-render the board for an
    // event that changed nothing.
    const first = boardRealtimeReducer(INITIAL_REALTIME_STATE, {
      type: "kudo-created",
      kudoId: "a",
    });
    const second = boardRealtimeReducer(first, { type: "kudo-created", kudoId: "a" });
    expect(second).toBe(first);
  });

  it("caps the buffer, keeping the newest", () => {
    const events = Array.from({ length: REALTIME_BUFFER_CAP + 10 }, (_, i) => ({
      type: "kudo-created" as const,
      kudoId: `kudo-${i}`,
    }));
    const state = fold(events);

    expect(state.pendingKudoIds).toHaveLength(REALTIME_BUFFER_CAP);
    // Oldest dropped, newest retained.
    expect(state.pendingKudoIds[0]).toBe("kudo-10");
    expect(state.pendingKudoIds.at(-1)).toBe(`kudo-${REALTIME_BUFFER_CAP + 9}`);
  });
});

describe("hearts", () => {
  it("counts revisions rather than ids", () => {
    // Only that *something* changed matters — the authoritative count comes back
    // from the server, never from summing client-side payloads (and `weight` is
    // withheld from client grants anyway).
    const state = fold([
      { type: "heart-changed" },
      { type: "heart-changed" },
      { type: "heart-changed" },
    ]);
    expect(state.heartRevision).toBe(3);
  });
});

describe("consuming", () => {
  it("clears everything after a refresh", () => {
    const state = fold([
      { type: "kudo-created", kudoId: "a" },
      { type: "heart-changed" },
      { type: "consumed" },
    ]);
    expect(state).toEqual(INITIAL_REALTIME_STATE);
  });

  it("accepts new events after being consumed", () => {
    const state = fold([
      { type: "kudo-created", kudoId: "a" },
      { type: "consumed" },
      { type: "kudo-created", kudoId: "a" },
    ]);
    // Same id again AFTER a refresh is a genuinely new pending item — the previous
    // one is already on screen, so the dedupe must not span a consume.
    expect(state.pendingKudoIds).toEqual(["a"]);
  });
});
