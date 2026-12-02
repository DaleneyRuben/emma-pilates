import type { ReactNode } from "react";

import { ScreenHeader } from "./screen-header";

/** The pushed screen's header: the shared EncabezadoA (FIX-089). */
export function ScreenTopBar({
  action,
  backLabel,
  fullBleed = false,
  onBack,
  title,
}: {
  action?: ReactNode;
  /** The screen it returns to, beside the back disc (rule 1). */
  backLabel?: string;
  fullBleed?: boolean;
  onBack: () => void;
  title: string;
}) {
  return (
    <ScreenHeader
      action={action}
      backLabel={backLabel}
      fullBleed={fullBleed}
      inset
      onBack={onBack}
      testID="screen-top-bar"
      title={title}
    />
  );
}
