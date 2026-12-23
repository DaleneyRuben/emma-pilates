import type { NewNotification } from '../../notifications/prisma-notification-store';
import { civilListDate } from '../../time/list-moment';
import type { CivilRange } from './closed-days';
import type { ClosureReason } from './studio-closure.dto';

/** What the closure means to one Client. */
export type ClosureOfPerson = {
  /** Classes that returned to a Plan of hers. */
  classes: number;
  /** Her class came from a Guest Pass, so it returns to no Plan. */
  guestClass: boolean;
  waiting: boolean;
  /** Days her Plan gains. */
  days: number;
  /** Those days are of a Guest Pass. */
  guestDays: boolean;
};

type Closure = CivilRange & {
  id: string;
  reason: ClosureReason;
  customReason: string | null;
};

const reasons: Record<Exclude<ClosureReason, 'other'>, string> = {
  blockades: 'bloqueos',
  holiday: 'feriado',
  repairs: 'arreglos en el estudio',
};

type Reason = Pick<Closure, 'reason' | 'customReason'>;

const reasonOf = ({ reason, customReason }: Reason): string =>
  reason === 'other' ? (customReason ?? '') : reasons[reason];

// What was typed may already end in its own full stop.
const sentence = (text: string): string =>
  /[.!?…]$/u.test(text) ? text : `${text}.`;

/** «Cerramos el vie 16 jul», «Cerramos del lun 30 nov al mié 2 dic». */
export const closureTitle = ({ startsOn, endsOn }: CivilRange): string =>
  startsOn.getTime() === endsOn.getTime()
    ? `Cerramos el ${civilListDate(startsOn)}`
    : `Cerramos del ${civilListDate(startsOn)} al ${civilListDate(endsOn)}`;

const daysText = (days: number): string =>
  days === 1 ? '1 día' : `${days} días`;

const outcomeOf = (person: ClosureOfPerson): string[] => {
  const { classes, days } = person;
  const own = classes === 1 ? 'Tu clase' : `Tus ${classes} clases`;
  if (classes > 0) {
    if (days > 0) return [`${own} y ${daysText(days)} volvieron a tu plan.`];
    return [`${own} ${classes === 1 ? 'volvió' : 'volvieron'} a tu plan.`];
  }
  return [
    ...(person.guestClass ? ['Tu clase de invitada sigue disponible.'] : []),
    ...(person.waiting && !person.guestClass
      ? ['Estabas en la lista de espera.']
      : []),
    ...(days > 0 && person.guestDays && !person.guestClass
      ? [`Tu clase de invitada gana ${daysText(days)}.`]
      : []),
    ...(days > 0 && !person.guestDays
      ? [`Tu plan gana ${daysText(days)}.`]
      : []),
  ];
};

export const closureMessage = (
  closure: Reason,
  person: ClosureOfPerson,
): string =>
  [sentence(`Por ${reasonOf(closure)}`), ...outcomeOf(person)].join(' ');

const notice = (
  closure: Closure,
  accountId: string,
  occurredAt: Date,
): Omit<NewNotification, 'title' | 'message' | 'destination'> => ({
  accountId,
  category: 'booking_schedule',
  type: 'studio_closed',
  businessEventKey: `studio-closed:${closure.id}`,
  occurredAt,
});

export const closureNotice = (
  closure: Closure,
  person: ClosureOfPerson & { accountId: string },
  occurredAt: Date,
): NewNotification => ({
  ...notice(closure, person.accountId, occurredAt),
  title: closureTitle(closure),
  message: closureMessage(closure, person),
  destination: { type: 'subscription', id: null },
});

/**
 * One for each Trainer, however many of her classes it cancels. The Staff
 * app's inbox shows only the message, so the days are there.
 */
export const closureTrainerNotice = (
  closure: Closure,
  trainer: { accountId: string; classes: number },
  occurredAt: Date,
): NewNotification => ({
  ...notice(closure, trainer.accountId, occurredAt),
  title:
    trainer.classes === 1
      ? 'Tu clase se canceló'
      : `Tus ${trainer.classes} clases se cancelaron`,
  message: sentence(`${closureTitle(closure)} por ${reasonOf(closure)}`),
  destination: { type: 'trainer_schedule', id: null },
});
