import type { ClientSubscriptionDto, SessionDetailDto } from "@pilates/api-contracts";

import { bookedSubscription, isGuestPass } from "./booked-subscription";
import type { MoveOffer } from "./own-booking-footer";

/**
 * Idea 14: what a late cancel of this class may offer first. Only a move the
 * server takes: it refuses every one while a payment holds the Plan or a Freeze
 * covers the day; a guest keeps her sheet.
 */
export const moveOffer = ({
  detail,
  frozen,
  guest,
  onOpen,
  view,
}: {
  detail: SessionDetailDto;
  /** An approved Freeze covers the class's day. */
  frozen: boolean;
  /** Her Guest Pass holds the class. */
  guest: boolean;
  onOpen: MoveOffer["onOpen"];
  view: ClientSubscriptionDto | null;
}): MoveOffer | null => {
  const own = detail.yourBooking;
  if (own?.relation !== "this_class" || view === null || view.pause != null || frozen || guest) {
    return null;
  }
  return {
    booking: {
      bookingId: own.bookingId,
      classTypeName: detail.classType.name,
      endsAt: detail.endsAt,
      sessionId: detail.id,
      startsAt: detail.startsAt,
      trainerName: detail.trainerName,
    },
    movable: (subscriptionId) => {
      const holder = bookedSubscription(view, subscriptionId);
      return holder !== null && !isGuestPass(holder);
    },
    onOpen,
  };
};
