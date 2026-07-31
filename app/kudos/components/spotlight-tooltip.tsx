export interface SpotlightTooltipProps {
  /** Recipient's display name. */
  name: string;
  /** ISO 8601 — the moment `name` most recently received a Kudo. */
  receivedAt: string;
  /** Pointer position, in pixels relative to the tooltip's positioned ancestor. */
  x: number;
  y: number;
  /** Label placed before the formatted timestamp. */
  receivedAtLabel?: string;
}

/** `HH:mm - MM/DD/YYYY`, matching the format `types/kudos-board.ts` documents for `BoardKudo.createdAt` (spec C.3.4) — reused here so every "when was this Kudo" reading in the app agrees. */
function formatReceivedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => value.toString().padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())} - ${pad(date.getMonth() + 1)}/${pad(date.getDate())}/${date.getFullYear()}`;
}

/**
 * Hover tooltip for a Spotlight node (spec B.7, TC 33ca8f8a — "Tooltip
 * displays name and time received Kudos"). No Figma frame draws this state
 * explicitly (it only exists on hover), so the chrome follows the app's
 * existing dark-panel convention (`bg-surface-panel` + bronze border, same
 * pairing `styles/theme.css` documents for login dropdowns) rather than a
 * traced node.
 */
export function SpotlightTooltip({
  name,
  receivedAt,
  x,
  y,
  receivedAtLabel = "Nhận lúc",
}: SpotlightTooltipProps) {
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-bronze bg-surface-panel px-3 py-2 text-sm shadow-lg"
      style={{ left: x, top: y - 12 }}
    >
      <p className="font-bold text-white">{name}</p>
      <p className="text-white/70">
        {receivedAtLabel} {formatReceivedAt(receivedAt)}
      </p>
    </div>
  );
}
