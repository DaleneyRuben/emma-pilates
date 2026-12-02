import { ScreenHeader } from "@pilates/mobile-core";
import type { ReactNode } from "react";

/**
 * A pushed screen's top: the shared header, the back control with `back` (the
 * screen it returns to) on its own row and the screen's own large title under
 * it (redesign, rule 1: «volver con nombre»).
 */
export function BackBar({
  back,
  onBack,
  subtitle,
  title,
  trailing,
}: {
  back?: string;
  /** Left out beside a list (decision 7), where the screen has no way back. */
  onBack?: () => void;
  subtitle?: string;
  title?: string;
  trailing?: ReactNode;
}) {
  return (
    <ScreenHeader
      action={trailing}
      backLabel={back}
      onBack={onBack}
      subtitle={subtitle}
      testID="back-bar-block"
      title={title}
    />
  );
}
