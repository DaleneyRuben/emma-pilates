import { civilListDate } from '../../time/list-moment';
import type { FounderRules } from './founder-membership';

// Owner, 2026-12-23 (idea 9): a Client reads about her discount, never about
// a «Membresía fundadora».
export const discountEndingNotice = (rules: FounderRules, deadline: Date) => ({
  title: `Guarda tu ${rules.founderDiscountPercent} % de descuento`,
  message: `Tu próximo plan debe empezar el ${civilListDate(deadline)} o antes.`,
});

export const discountLostNotice = (rules: FounderRules) => ({
  title: `Tu ${rules.founderDiscountPercent} % de descuento terminó`,
  message: `Pasaron más de ${rules.founderGapDays} días sin un plan.`,
});

export const discountRecoveredNotice = (
  rules: Pick<FounderRules, 'founderDiscountPercent'>,
) => ({
  title: `Recuperaste tu ${rules.founderDiscountPercent} % de descuento`,
  message: 'Vale desde tu próxima compra.',
});

/** A place given back can be lost again: each loss is told once. */
export const discountLostKey = (membershipId: string, lostAt: Date): string =>
  `founder-membership-lost:${membershipId}:${lostAt.toISOString()}`;
