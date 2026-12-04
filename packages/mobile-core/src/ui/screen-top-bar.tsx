import type { ReactNode } from "react";

import { ScreenHeader } from "./screen-header";

/** The pushed screen's header: the shared EncabezadoA (FIX-089). */
export function ScreenTopBar({
  action,
  actionBesideTitle,
  backLabel,
  fullBleed = false,
  onBack,
  title,
}: {
  action?: ReactNode;
  /** On a tablet, the action at the end of the title's line (19T). */
  actionBesideTitle?: boolean;
  /** The screen it returns to, beside the back disc (rule 1). */
  backLabel?: string;
  fullBleed?: boolean;
  onBack: () => void;
  title: string;
}) {
  return (
    <ScreenHeader
      action={action}
      actionBesideTitle={actionBesideTitle}
      backLabel={backLabel}
      fullBleed={fullBleed}
      inset
      onBack={onBack}
      testID="screen-top-bar"
      title={title}
    />
  );
}
