"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { FloatingActionButtonLabels } from "@/types/fab";
import type { RulesPanelContent } from "@/types/rules";
import type { KudosMessages } from "@/types/i18n";
import { RulesPanel } from "@/components/rules-panel";
import { FloatingActionButton } from "./floating-action-button";
import { KudoModalContainer } from "./kudo-modal/kudo-modal-container";

interface HomeFloatingActionsProps {
  fabLabels: FloatingActionButtonLabels;
  rulesContent: RulesPanelContent;
  kudosMessages: KudosMessages;
  /**
   * Whether the visitor has a session. The homepage is a PUBLIC route, so the
   * triggers are visible to everyone — but writing a Kudo is not possible
   * without a session, and the Server Action refuses one either way.
   */
  isAuthenticated: boolean;
  communityGuidelinesHref?: string;
}

/**
 * Owns the open state for the "Thể lệ" panel and the "Viết Kudo" modal
 * (MoMorph `ihQ26W78P2`, Figma 520:11602).
 *
 * Both components are already client components; this wrapper exists so the
 * homepage itself can stay a server component and keep passing localized copy
 * down from `getHomeMessages()` / `getKudosMessages()`.
 */
export function HomeFloatingActions({
  fabLabels,
  rulesContent,
  kudosMessages,
  isAuthenticated,
  communityGuidelinesHref,
}: HomeFloatingActionsProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [kudoOpen, setKudoOpen] = useState(false);
  const router = useRouter();

  /**
   * Signed-out visitors go to /login rather than into a modal they could fill
   * in and never submit — the action would reject it (test case ID-1). Sending
   * them away at the trigger is the honest failure.
   */
  function openKudoModal() {
    setRulesOpen(false);

    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    setKudoOpen(true);
  }

  return (
    <>
      <FloatingActionButton
        labels={fabLabels}
        onRulesClick={() => setRulesOpen(true)}
        onWriteKudosClick={openKudoModal}
      />

      {/* Only one dialog is ever mounted: two live `useModalDialog` instances
          would each try to restore focus on unmount and fight over it. */}
      {rulesOpen && !kudoOpen && (
        <RulesPanel
          content={rulesContent}
          onClose={() => setRulesOpen(false)}
          onWriteKudos={openKudoModal}
        />
      )}

      {kudoOpen && (
        <KudoModalContainer
          t={kudosMessages}
          onClose={() => setKudoOpen(false)}
          communityGuidelinesHref={communityGuidelinesHref}
        />
      )}
    </>
  );
}
