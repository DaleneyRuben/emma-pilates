import type { NewNotification } from '../../notifications/prisma-notification-store';
import { bolivianosText, civilListDate } from './pay-line-detail';
import type { PayPeriod } from './pay-period';
import { paidForText } from './pay-period-label';

export { monthName } from './pay-period-label';

// Owner, 2026-11-28 (staff payments): the person paid hears it; it opens
// Mis pagos. Follow-up 339b (owner, 2026-12-17): short, the period in the
// title, «Te pagamos Bs 845 por la quincena 16–30 nov.», nothing under it; an
// Evaluation names its Client and day under it. A payment with no statement
// says only the amount.
export const salaryPaidNotice = (input: {
  accountId: string;
  salaryPaymentId: string;
  amountCentavos: number;
  period: PayPeriod | null;
  evaluationClientName?: string | null;
  occurredAt: Date;
}): NewNotification => {
  const amount = bolivianosText(input.amountCentavos);
  const evaluation =
    input.period !== null &&
    input.evaluationClientName !== undefined &&
    input.evaluationClientName !== null;
  const title = evaluation
    ? `Te pagamos ${amount} por una evaluación.`
    : input.period === null
      ? `Te pagamos ${amount}.`
      : `Te pagamos ${amount} por ${paidForText(input.period)}.`;
  return {
    accountId: input.accountId,
    category: 'subscription_payment',
    type: 'salary_paid',
    businessEventKey: `salary-paid:${input.salaryPaymentId}`,
    title,
    message: evaluation
      ? `${input.evaluationClientName}, ${civilListDate(input.period!.from)}.`
      : '',
    destination: { type: 'own_pay', id: input.salaryPaymentId },
    occurredAt: input.occurredAt,
  };
};
