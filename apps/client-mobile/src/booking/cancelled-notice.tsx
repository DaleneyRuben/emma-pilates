import type { ClientSubscriptionSummaryDto } from "@pilates/api-contracts";
import { BrandToast } from "@pilates/mobile-core";

import { planClasses } from "../home/plan-classes";
import { isGuestPass } from "./booked-subscription";
import { classesLeftNote } from "./free-class-notice";

const returnedNote = (to: ClientSubscriptionSummaryDto | null): string => {
  if (isGuestPass(to)) return "Tu clase de invitada vuelve a estar disponible.";
  return to === null
    ? "La clase volvió a tu plan"
    : `La clase volvió a tu plan · ${classesLeftNote(planClasses(to).left)}`;
};

/**
 * «Reserva cancelada» in Mis reservas. Its sheet only cancels outside the
 * window, where the class comes back (restoreBookedClass); a late one goes
 * through the class detail. A booking that was already gone may have been
 * moved to another day, its class still spent, so nothing is said of it.
 */
export function CancelledNotice({
  onClose,
  returned,
  returnedTo,
}: {
  onClose: () => void;
  returned: boolean;
  returnedTo: ClientSubscriptionSummaryDto | null;
}) {
  return (
    <BrandToast
      note={returned ? returnedNote(returnedTo) : undefined}
      onClose={onClose}
      title="Reserva cancelada"
    />
  );
}
