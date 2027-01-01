import {
  evaluationCancelledByStudioNotice,
  evaluationRescheduleRequiredNotice,
  evaluationRescheduledNotice,
} from './evaluation-notifications';

describe('evaluationCancelledByStudioNotice (19)', () => {
  it.each([
    ['2026-11-27T14:00:00.000Z', 'vie 27 nov, 10:00'],
    // 1 October 01:00 UTC is still 30 September in La Paz.
    ['2026-10-01T01:00:00.000Z', 'mié 30 sep, 21:00'],
  ])('names the short day and time of %s', (startsAt, moment) => {
    expect(
      evaluationCancelledByStudioNotice({
        accountId: 'account-1',
        evaluationId: 'evaluation-1',
        startsAt: new Date(startsAt),
        occurredAt: new Date('2026-09-20T15:00:00.000Z'),
      }),
    ).toMatchObject({
      title: 'Evaluación cancelada',
      message: `El estudio canceló la del ${moment}. Ya puedes reservar otra.`,
    });
  });
});

describe('evaluationRescheduledNotice', () => {
  it('says the new time first, then the old one', () => {
    expect(
      evaluationRescheduledNotice({
        accountId: 'account-1',
        evaluationId: 'evaluation-1',
        clientName: 'Valeria Quiroga',
        previousStartsAt: new Date('2026-11-27T14:00:00.000Z'),
        startsAt: new Date('2026-12-01T15:00:00.000Z'),
        occurredAt: new Date('2026-11-25T15:00:00.000Z'),
      }),
    ).toMatchObject({
      title: 'Evaluación cambiada',
      message:
        'Valeria Quiroga: ahora es el mar 1 dic, 11:00. Antes era el vie 27 nov, 10:00.',
    });
  });
});

describe('evaluationRescheduleRequiredNotice (BG-2)', () => {
  it('says the slot was released and asks for another, in one line', () => {
    expect(
      evaluationRescheduleRequiredNotice({
        accountId: 'account-1',
        evaluationId: 'evaluation-1',
        startsAt: new Date('2026-12-14T14:30:00.000Z'),
        occurredAt: new Date('2026-12-10T15:00:00.000Z'),
      }),
    ).toMatchObject({
      title: 'Elige otro horario',
      message:
        'Se liberó tu evaluación del lun 14 dic, 10:30: elige otro horario.',
    });
  });
});
