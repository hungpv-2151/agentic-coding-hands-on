"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { createClient } from "@/utils/supabase/client";
import {
  boardRealtimeReducer,
  INITIAL_REALTIME_STATE,
  type BoardRealtimeState,
} from "./board-realtime-buffer";

/**
 * Keeps the Live Board live.
 *
 * TWO MECHANISMS, and the asymmetry is deliberate — see
 * `supabase/migrations/*_broadcast_new_kudos.sql` for the full reasoning:
 *
 *   * New Kudos arrive as a BROADCAST carrying only `{ kudoId }`. A
 *     `postgres_changes` subscription on `public.kudos` cannot be used, because its
 *     select policy is author-only and widening it would stream `sender_id` for
 *     every anonymous Kudo to every browser.
 *   * Heart changes arrive as `postgres_changes` on `public.kudo_hearts`, which is
 *     safe: a heart row names the hearter, never the Kudo's sender.
 *
 * This hook does NOT fetch. It reports that something changed and hands back a
 * `refresh` that re-runs the Server Component with the current filters — so the
 * feed's ordering, filtering and image signing stay in exactly one place instead of
 * being reimplemented client-side against a masked view.
 */

/** Coalesce a burst into one refresh. An event day arrives in clumps, not evenly. */
const DEBOUNCE_MS = 1_500;

export interface UseBoardRealtimeResult extends BoardRealtimeState {
  /** How many new Kudos are waiting. */
  pendingCount: number;
  /** Pull them in — re-runs the server render and clears the pending state. */
  refresh: () => void;
}

export function useBoardRealtime(onRefresh: () => void): UseBoardRealtimeResult {
  const [state, dispatch] = useReducer(boardRealtimeReducer, INITIAL_REALTIME_STATE);

  // Held in a ref so changing the callback does not tear down and rebuild the
  // websocket — a re-render on every keystroke elsewhere on the page would
  // otherwise reconnect the channel.
  const onRefreshRef = useRef(onRefresh);
  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  const refresh = useCallback(() => {
    dispatch({ type: "consumed" });
    onRefreshRef.current();
  }, []);

  useEffect(() => {
    // `createClient()` reads the publishable key, so this works for signed-out
    // visitors too — the board is public and its liveness should be as well.
    const supabase = createClient();
    let debounce: ReturnType<typeof setTimeout> | undefined;

    const scheduleRefresh = () => {
      if (debounce) clearTimeout(debounce);
      debounce = setTimeout(() => {
        dispatch({ type: "consumed" });
        onRefreshRef.current();
      }, DEBOUNCE_MS);
    };

    const channel = supabase
      .channel("kudos-live-board")
      .on("broadcast", { event: "kudo_created" }, (message) => {
        const kudoId = (message.payload as { kudoId?: string } | null)?.kudoId;
        // Ignore a malformed payload rather than dispatching `undefined` into the
        // dedupe set, where it would swallow every subsequent event.
        if (typeof kudoId !== "string" || kudoId.length === 0) return;

        dispatch({ type: "kudo-created", kudoId });
        scheduleRefresh();
      })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "kudo_hearts" },
        () => {
          dispatch({ type: "heart-changed" });
          scheduleRefresh();
        },
      );

    try {
      channel.subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          // Log and carry on. A board that cannot reach Realtime is a static board,
          // which is a perfectly good board — it must never be an error screen.
          console.warn("[kudos-board] realtime channel %s; the board will not auto-update.", status);
        }
      });
    } catch (err) {
      console.warn("[kudos-board] could not subscribe to realtime:", err);
    }

    return () => {
      if (debounce) clearTimeout(debounce);
      // Both required: removeChannel tears down the subscription, and without it a
      // client-side navigation away and back leaks a second live channel.
      void supabase.removeChannel(channel);
    };
  }, []);

  return { ...state, pendingCount: state.pendingKudoIds.length, refresh };
}
