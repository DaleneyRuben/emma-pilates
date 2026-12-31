import type { NewNotification } from '../../notifications/prisma-notification-store';
import { listMoment } from '../../time/list-moment';

// ADR-0070 sound flags and ADR-0025 lock-screen text for the Evaluation types.
// The inbox copy may name the day and time; push text never carries
// Evaluation details. Push delivery (NOT-002) reads these definitions.
export type EvaluationNotificationType =
  | 'evaluation_booked'
  | 'evaluation_cancelled'
  | 'evaluation_cancelled_by_studio'
  | 'evaluation_rescheduled'
  | 'evaluation_reschedule_required'
  | 'evaluation_reminder_day'
  | 'evaluation_reminder_hour';

export const evaluationPushCatalog: Record<
  EvaluationNotificationType,
  { sound: 'silent' | 'audible'; pushTitle: string; pushBody: string }
> = {
  evaluation_booked: {
    sound: 'silent',
    pushTitle: 'Tu agenda cambió',
    pushBody: 'Tienes una novedad en tu agenda.',
  },
  evaluation_cancelled: {
    sound: 'silent',
    pushTitle: 'Tu agenda cambió',
    pushBody: 'Tienes una novedad en tu agenda.',
  },
  evaluation_cancelled_by_studio: {
    sound: 'audible',
    pushTitle: 'Tienes un aviso',
    pushBody: 'Hay un cambio en una de tus citas.',
  },
  evaluation_rescheduled: {
    sound: 'silent',
    pushTitle: 'Tu agenda cambió',
    pushBody: 'Tienes una novedad en tu agenda.',
  },
  evaluation_reschedule_required: {
    sound: 'audible',
    pushTitle: 'Tienes un aviso',
    pushBody: 'Hay un cambio en una de tus citas.',
  },
  evaluation_reminder_day: {
    sound: 'audible',
    pushTitle: 'Recordatorio',
    pushBody: 'Tienes un recordatorio de tu cita.',
  },
  evaluation_reminder_hour: {
    sound: 'audible',
    pushTitle: 'Recordatorio',
    pushBody: 'Tienes un recordatorio de tu cita.',
  },
};

