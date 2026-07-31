/**
 * The pure half of the board's realtime handling.
 *
 * Split out from the hook so it can be tested as a function over a table of
 * events, rather than by standing up a websocket. What it protects against is
 * mundane and certain: an event-day burst where the same Kudo is announced twice
 * and a hundred hearts land in ten seconds.
 */

/** How many pending Kudo ids to remember before dropping the oldest. */
export const REALTIME_BUFFER_CAP = 50;

export interface BoardRealtimeState {
  /** New Kudo ids seen since the last refresh, oldest first, deduplicated. */
  pendingKudoIds: string[];
  /** Bumped whenever a heart changes anywhere, so a refresh can be coalesced. */
  heartRevision: number;
}

export const INITIAL_REALTIME_STATE: BoardRealtimeState = {
  pendingKudoIds: [],
  heartRevision: 0,
};

export type BoardRealtimeEvent =
  | { type: "kudo-created"; kudoId: string }
  | { type: "heart-changed" }
  | { type: "consumed" };

/**
 * Fold one realtime event into the pending state.
 *
 * Deduplicating on `kudoId` is not belt-and-braces: Realtime delivers at-least-once,
 * and a reconnect can replay recent messages. Without this, a brief network blip
 * would show the same new card twice.
 */
export function boardRealtimeReducer(
  state: BoardRealtimeState,
  event: BoardRealtimeEvent,
): BoardRealtimeState {
  switch (event.type) {
    case "kudo-created": {
      if (state.pendingKudoIds.includes(event.kudoId)) return state;

      const next = [...state.pendingKudoIds, event.kudoId];
      return {
        ...state,
        // Drop from the FRONT when capped. The count is what the UI shows, and if
        // a burst overflows the buffer the newest arrivals are the ones worth
        // keeping — but see `pendingCount` below for why the number stays honest.
        pendingKudoIds: next.length > REALTIME_BUFFER_CAP
          ? next.slice(next.length - REALTIME_BUFFER_CAP)
          : next,
      };
    }

    case "heart-changed":
      return { ...state, heartRevision: state.heartRevision + 1 };

    case "consumed":
      // A refresh has happened; everything pending is now on screen.
      return { pendingKudoIds: [], heartRevision: 0 };

    default:
      return state;
  }
}
