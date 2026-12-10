import type { NewNotification } from '../../../notifications/prisma-notification-store';
import { civilListDate } from '../../../time/list-moment';

/** «del lun 14 dic al mié 16 dic», or «el lun 14 dic» for one day. */
export const dayOffRange = (startsOn: Date, endsOn: Date): string =>
  startsOn.getTime() === endsOn.getTime()
    ? `el ${civilListDate(startsOn)}`
    : `del ${civilListDate(startsOn)} al ${civilListDate(endsOn)}`;

const evaluationsText = (count: number): string =>
  count === 1 ? '1 evaluación' : `${count} evaluaciones`;

// Staff usability 2.1: the Administrators and Coordinators hear a request
// that needs them; the Nutritionist hears their decision.
export const dayOffRequestedNotice = (facts: {
  accountId: string;
  dayOffId: string;
  nutritionistName: string;
  startsOn: Date;
  endsOn: Date;
  bookedEvaluations: number;
  occurredAt: Date;
}): NewNotification => ({
  accountId: facts.accountId,
  category: 'announcement',
  type: 'day_off_requested',
  businessEventKey: `day-off-requested:${facts.dayOffId}`,
  title: 'Días libres por aprobar',
  message: `${facts.nutritionistName} pidió días libres ${dayOffRange(facts.startsOn, facts.endsOn)}. Tiene ${evaluationsText(facts.bookedEvaluations)} esos días.`,
  destination: { type: 'day_off', id: facts.dayOffId },
  occurredAt: facts.occurredAt,
});

export const dayOffDecidedNotice = (facts: {
  accountId: string;
  dayOffId: string;
  approved: boolean;
  startsOn: Date;
  endsOn: Date;
  rejectionReason: string | null;
  occurredAt: Date;
}): NewNotification => ({
  accountId: facts.accountId,
  category: 'announcement',
  type: facts.approved ? 'day_off_approved' : 'day_off_rejected',
  businessEventKey: `day-off-decided:${facts.dayOffId}`,
  title: facts.approved ? 'Días libres aprobados' : 'Días libres rechazados',
  message: facts.approved
    ? `Tus días libres ${dayOffRange(facts.startsOn, facts.endsOn)} están aprobados. Avisamos a tus clientas.`
    : `No se aprobaron tus días libres ${dayOffRange(facts.startsOn, facts.endsOn)}. Motivo: ${facts.rejectionReason}`,
  destination: { type: 'day_off', id: facts.dayOffId },
  occurredAt: facts.occurredAt,
});
