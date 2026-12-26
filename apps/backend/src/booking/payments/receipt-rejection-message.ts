// The studio writes the reason, with or without its own closing mark. What
// the Client can do next depends on the payment.
export const receiptRejectionMessage = (
  reason: string,
  nextStep: string,
): string => {
  const written = reason.trim();
  const sentence = /[.!?…][)»”"]?$/.test(written) ? written : `${written}.`;
  return `Motivo: ${sentence} ${nextStep}`;
};
