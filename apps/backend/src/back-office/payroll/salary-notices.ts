import type { NewNotification } from '../../notifications/prisma-notification-store';
import { bolivianosText } from './pay-line-detail';

const monthNames = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

/** «noviembre», of a civil date at UTC midnight. */
export const monthName = (month: Date): string =>
  monthNames[month.getUTCMonth()];

// Owner, 2026-11-28 (staff payments): the person paid hears it, with the
// month when the payment pays a whole one. It opens Mis pagos. BG-3 (board
// E-F15): one short line, «Te pagamos Bs 2.340 por octubre.».
export const salaryPaidNotice = (input: {
  accountId: string;
  salaryPaymentId: string;
  amountCentavos: number;
  month: Date | null;
  occurredAt: Date;
}): NewNotification => ({
  accountId: input.accountId,
  category: 'subscription_payment',
  type: 'salary_paid',
  businessEventKey: `salary-paid:${input.salaryPaymentId}`,
  title: 'Te pagamos tu sueldo',
  message: `Te pagamos ${bolivianosText(input.amountCentavos)}${
    input.month === null ? '' : ` por ${monthName(input.month)}`
  }.`,
  destination: { type: 'own_pay', id: input.salaryPaymentId },
  occurredAt: input.occurredAt,
});
