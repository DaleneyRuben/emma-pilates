import { spacing, useWideScreen } from "@pilates/mobile-core";

/**
 * What a Screen adds under its title: the header already leaves 8, and the
 * boards ask for 10 on a phone and 14 or 16 on a tablet (audit 1-44).
 */
export function useTitleGap({
  phone = spacing.xxs,
  tablet = spacing.sm,
}: { phone?: number; tablet?: number } = {}) {
  return { gap: useWideScreen() ? tablet : phone };
}
