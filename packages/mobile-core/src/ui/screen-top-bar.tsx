import type { ReactNode } from "react";

import { ScreenHeader } from "./screen-header";
import type { TabletColumnWidth } from "./tablet-layout";

/** The pushed screen's header: the shared EncabezadoA (FIX-089). */
export function ScreenTopBar({
  action,
  actionBesideTitle,
  backLabel,
  fullBleed = false,
  onBack,
  tabletWidth,
  title,
}: {
  action?: ReactNode;
  /** On a tablet, the action at the end of the title's line (19T). */
  actionBesideTitle?: boolean;
  /** The screen it returns to, beside the back disc (rule 1). */
  backLabel?: string;
  fullBleed?: boolean;
  onBack: () => void;
  /** On a tablet, the header in the same centred column as the screen (08Tm, 12Tv). */
  tabletWidth?: TabletColumnWidth;
  /** Omitted when the screen draws its own title under it (Mi plan). */
  title?: string;
}) {
  return (
    <ScreenHeader
      action={action}
      actionBesideTitle={actionBesideTitle}
      backLabel={backLabel}
      fullBleed={fullBleed}
      inset
      onBack={onBack}
      tabletWidth={tabletWidth}
      testID="screen-top-bar"
      title={title}
    />
  );
}
