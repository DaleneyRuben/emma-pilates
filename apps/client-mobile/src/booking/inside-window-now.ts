import type { UpcomingBookingDto } from "@pilates/api-contracts";
import { isInsideCancellationWindow } from "@pilates/mobile-core";

// ADR-0016: the server takes a cancel inside the window as late and keeps the
// class spent, so the clock is read when she taps, not when the list mounted,
// and a late one goes to the class detail's sheet (C04z2).
export function insideWindowNow(
  item: UpcomingBookingDto,
  windowMinutes: number | undefined,
): boolean {
  return (
    windowMinutes !== undefined &&
    isInsideCancellationWindow(item.startsAt, new Date(Date.now()), windowMinutes)
  );
}
