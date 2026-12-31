import { formatMoney } from "@pilates/api-contracts";
import type { TextTone } from "@pilates/mobile-core";

/**
 * An amount typed into «Efectivo contado» or a salary's «Monto», in centavos,
 * read as the web reads it: the comma is the decimal separator and dots group
 * thousands («1.500», «1.500,50»), except a lone dot before one or two digits
 * («520.50»). Anything else, or over seven digits, is unreadable.
 */
export function parseCountedCentavos(text: string): number | null {
  const value = text.trim().replace(/^(\d+)\.(\d{1,2})$/, "$1,$2");
  const match = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(value);
  const whole = (match?.[1] ?? "").replaceAll(".", "");
  if (match === null || whole.length > 7) return null;
  return Number(whole) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

// «Bs 0,00», «+Bs 5,50», «−Bs 10,00» (a true minus sign, as S25 writes it).
export function formatSignedBolivianos(centavos: number): string {
  if (centavos === 0) return formatMoney(0);
  return `${centavos > 0 ? "+" : "−"}${formatMoney(Math.abs(centavos))}`;
}

// The difference says itself in words; its text keeps the one ink (follow-up 285).
export type DifferenceTone = { label: string; tone: TextTone };

export function describeDifference(centavos: number): DifferenceTone {
  if (centavos === 0) return { label: "Cuadra", tone: "ink" };
  return { label: centavos < 0 ? "Falta efectivo" : "Sobra efectivo", tone: "ink" };
}

// «Cuadra», «Falta Bs 10,00», «Sobra Bs 5,50»: the difference as Cerrar caja reads it (FIX-083).
export function differenceValue(centavos: number): string {
  if (centavos === 0) return "Cuadra";
  const amount = formatMoney(Math.abs(centavos));
  return centavos < 0 ? `Falta ${amount}` : `Sobra ${amount}`;
}

// «Cuadra», «Faltan Bs 10», «Sobran Bs 5,50»: the closed day (E-S07, decision 5.10, OQ-15).
export function summaryDifference(centavos: number): string {
  if (centavos === 0) return "Cuadra";
  const amount = formatMoney(Math.abs(centavos));
  return centavos < 0 ? `Faltan ${amount}` : `Sobran ${amount}`;
}

export const cashCloseProblems: Record<string, string> = {
  cash_close_already_recorded: "La caja de hoy ya se cerró en esta sucursal.",
  branch_not_assigned: "Solo puedes cerrar la caja de tus sucursales.",
};

export const cashCloseFailure = "No pudimos cerrar la caja. Inténtalo de nuevo.";
