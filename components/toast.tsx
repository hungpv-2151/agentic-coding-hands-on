"use client";

import { useEffect, useRef, useState } from "react";
import { montserrat } from "@/styles/fonts";
import { IconClose } from "@/components/icons";

const AUTO_DISMISS_MS = 8000;

interface ToastProps {
  message: string;
  dismissLabel: string;
  /** `alert` interrupts a screen reader; `status` waits for a pause. */
  tone?: "error" | "info";
  onDismiss?: () => void;
}

/**
 * A single transient message, anchored bottom-centre.
 *
 * First toast in this codebase — built deliberately small. It renders one
 * message and owns nothing else: no queue, no context, no global store. A
 * second caller can mount a second instance. When something genuinely needs
 * stacking or deduplication, that is the moment to add it, not before.
 *
 * `role="alert"` (error tone) interrupts a screen reader immediately, which is
 * right for "your sign-in was refused" — the user is otherwise given no reason
 * why they are back on the homepage and still signed out.
 *
 * Auto-dismisses, but the timer is cleared on hover/focus so it cannot vanish
 * mid-read, and the close button is always available for anyone who would
 * rather not wait.
 */
export function Toast({ message, dismissLabel, tone = "error", onDismiss }: ToastProps) {
  const [visible, setVisible] = useState(true);
  const [paused, setPaused] = useState(false);
  const dismissRef = useRef(onDismiss);

  // Kept in a ref so a caller passing an inline arrow does not restart the
  // countdown on every render.
  useEffect(() => {
    dismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (paused) return;

    const timer = setTimeout(() => {
      setVisible(false);
      dismissRef.current?.();
    }, AUTO_DISMISS_MS);

    return () => clearTimeout(timer);
  }, [paused]);

  if (!visible) return null;

  function dismiss() {
    setVisible(false);
    dismissRef.current?.();
  }

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`${montserrat.className} fixed bottom-8 left-1/2 z-[200] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-start gap-3 rounded-lg px-5 py-4 shadow-lg ${
        tone === "error" ? "bg-[#D4271D] text-white" : "bg-ink text-white"
      }`}
    >
      <p className="text-base leading-6">{message}</p>
      <button
        type="button"
        onClick={dismiss}
        aria-label={dismissLabel}
        className="shrink-0 rounded p-0.5 transition-opacity duration-200 hover:opacity-70"
      >
        <IconClose aria-hidden="true" />
      </button>
    </div>
  );
}
