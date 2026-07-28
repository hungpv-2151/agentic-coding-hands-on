// Shared shape for countdown display state. Consolidates the two
// near-identical local `TimeParts` interfaces from
// app/(home)/hero-countdown.tsx and app/prelaunch/countdown.tsx.

export interface TimeParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  /** Whether the countdown has reached zero (homepage hero variant only). */
  reached?: boolean;
}
