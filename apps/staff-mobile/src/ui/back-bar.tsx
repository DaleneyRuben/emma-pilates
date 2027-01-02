import { ScreenHeader, type TabletColumnWidth } from "@pilates/mobile-core";
import type { ReactNode } from "react";

import { usePreviousScreenLabel } from "./previous-screen-label";
import { useColumnWidth } from "./review-column";

/**
 * A pushed screen's top: the shared header, the back control with `back` (the
 * screen it returns to) on its own row and the screen's own large title under
 * it (redesign, rule 1: «volver con nombre»).
 */
export function BackBar({
  back,
  column = false,
  onBack,
  subtitle,
  tabletWidth,
  title,
  trailing,
}: {
  back?: string;
  /** Over a `ReviewColumn`: the title starts where the column does (rule R01). */
  column?: boolean;
  /** Left out beside a list (decision 7), where the screen has no way back. */
  onBack?: () => void;
  subtitle?: string;
  /** The width of the centred column under it on a tablet (10A). */
  tabletWidth?: TabletColumnWidth;
  title?: string;
  trailing?: ReactNode;
}) {
  // Audit E7: with no name given, the back control names the screen under it.
  const previous = usePreviousScreenLabel();
  const columnWidth = useColumnWidth();
  return (
    <ScreenHeader
      action={trailing}
      backLabel={back ?? (onBack === undefined ? undefined : previous)}
      onBack={onBack}
      subtitle={subtitle}
      tabletWidth={tabletWidth ?? (column ? columnWidth : undefined)}
      testID="back-bar-block"
      title={title}
    />
  );
}
