"use client";

import { useState } from "react";
import type { FloatingActionButtonLabels } from "@/types/fab";
import type { RulesPanelContent } from "@/types/rules";
import { RulesPanel } from "@/components/rules-panel";
import { FloatingActionButton } from "./floating-action-button";

interface HomeFloatingActionsProps {
  fabLabels: FloatingActionButtonLabels;
  rulesContent: RulesPanelContent;
}

/**
 * Owns the "Thể lệ" panel's open state for the homepage. The floating action
 * button raises `onRulesClick`; <RulesPanel> (MoMorph b1Filzi9i6) is
 * presentational, so it is mounted only while open.
 *
 * Both components are already client components; this wrapper exists so the
 * homepage itself can stay a server component and keep passing localized copy
 * down from `getHomeMessages()`.
 */
export function HomeFloatingActions({ fabLabels, rulesContent }: HomeFloatingActionsProps) {
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <>
      <FloatingActionButton labels={fabLabels} onRulesClick={() => setRulesOpen(true)} />
      {rulesOpen && (
        <RulesPanel
          content={rulesContent}
          onClose={() => setRulesOpen(false)}
          // The KUDOS submission form (Figma 520:11602) is not built yet, so
          // the panel simply steps out of the way rather than dead-ending on a
          // "#" link. Point this at the form once it lands.
          onWriteKudos={() => setRulesOpen(false)}
        />
      )}
    </>
  );
}
