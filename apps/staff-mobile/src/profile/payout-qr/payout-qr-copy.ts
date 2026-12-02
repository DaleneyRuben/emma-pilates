import type { PayoutQrDto } from "@pilates/api-contracts";

export type PayoutQrTone = "muted" | "error";

/**
 * Owner, 2026-11-28: the value at the end of «Tu QR de cobro» and «Mi QR de
 * cobro». A QR has no last valid day any more: nothing while it is saved,
 * «Tiene un problema» once Administration reports one.
 */
export const payoutQrRowValue = (
  qr: Pick<PayoutQrDto, "problem"> | null,
): { text: string; tone: PayoutQrTone } | undefined => {
  if (qr === null) return { text: "Sin subir", tone: "muted" };
  if (qr.problem != null) return { text: "Tiene un problema", tone: "error" };
  return undefined;
};

/** E-M08: what Administration said, as the push says it. */
export const payoutQrProblemLine = (reason: string | null): string =>
  reason === null
    ? "Administración avisó que tu QR tiene un problema. Sube uno nuevo para que puedan pagarte."
    : `Administración avisó: «${withPeriod(reason)}» Sube uno nuevo para que puedan pagarte.`;

/** E44: the quoted reason ends its own sentence, so «Sube…» never runs on. */
function withPeriod(text: string): string {
  const trimmed = text.trim();
  return /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}
