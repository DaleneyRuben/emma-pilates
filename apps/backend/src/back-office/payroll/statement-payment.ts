import { boliviaDate } from '../../time/bolivia-time';
import { BackOfficeError } from '../back-office-errors';

const maximumCentavos = 100_000_000;
const civilPattern = /^(\d{4})-(\d{2})-(\d{2})$/;

const civilDay = (text: string): Date | null => {
  const match = civilPattern.exec(text);
  if (match === null) return null;
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? date
    : null;
};

// Owner, 2026-11-28 (staff payments): «Monto» and «Fecha del pago» with
// «Cambiar». A positive whole amount in centavos, and a real day not after
// today in Bolivia; either left out keeps the total and today.
export const parsePayment = (
  input: { amountCentavos?: number; paidOn?: string },
  now: Date,
): { amountCentavos: number | null; paidOn: Date | null } => {
  if (
    input.amountCentavos !== undefined &&
    (!Number.isInteger(input.amountCentavos) ||
      input.amountCentavos <= 0 ||
      input.amountCentavos > maximumCentavos)
  ) {
    throw new BackOfficeError('invalid_back_office_value');
  }
  if (input.paidOn === undefined) {
    return { amountCentavos: input.amountCentavos ?? null, paidOn: null };
  }
  const paidOn = civilDay(input.paidOn);
  if (paidOn === null) throw new BackOfficeError('invalid_back_office_value');
  if (paidOn > boliviaDate(now)) throw new BackOfficeError('date_in_future');
  return { amountCentavos: input.amountCentavos ?? null, paidOn };
};
