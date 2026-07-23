"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Montserrat } from "next/font/google";
import { POST_LAUNCH_PATH } from "@/lib/launch";

// Figma spec (node 2268:35127 "Countdown - Prelaunch page") uses Montserrat
// 700 for the title + unit labels. Loaded here (module scope of this file)
// so the class stays scoped to the countdown screen without touching the
// shared root layout.
const montserrat = Montserrat({ weight: "700", subsets: ["latin", "vietnamese"] });

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

interface CountdownProps {
  /** Absolute launch instant in epoch milliseconds. */
  launchAtMs: number;
  title: string;
  daysLabel: string;
  hoursLabel: string;
  minutesLabel: string;
  secondsLabel: string;
}

interface TimeParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

/** Zero-pad to at least 2 digits; never truncates (days can exceed 99). */
function padMin2(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
  return String(safe).padStart(2, "0");
}

/** Split remaining ms into zero-padded day/hour/minute strings, clamped at zero. */
function toTimeParts(remainingMs: number): TimeParts {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    return { days: "00", hours: "00", minutes: "00", seconds: "00" };
  }
  const days = Math.floor(remainingMs / MS_PER_DAY);
  const hours = Math.floor((remainingMs % MS_PER_DAY) / MS_PER_HOUR);
  const minutes = Math.floor((remainingMs % MS_PER_HOUR) / MS_PER_MINUTE);
  const seconds = Math.floor((remainingMs % MS_PER_MINUTE) / 1000);
  return { days: padMin2(days), hours: padMin2(hours), minutes: padMin2(minutes), seconds: padMin2(seconds) };
}

/**
 * One glass LED digit tile — reproduces Figma component 186:2619: a frosted
 * rounded rectangle (white-to-transparent gradient, gold hairline border,
 * heavy backdrop blur) with a single digit rendered on top.
 */
function DigitBox({ digit }: { digit: string }) {
  return (
    <div className="relative flex h-30.75 w-19.25 shrink-0 items-center justify-center">
      <div
        className="absolute inset-0 rounded-xl border-[0.75px] border-[#FFEA9E] opacity-50 backdrop-blur-[25px]"
        style={{
          background:
            "linear-gradient(180deg, #FFFFFF 0%, rgba(255,255,255,0.10) 100%)",
        }}
      />
      <span
        // The digit is seeded from the server clock at SSR and re-derived from
        // the client clock at hydration; a minute-boundary crossing between the
        // two would otherwise trip a hydration warning. The mount-time tick()
        // corrects any difference immediately, so suppress the transient diff.
        suppressHydrationWarning
        className="relative text-[73.73px] leading-none tracking-normal text-white tabular-nums"
        style={{ fontFamily: "'Digital Numbers', ui-monospace, monospace" }}
      >
        {digit}
      </span>
    </div>
  );
}

/** Renders every character of `value` as its own DigitBox (2+ tiles). */
function DigitPair({ value }: { value: string }) {
  return (
    <div className="flex items-center gap-5.25">
      {value.split("").map((digit, index) => (
        <DigitBox key={index} digit={digit} />
      ))}
    </div>
  );
}

function TimeUnit({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-start gap-5.25">
      <DigitPair value={value} />
      <span
        className={`${montserrat.className} text-[36px] leading-12 text-white`}
      >
        {label}
      </span>
    </div>
  );
}

/**
 * Full-screen countdown for /prelaunch. Ticks every second; once
 * `launchAtMs` has passed it redirects to the homepage exactly once. Falls
 * back to all-zero digits (no redirect) if `launchAtMs` is not a finite number.
 */
export function Countdown({
  launchAtMs,
  title,
  daysLabel,
  hoursLabel,
  minutesLabel,
  secondsLabel,
}: CountdownProps) {
  const router = useRouter();
  const [parts, setParts] = useState<TimeParts>(() =>
    toTimeParts(launchAtMs - Date.now()),
  );
  const hasRedirected = useRef(false);

  useEffect(() => {
    const tick = () => {
      const remaining = launchAtMs - Date.now();
      setParts(toTimeParts(remaining));
      if (Number.isFinite(remaining) && remaining <= 0 && !hasRedirected.current) {
        hasRedirected.current = true;
        router.replace(POST_LAUNCH_PATH);
      }
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [launchAtMs, router]);

  return (
    <main className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#00101A]">
      <div className="pointer-events-none absolute inset-0 z-0">
        <Image
          src="/prelaunch/countdown-background.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(18deg, #00101A 15.48%, rgba(0,18,29,0.46) 52.13%, rgba(0,19,32,0) 63.41%)",
          }}
        />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-6 px-6 py-24 text-center">
        <h1 className={`${montserrat.className} text-[36px] leading-12 text-white`}>
          {title}
        </h1>
        <div className="flex flex-wrap items-center justify-center gap-x-15 gap-y-10">
          {parts.days !== "00" && <TimeUnit value={parts.days} label={daysLabel} />}
          {(parts.days !== "00" || parts.hours !== "00") && <TimeUnit value={parts.hours} label={hoursLabel} />}
          {(parts.days !== "00" || parts.hours !== "00" || parts.minutes !== "00") && <TimeUnit value={parts.minutes} label={minutesLabel} />}
          {parts.days === "00" && <TimeUnit value={parts.seconds} label={secondsLabel} />}
        </div>
      </div>
    </main>
  );
}
