import {
  closureMessage,
  closureNutritionistNotice,
  closureTitle,
  closureTrainerNotice,
  type ClosureOfPerson,
} from './closure-notices';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
const nothing: ClosureOfPerson = {
  classes: 0,
  guestClass: false,
  waiting: false,
  days: 0,
  guestDays: false,
};
const blockades = { reason: 'blockades', customReason: null } as const;

describe('what a closure tells', () => {
  it('names the closed days in the title', () => {
    expect(
      closureTitle({ startsOn: day('2026-11-30'), endsOn: day('2026-12-02') }),
    ).toBe('Cerramos del lun 30 nov al mié 2 dic');
    expect(
      closureTitle({ startsOn: day('2027-07-16'), endsOn: day('2027-07-16') }),
    ).toBe('Cerramos el vie 16 jul');
  });

  it.each([
    [{ classes: 2, days: 3 }, 'Tus 2 clases y 3 días volvieron a tu plan.'],
    [{ classes: 1, days: 1 }, 'Tu clase y 1 día volvieron a tu plan.'],
    [{ classes: 2 }, 'Tus 2 clases volvieron a tu plan.'],
    [{ classes: 1 }, 'Tu clase volvió a tu plan.'],
    [{ days: 3 }, 'Tu plan gana 3 días.'],
    [{ waiting: true }, 'Estabas en la lista de espera.'],
    [
      { waiting: true, days: 1 },
      'Estabas en la lista de espera. Tu plan gana 1 día.',
    ],
    [
      { guestClass: true, days: 3, guestDays: true },
      'Tu clase de invitada sigue disponible.',
    ],
    [
      { days: 3, guestDays: true },
      'Tienes 3 días más para usar tu clase de invitada.',
    ],
    [
      { days: 1, guestDays: true },
      'Tienes 1 día más para usar tu clase de invitada.',
    ],
  ])('says what it means to her: %o', (person, text) => {
    expect(closureMessage(blockades, { ...nothing, ...person })).toBe(
      `Por bloqueos. ${text}`,
    );
  });

  it.each([
    [{ reason: 'holiday', customReason: null } as const, 'Por feriado.'],
    [
      { reason: 'repairs', customReason: null } as const,
      'Por arreglos en el estudio.',
    ],
    [
      { reason: 'other', customReason: 'aniversario de La Paz' } as const,
      'Por aniversario de La Paz.',
    ],
    [{ reason: 'other', customReason: 'censo.' } as const, 'Por censo.'],
  ])('says the reason with one full stop: %o', (closure, text) => {
    expect(closureMessage(closure, { ...nothing, classes: 1 })).toBe(
      `${text} Tu clase volvió a tu plan.`,
    );
  });

  it('tells a Trainer how many of her classes it cancels', () => {
    const closure = {
      id: 'closure',
      startsOn: day('2026-11-30'),
      endsOn: day('2026-12-02'),
      ...blockades,
    };
    const textFor = (classes: number) => {
      const { title, message } = closureTrainerNotice(
        closure,
        { accountId: 'a', classes },
        new Date(),
      );
      return `${title}. ${message}`;
    };
    expect(textFor(1)).toBe(
      'Tu clase se canceló. Cerramos del lun 30 nov al mié 2 dic por bloqueos.',
    );
    expect(textFor(3)).toBe(
      'Tus 3 clases se cancelaron. Cerramos del lun 30 nov al mié 2 dic por bloqueos.',
    );
  });

  it('tells a Nutritionist how many of their Evaluations it cancels', () => {
    const noticeFor = (evaluations: number) =>
      closureNutritionistNotice(
        {
          id: 'closure',
          startsOn: day('2026-11-30'),
          endsOn: day('2026-12-02'),
          ...blockades,
        },
        { accountId: 'a', evaluations },
        new Date(),
      );
    expect(noticeFor(1).title).toBe('Tu evaluación se canceló');
    expect(noticeFor(3)).toMatchObject({
      type: 'studio_closed',
      title: 'Tus 3 evaluaciones se cancelaron',
      message: 'Cerramos del lun 30 nov al mié 2 dic por bloqueos.',
      destination: { type: 'nutritionist_agenda', id: null },
    });
  });
});