const momentParts = (instant: Date): Record<string, string> =>
  new Intl.DateTimeFormat('es-BO', {
    timeZone: 'America/La_Paz',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .formatToParts(instant)
    .reduce<Record<string, string>>((result, part) => {
      result[part.type] = part.value;
      return result;
    }, {});

const clockTime = (instant: Date): string => {
  const parts = momentParts(instant);
  return `${parts.hour}:${parts.minute}`;
};

// "lunes 28 de septiembre, 09:45" in Bolivia time.
export const formatEvaluationMoment = (instant: Date): string => {
  const parts = momentParts(instant);
  return `${parts.weekday} ${parts.day} de ${parts.month}, ${parts.hour}:${parts.minute}`;
};

type EvaluationFacts = {
  evaluationId: string;
  startsAt: Date;
  occurredAt: Date;
};

export const evaluationBookedNotice = (
  facts: EvaluationFacts & { accountId: string; clientName: string },
): NewNotification => ({
  accountId: facts.accountId,
  category: 'booking_schedule',
  type: 'evaluation_booked',
  businessEventKey: `evaluation-booked:${facts.evaluationId}`,
  title: 'Nueva evaluación',
  message: `Nueva evaluación agendada: ${formatEvaluationMoment(facts.startsAt)}, con ${facts.clientName}.`,
  destination: { type: 'nutritionist_agenda', id: null },
  occurredAt: facts.occurredAt,
});

export const evaluationCancelledNotice = (
  facts: EvaluationFacts & { accountId: string; clientName: string },
): NewNotification => ({
  accountId: facts.accountId,
  category: 'booking_schedule',
  type: 'evaluation_cancelled',
  businessEventKey: `evaluation-cancelled:${facts.evaluationId}`,
  title: 'Evaluación cancelada',
  message: `${facts.clientName} canceló su evaluación del ${formatEvaluationMoment(facts.startsAt)}.`,
  destination: { type: 'nutritionist_agenda', id: null },
  occurredAt: facts.occurredAt,
});

export const evaluationCancelledByStudioNotice = (
  facts: EvaluationFacts & { accountId: string },
): NewNotification => ({
  accountId: facts.accountId,
  category: 'booking_schedule',
  type: 'evaluation_cancelled_by_studio',
  businessEventKey: `evaluation-cancelled:${facts.evaluationId}`,
  title: 'Evaluación cancelada',
  message: `El estudio canceló la del ${listMoment(facts.startsAt)}. Ya puedes reservar otra.`,
  destination: { type: 'evaluation', id: facts.evaluationId },
  occurredAt: facts.occurredAt,
});

// V07-04 (owner, 2026-12-31): why her transfer lapsed. «No revisamos» is only
// true of a receipt that waited for the studio.
const lapseWords = {
  not_reviewed: 'No revisamos tu pago a tiempo.',
  receipt_missing: 'No recibimos tu comprobante a tiempo.',
  receipt_rejected: 'No recibimos otro comprobante a tiempo.',
} as const;

export type EvaluationPaymentLapse = keyof typeof lapseWords;

export const evaluationPaymentExpiredNotice = (facts: {
  accountId: string;
  evaluationId: string;
  why: EvaluationPaymentLapse;
  occurredAt: Date;
}): NewNotification => ({
  accountId: facts.accountId,
  category: 'booking_schedule',
  type: 'evaluation_payment_expired',
  businessEventKey: `evaluation-payment-expired:${facts.evaluationId}`,
  title: 'Evaluación cancelada',
  message: `${lapseWords[facts.why]} Si ya pagaste, escríbenos.`,
  destination: { type: 'evaluation', id: facts.evaluationId },
  occurredAt: facts.occurredAt,
});

export const evaluationRescheduledNotice = (
  facts: EvaluationFacts & {
    accountId: string;
    clientName: string;
    previousStartsAt: Date;
  },
): NewNotification => ({
  accountId: facts.accountId,
  category: 'booking_schedule',
  type: 'evaluation_rescheduled',
  businessEventKey: `evaluation-rescheduled:${facts.evaluationId}:${facts.startsAt.toISOString()}`,
  title: 'Evaluación reprogramada',
  message: `${facts.clientName}: ahora es el ${listMoment(facts.startsAt)}. Antes era el ${listMoment(facts.previousStartsAt)}.`,
  destination: { type: 'nutritionist_agenda', id: null },
  occurredAt: facts.occurredAt,
});

export const evaluationRescheduleRequiredNotice = (
  facts: EvaluationFacts & { accountId: string },
): NewNotification => ({
  accountId: facts.accountId,
  category: 'booking_schedule',
  type: 'evaluation_reschedule_required',
  businessEventKey: `evaluation-reschedule-required:${facts.evaluationId}:${facts.startsAt.toISOString()}`,
  title: 'Elige otro turno',
  // BG-2/BG-16: one short line; a released paid Evaluation is never «cancelada».
  message: `Se liberó tu evaluación del ${listMoment(facts.startsAt)}: elige otro horario.`,
  destination: { type: 'evaluation', id: facts.evaluationId },
  occurredAt: facts.occurredAt,
});

export const evaluationReminderNotice = (
  facts: EvaluationFacts & {
    accountId: string;
    kind: 'day' | 'hour';
    /** The first date was told already: this one is another event. */
    moved: boolean;
  },
): NewNotification => ({
  accountId: facts.accountId,
  category: 'reminder',
  type:
    facts.kind === 'day'
      ? 'evaluation_reminder_day'
      : 'evaluation_reminder_hour',
  businessEventKey: `evaluation-reminder-${facts.kind}:${facts.evaluationId}${facts.moved ? `:${facts.startsAt.toISOString()}` : ''}`,
  title: 'Recordatorio',
  message:
    facts.kind === 'day'
      ? `Tu evaluación nutricional es mañana a las ${clockTime(facts.startsAt)}.`
      : `Tu evaluación nutricional es en una hora, a las ${clockTime(facts.startsAt)}.`,
  destination: { type: 'evaluation', id: facts.evaluationId },
  occurredAt: facts.occurredAt,
});
