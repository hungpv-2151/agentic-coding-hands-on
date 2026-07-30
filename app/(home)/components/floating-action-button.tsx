"use client";

import { useState } from "react";
import { montserrat } from "@/styles/fonts";
import { IconClose, IconPen } from "@/components/icons";
import type { FloatingActionButtonLabels } from "@/types/fab";

const GOLD = "#FFEA9E";
const INK = "#00101A";
const RED = "#D4271D";

interface FloatingActionButtonProps {
  /** Button copy. Defaults to the Figma copy so the component previews standalone. */
  labels?: FloatingActionButtonLabels;
  /** Opens the shared "Thể lệ" panel (MoMorph b1Filzi9i6). */
  onRulesClick: () => void;
  /**
   * Opens the "Viết Kudo" modal (MoMorph ihQ26W78P2). When supplied, the
   * "Viết KUDOS" action becomes a button; without it the component falls back
   * to a plain link so it still previews standalone.
   */
  onWriteKudosClick?: () => void;
  writeKudosHref?: string;
}

/** mm:214:3752 — Sun* logo mark ("thể lệ" icon), multi-color — kept as-is per design. */
function SunLogoIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7.26547 9.37812L13.0705 11.4714C13.6575 11.7001 14.1668 12.4425 13.6964 13.2496C13.3856 13.8582 11.0679 16.3831 11.0679 16.3831C11.055 16.4305 3.57957 13.6553 3.57957 13.6553C2.97101 13.4222 2.6171 12.7878 2.81563 12.0497C3.01417 11.3117 6.56196 9.09758 7.26547 9.3738V9.37812Z" fill="#B72927" />
      <path d="M7.2706 9.37397L13.0757 11.4672C13.6627 11.696 14.1719 12.4384 13.7015 13.2455C13.3907 13.854 11.073 16.3789 11.073 16.3789C11.0601 16.4264 3.5847 13.6512 3.5847 13.6512C2.97614 13.4181 2.62222 12.7836 2.82076 12.0456C3.0193 11.3076 6.56708 9.09343 7.2706 9.36965V9.37397Z" fill="url(#fab-sun-a)" style={{ mixBlendMode: "multiply" }} />
      <path d="M7.26547 9.37397L13.0705 11.4672C13.6575 11.696 14.1668 12.4384 13.6964 13.2455C13.3856 13.854 11.0679 16.3789 11.0679 16.3789C11.055 16.4264 3.57957 13.6512 3.57957 13.6512C2.97101 13.4181 2.6171 12.7836 2.81563 12.0456C3.01417 11.3076 6.56196 9.09343 7.26547 9.36965V9.37397Z" fill="url(#fab-sun-b)" style={{ mixBlendMode: "multiply" }} />
      <path d="M14.6935 9.05447C14.905 8.86025 17.9996 5.99872 21.979 2.55452C22.0308 2.50704 21.979 2.42503 21.9142 2.45525C20.0799 3.39183 16.394 4.25504 16.394 4.25504L8.8323 5.66206C6.25563 6.18862 6.01825 6.62023 4.97808 8.29485L4.70185 8.73077C4.68891 8.75235 4.24867 9.5465 2.83301 12.0023C3.26461 11.2557 3.75232 11.1952 6.6527 10.6514C7.20516 10.5349 8.52155 10.2328 9.34591 10.0644C10.4897 9.83136 14.387 9.1149 14.6633 9.0631C14.6762 9.0631 14.6805 9.05879 14.6892 9.05016L14.6935 9.05447Z" fill="#E73928" />
      <path d="M4.9608 15.4035L2 20.7252L7.81371 19.3527C10.3861 18.8132 10.6234 18.3816 11.6593 16.7027L11.9355 16.2624C11.9355 16.2624 12.2679 15.7531 13.6965 13.2542C13.2908 13.9965 11.6981 13.9836 9.98036 14.3547C9.4279 14.4756 4.96512 15.4035 4.96512 15.4035H4.9608Z" fill="#E73928" />
      <defs>
        <linearGradient id="fab-sun-a" x1="10.1149" y1="16.8752" x2="7.36987" y2="10.2544" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" />
          <stop offset="1" stopColor="#7E1E30" />
        </linearGradient>
        <linearGradient id="fab-sun-b" x1="8.73724" y1="13.3275" x2="10.8219" y2="17.1342" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" />
          <stop offset="1" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** mm:186:1567 — shared gold pill row styling, used by both "Thể lệ" and "Viết KUDOS". */
