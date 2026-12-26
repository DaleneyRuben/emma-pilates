import type { ContactAlertReason } from './first-90-days-alerts';
import type { LifecycleMilestone } from './first-90-days-milestones';

// Only day_2 waits for her first class. The others go out by days since the
// plan started: never assume she came.
export const lifecycleCopy: Record<
  LifecycleMilestone,
  { title: string; message: string }
> = {
  day_2: {
    title: '¿Cómo te fue en tu primera clase?',
    message: 'Elige tu próxima clase cuando quieras.',
  },
  week_1: {
    title: 'Tu primera semana',
    // BG-2 (board C19): one short line.
    message: '¿Dudas sobre los ejercicios? Cuéntale a tu instructora.',
  },
  day_30: {
    title: 'Tu primer mes',
    message: '¿Qué te gustaría trabajar ahora? Cuéntalo en tu próxima clase.',
  },
  day_90: {
    title: 'Tres meses con nosotras',
    message: 'Gracias por acompañarnos. ¡Nos alegra tenerte aquí!',
  },
};

// Idea 16 (owner, 2026-12-23): day_30's message once her Branch has a link
// for reviews.
export const googleReviewCopy = 'Si quieres, cuenta en Google cómo te fue.';

export const contactAlertCopy: Record<ContactAlertReason, string> = {
  no_booking_7_days: '7 días sin reservar',
  fewer_than_2_classes_by_day_15: 'Menos de 2 clases a los 15 días',
  fewer_than_4_classes_in_first_30_days: 'Menos de 4 clases en su primer mes',
  plan_ends_within_5_days: 'Su plan vence en 5 días o menos',
  plan_expired_not_renewed: 'Plan vencido sin renovar',
};
