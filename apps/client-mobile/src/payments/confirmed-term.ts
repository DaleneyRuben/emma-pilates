type Term = { id: string; startsOn: string; endsOn: string };
type ConfirmedPayment = { startsOn?: string; subscriptionId?: string | null };

/**
 * What Estado del pago says about a confirmed Plan's dates. Tester C2: a
 * renewal paid ahead starts after the Plan she has, so it gives its start and
 * its own end (never the current Plan's); otherwise the Plan is active and
 * only its end is given.
 */
export function confirmedTerm(
  payment: ConfirmedPayment,
  active: Term | null | undefined,
  next: Term | null | undefined,
  today: string,
): { startsOn?: string; endsOn?: string } {
  const startsOn = payment.startsOn;
  if (startsOn === undefined || startsOn <= today) {
    return active == null ? {} : { endsOn: active.endsOn };
  }
  const own = [next, active].find(
    (term) =>
      term != null &&
      (payment.subscriptionId == null
        ? term.startsOn === startsOn
        : term.id === payment.subscriptionId),
  );
  return own == null ? { startsOn } : { startsOn, endsOn: own.endsOn };
}
