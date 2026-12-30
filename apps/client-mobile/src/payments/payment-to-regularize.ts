import type { ClientPauseDto, ClientSubscriptionDto } from "@pilates/api-contracts";

/** An observed payment and the Plan it bought. */
export type PaymentToRegularize = ClientPauseDto & { planName?: string };

/**
 * The payment «Regulariza tu pago» is about: the one the notice names, or the
 * one that holds her Plan, or else another of hers still observed.
 */
export function paymentToRegularize(
  view: ClientSubscriptionDto,
  paymentId?: string,
): PaymentToRegularize | undefined {
  const observed: PaymentToRegularize[] = [
    ...(view.pause == null ? [] : [{ ...view.pause, planName: view.subscription?.planName }]),
    ...(view.otherObservedPayments ?? []),
  ];
  return paymentId === undefined
    ? observed[0]
    : observed.find((payment) => payment.paymentId === paymentId);
}