const GOLD_ACTION_CLASS =
  "flex h-16 items-center gap-2 rounded p-4 text-2xl leading-8 shadow-sm transition-shadow duration-200 ease-out hover:shadow-md";

/** Gold pill rendered as a link ("Viết KUDOS" navigates away). */
function GoldActionLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <a
      href={href}
      className={`${montserrat.className} ${GOLD_ACTION_CLASS}`}
      style={{ backgroundColor: GOLD, color: INK }}
    >
      {icon}
      <span className="whitespace-nowrap">{label}</span>
    </a>
  );
}

/** Gold pill rendered as a button ("Thể lệ" opens a panel, it does not navigate). */
function GoldActionButton({
  onClick,
  icon,
  label,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${montserrat.className} ${GOLD_ACTION_CLASS}`}
      style={{ backgroundColor: GOLD, color: INK }}
    >
      {icon}
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}

/**
 * Homepage floating action button (SAA 2025). Presentational: owns its own
 * open/closed state only — no data fetching, no auth/server-action imports.
 *
 * Collapsed: gold pill with pen icon / "/" / Sun* icon — click expands.
 * Expanded: "Thể lệ" + "Viết KUDOS" gold actions stacked above a red close (×)
 * button — click × (or Escape via native focus) collapses back.
 *
 * "Thể lệ" is a button, not a link: it raises `onRulesClick` so the owner can
 * open the shared rules panel (MoMorph b1Filzi9i6) over the current page.
 */
export function FloatingActionButton({
  labels = { rules: "Thể lệ", writeKudos: "Viết KUDOS" },
  onRulesClick,
  onWriteKudosClick,
  writeKudosHref = "#",
}: FloatingActionButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    // mm:313:9138 / mm:313:9140 — fixed bottom-right, above page content.
    <div className="fixed right-[19px] bottom-[120px] z-100">
      {open ? (
        // mm:313:9140 — expanded stack (gap 20px, bottom-right aligned).
        <div className="flex flex-col items-end gap-5">
          <GoldActionButton onClick={onRulesClick} icon={<SunLogoIcon />} label={labels.rules} />
          {onWriteKudosClick ? (
            <GoldActionButton
              onClick={onWriteKudosClick}
              icon={<IconPen aria-hidden="true" />}
              label={labels.writeKudos}
            />
          ) : (
            <GoldActionLink
              href={writeKudosHref}
              icon={<IconPen aria-hidden="true" />}
              label={labels.writeKudos}
            />
          )}
          {/* mm:I313:9140;214:3827 — red circular close button */}
          <button
            type="button"
            aria-expanded={true}
            aria-label="Đóng"
            onClick={() => setOpen(false)}
            className="flex h-14 w-14 items-center justify-center rounded-full text-white shadow-sm transition-shadow duration-200 ease-out hover:shadow-md"
            style={{ backgroundColor: RED }}
          >
            <IconClose aria-hidden="true" />
          </button>
        </div>
      ) : (
        // mm:I313:9138;214:3839 — collapsed gold pill trigger.
        <button
          type="button"
          aria-expanded={false}
          aria-label="Mở nhanh Thể lệ / Viết KUDOS"
          onClick={() => setOpen(true)}
          className="flex h-16 items-center gap-2 rounded-full p-4 shadow-[0_4px_4px_0_rgba(0,0,0,0.25),0_0_6px_0_#FAE287] transition-shadow duration-200 ease-out hover:shadow-[0_6px_10px_0_rgba(0,0,0,0.3),0_0_8px_0_#FAE287]"
          style={{ backgroundColor: GOLD, color: INK }}
        >
          <IconPen aria-hidden="true" />
          {/* mm:I313:9138;214:3839;186:1568 — "/" separator */}
          <span className={`${montserrat.className} text-2xl leading-8`}>/</span>
          {/* mm:I313:9138;214:3839;186:1766 — Sun* logo icon */}
          <SunLogoIcon />
        </button>
      )}
    </div>
  );
}
