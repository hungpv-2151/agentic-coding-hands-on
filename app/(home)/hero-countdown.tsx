"use client";

import { useEffect, useState } from "react";

// Homepage hero countdown. Counts down to NEXT_PUBLIC_EVENT_AT (the awards
// ceremony) — a SEPARATE instant from the site-open gate that drives
// /prelaunch. DAYS/HOURS/MINUTES only (no seconds), and it never redirects:
// once the ceremony instant passes it holds 00 00 00 and hides "Coming soon".

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

interface HeroCountdownProps {
  /** Ceremony instant in epoch ms, or null/undefined when unconfigured. */
  eventAtMs?: number | null;
  comingSoonLabel: string;
  labels: { days: string; hours: string; minutes: string, seconds: string };
}

interface TimeParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  reached: boolean;
}

/** Zero-pad to at least 2 digits (days may exceed 99, never truncated). */
function padMin2(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
  return String(safe).padStart(2, "0");
}

/** Split remaining ms into zero-padded day/hour/minute strings, clamped at 0. */
function toTimeParts(remainingMs: number): TimeParts {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    return { days: "00", hours: "00", minutes: "00", seconds: "00", reached: true };
  }

  const days = Math.floor(remainingMs / MS_PER_DAY);
  const hours = Math.floor((remainingMs % MS_PER_DAY) / MS_PER_HOUR);
  const minutes = Math.floor((remainingMs % MS_PER_HOUR) / MS_PER_MINUTE);
  const seconds = Math.floor((remainingMs % MS_PER_MINUTE) / 1000);

  return {
    days: padMin2(days),
    hours: padMin2(hours),
    minutes: padMin2(minutes),
    seconds: padMin2(seconds),
    reached: false,
  };
}

function remainingFrom(eventAtMs?: number | null): number {
  return typeof eventAtMs === "number" && Number.isFinite(eventAtMs)
    ? eventAtMs - Date.now()
    : 0;
}

/** One light rounded tile showing a two-digit value + its unit label. */
function TimeUnit({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex min-w-[72px] items-center justify-center rounded-lg bg-white/90 px-4 py-3 text-4xl font-bold tabular-nums text-[#00101A]">
        <span suppressHydrationWarning>{value}</span>
      </div>
      <span className="text-xs font-semibold tracking-widest text-white/80">
        {label}
      </span>
    </div>
  );
}

/**
 * Ticks every second. Seeds from the event instant at SSR and re-derives on the
 * client; the mount-time tick corrects any minute-boundary skew immediately, so
 * digit text is marked suppressHydrationWarning.
 */
export function HeroCountdown({
  eventAtMs,
  comingSoonLabel,
  labels,
}: HeroCountdownProps) {
  const [parts, setParts] = useState<TimeParts>(() =>
    toTimeParts(remainingFrom(eventAtMs)),
  );

  useEffect(() => {
    const tick = () => setParts(toTimeParts(remainingFrom(eventAtMs)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [eventAtMs]);

  return (
    <div className="flex flex-col items-start gap-4">
      {!parts.reached && (
        <span
          suppressHydrationWarning
          className="text-lg font-medium text-white/80"
        >
          {comingSoonLabel}
        </span>
      )}
      <div className="flex items-start gap-4">
        {parts.days !== "00" && <TimeUnit value={parts.days} label={labels.days} />}
        {(parts.days !== "00" || parts.hours !== "00") && <TimeUnit value={parts.hours} label={labels.hours} />}
        {(parts.days !== "00" || parts.hours !== "00" || parts.minutes !== "00") && <TimeUnit value={parts.minutes} label={labels.minutes} />}
        {parts.days === "00" && <TimeUnit value={parts.seconds} label={labels.seconds} />}
      </div>
    </div>
  );
}
