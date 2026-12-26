import {
  type ClientSubscriptionSummaryDto,
  formatDateTime,
  formatListDate,
} from "@pilates/api-contracts";
import { BrandToast, formatTimeRange } from "@pilates/mobile-core";

import { planClasses } from "../home/plan-classes";
import { isGuestPass } from "./booked-subscription";
import { FirstClassSheet } from "./first-class-sheet";
import { classesLeftNote, usedFreeClass } from "./free-class-notice";
import type { ConfirmedBooking } from "./session-detail-screen";

/**
 * What Mis reservas says of the class just booked or changed: the notice at the
 * foot or, once, the welcome to her first class in its place.
 */
export function BookedNotice({
  booked,
  confirmed,
  onClose,
  onOpenGuide,
}: {
  /** The Subscription the Booking consumed (FIX-019). */
  booked: ClientSubscriptionSummaryDto | null;
  confirmed: ConfirmedBooking | null;
  onClose: () => void;
  onOpenGuide: () => void;
}) {
  const first = confirmed?.firstClass === true;
  return (
    <>
      <FirstClassSheet
        booking={first ? confirmed : null}
        onClose={onClose}
        onOpenGuide={onOpenGuide}
      />
      {confirmed === null || first ? null : confirmed.rescheduled === true ? (
        <BrandToast
          note={`${confirmed.classTypeName} · ${formatDateTime(confirmed.startsAt)}`}
          onClose={onClose}
          title="Clase cambiada"
        />
      ) : (
        <BrandToast
          note={
            isGuestPass(booked)
              ? usedFreeClass()
              : booked !== null
                ? classesLeftNote(planClasses(booked).left)
                : `${confirmed.classTypeName} · ${formatListDate(confirmed.startsAt)} · ${formatTimeRange(confirmed.startsAt, confirmed.endsAt)}`
          }
          onClose={onClose}
          title="Reserva confirmada"
        />
      )}
    </>
  );
}
