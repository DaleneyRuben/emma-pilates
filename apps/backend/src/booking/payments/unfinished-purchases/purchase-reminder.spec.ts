import {
  purchaseReminderDueAt,
  purchaseReminderNotice,
} from './purchase-reminder';

// La Paz is UTC−4 all year.
const laPaz = (day: number, clock: string) =>
  new Date(`2026-11-${day}T${clock}:00.000-04:00`);

describe('when the reminder of an unfinished purchase is due', () => {
  it.each([
    ['in the afternoon', laPaz(28, '18:20'), laPaz(28, '14:20')],
    ['at the first minute of the day', laPaz(28, '13:00'), laPaz(28, '09:00')],
    ['before nine', laPaz(28, '12:59'), laPaz(27, '20:00')],
    ['before dawn', laPaz(28, '05:30'), laPaz(27, '20:00')],
    ['late that night', laPaz(28, '01:00'), laPaz(27, '20:00')],
    ['late in the evening', laPaz(28, '00:44'), laPaz(27, '20:44')],
    // The job runs every five minutes: it could miss the last ones.
    ['almost at night', laPaz(28, '00:45'), laPaz(27, '20:00')],
    ['a minute before night', laPaz(28, '00:59'), laPaz(27, '20:00')],
  ])('is four hours before, never at night: %s', (_case, expiresAt, dueAt) => {
    expect(purchaseReminderDueAt(expiresAt)).toEqual(dueAt);
  });
});

describe('what the reminder says', () => {
  const notice = (occurredAt: Date, expiresAt: Date) =>
    purchaseReminderNotice({
      accountId: 'account',
      purchaseIntentId: 'purchase',
      expiresAt,
      occurredAt,
    });

  it('never says that she paid, and gives the hour', () => {
    expect(notice(laPaz(28, '14:20'), laPaz(28, '18:20'))).toEqual({
      accountId: 'account',
      category: 'reminder',
      type: 'purchase_unfinished',
      businessEventKey: 'purchase-unfinished:purchase',
      title: 'Te falta un paso',
      message: 'Si ya pagaste, envía tu comprobante antes de las 18:20.',
      destination: { type: 'plans', id: 'purchase' },
      occurredAt: laPaz(28, '14:20'),
    });
  });

  it('says it is tomorrow the evening before', () => {
    expect(notice(laPaz(27, '20:00'), laPaz(28, '08:05')).message).toBe(
      'Si ya pagaste, envía tu comprobante hasta mañana a las 08:05.',
    );
  });
});
