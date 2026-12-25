import {
  earlierMonths,
  monthEarnings,
  type EarningStatement,
} from './own-earnings';

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
// Thursday 17 December 2026.
const today = day('2026-12-17');

const statement = (
  input: Partial<EarningStatement> & {
    from: string;
    until: string;
    lines: EarningStatement['lines'];
  },
): EarningStatement => ({
  id: `${input.from}..${input.until}`,
  periodStart: day(input.from),
  periodEnd: day(input.until),
  state: 'DRAFT',
  approvableOn: day(input.until),
  evaluationId: null,
  paidOn: null,
  ...input,
  totalCentavos:
    input.totalCentavos ??
    input.lines.reduce((sum, line) => sum + line.amountCentavos, 0),
});

const classOn = (text: string, amountCentavos = 6_500) => ({
  kind: 'CLASS',
  detail: `${text} · 10:00 · Centro · Reformer · 3 alumnas`,
  amountCentavos,
});

// Follow-up 339a, «Lo que ganaste por mes» (owner, 2026-12-17): a month
// counts the work done on its dates, «pagado» what of it is paid.
describe('own earnings by month', () => {
  // Daniela: monthly until 6 December, weekly since.
  const daniela = [
    statement({
      from: '2026-11-01',
      until: '2026-12-01',
      state: 'APPROVED',
      paidOn: day('2026-12-01'),
      lines: [classOn('lun 2 nov', 195_000)],
    }),
    statement({
      from: '2026-12-01',
      until: '2026-12-07',
      state: 'APPROVED',
      paidOn: day('2026-12-07'),
      lines: [classOn('mié 2 dic', 39_000)],
    }),
    statement({
      from: '2026-12-07',
      until: '2026-12-14',
      lines: [classOn('mar 8 dic', 65_000)],
    }),
    statement({
      from: '2026-12-14',
      until: '2026-12-21',
      lines: [classOn('lun 14 dic', 39_000)],
    }),
    // A week across two months is split by class date.
    statement({
      from: '2026-11-30',
      until: '2026-12-07',
      state: 'APPROVED',
      paidOn: day('2026-12-07'),
      lines: [classOn('lun 30 nov'), classOn('mar 1 dic')],
    }),
  ];

  it('adds up the month, paid and to collect, with its periods', () => {
    const december = monthEarnings(daniela, day('2026-12-01'), today);
    expect(december).toMatchObject({
      month: day('2026-12-01'),
      totalCentavos: 39_000 + 65_000 + 39_000 + 6_500,
      paidCentavos: 39_000 + 6_500,
      pendingCentavos: 65_000 + 39_000,
      untilToday: false,
    });
    expect(
      december.periods.map((row) => [
        row.label,
        row.amountCentavos,
        row.standing,
      ]),
    ).toEqual([
      ['Semana 30 nov – 6 dic', 6_500, 'paid'],
      ['1–6 dic', 39_000, 'paid'],
      ['Semana 7–13 dic', 65_000, 'in_review'],
      ['Semana 14–20 dic', 39_000, 'running'],
    ]);
  });

  // E-M10p, E-M10q: «Semana 7–13 dic · 10 clases», «Noviembre, por mes».
  it('says what kind each period is and how many classes it holds in the month', () => {
    const december = monthEarnings(daniela, day('2026-12-01'), today);
    expect(december.periods.map((row) => [row.kind, row.classCount])).toEqual([
      ['week', 1],
      ['short', 1],
      ['week', 1],
      ['week', 1],
    ]);
    expect(
      monthEarnings(daniela, day('2026-11-01'), today).periods.map(
        (row) => row.kind,
      ),
    ).toEqual(['month', 'week']);
  });

  it('lists the earlier months with their totals, newest first', () => {
    expect(earlierMonths(daniela, day('2026-12-01'), today)).toEqual([
      {
        month: day('2026-11-01'),
        totalCentavos: 195_000 + 6_500,
        paidCentavos: 195_000 + 6_500,
        lastPaidOn: day('2026-12-07'),
        baseCentavos: null,
        bonusesCentavos: null,
        bonusDecidedOn: null,
        statementId: null,
        paidByMonth: false,
      },
    ]);
  });

  it('shows the Coordinator’s concepts, the bonus to be decided while her month waits', () => {
    const paula = [
      statement({
        from: '2026-12-01',
        until: '2027-01-01',
        approvableOn: day('2027-01-08'),
        lines: [
          { kind: 'BASE', detail: 'Base', amountCentavos: 350_000 },
          {
            kind: 'NEW_CLIENT',
            detail: 'Ana · Plan 8 · 30 días',
            amountCentavos: 5_000,
          },
          {
            kind: 'NEW_CLIENT',
            detail: 'Bea · Plan 8 · 30 días',
            amountCentavos: 5_000,
          },
          {
            kind: 'NEW_CLIENT',
            detail: 'Cata · Plan 12 · 60 días',
            amountCentavos: 8_000,
          },
        ],
      }),
    ];
    expect(monthEarnings(paula, day('2026-12-01'), today)).toMatchObject({
      totalCentavos: 368_000,
      paidCentavos: 0,
      untilToday: true,
      concepts: [
        {
          kind: 'base',
          amountCentavos: 350_000,
          detail: null,
          decidedOn: null,
        },
        {
          kind: 'new_clients',
          amountCentavos: 18_000,
          detail: '2 × Bs 50 · 1 × Bs 80',
          decidedOn: null,
        },
        {
          kind: 'renewal_bonus',
          amountCentavos: null,
          detail: null,
          decidedOn: day('2027-01-08'),
        },
      ],
    });
  });

  // E-M10c: her earlier month opens her statement (E-M06e).
  it('names the Coordinator’s statement of an earlier month', () => {
    const paula = [
      statement({
        from: '2026-11-01',
        until: '2026-12-01',
        state: 'APPROVED',
        paidOn: day('2026-12-08'),
        lines: [{ kind: 'BASE', detail: 'Base', amountCentavos: 350_000 }],
      }),
    ];
    expect(earlierMonths(paula, day('2026-12-01'), today)).toMatchObject([
      { statementId: '2026-11-01..2026-12-01', baseCentavos: 350_000 },
    ]);
  });

  // E-M10n: her month from before AFT-027 says it was paid by month.
  it('says a Nutritionist’s earlier month was paid by month', () => {
    const gabriela = [
      statement({
        from: '2026-11-01',
        until: '2026-12-01',
        state: 'APPROVED',
        paidOn: day('2026-12-03'),
        lines: [
          {
            kind: 'EVALUATION',
            detail: 'mar 10 nov · Ana',
            amountCentavos: 5_000,
          },
        ],
      }),
    ];
    expect(earlierMonths(gabriela, day('2026-12-01'), today)).toMatchObject([
      { paidByMonth: true },
    ]);
    expect(earlierMonths(daniela, day('2026-12-01'), today)).toMatchObject([
      { paidByMonth: false },
    ]);
  });

  it('counts the Nutritionist’s Evaluations paid and to collect', () => {
    const gabriela = [
      statement({
        from: '2026-12-15',
        until: '2026-12-16',
        evaluationId: 'a',
        state: 'APPROVED',
        paidOn: day('2026-12-15'),
        lines: [
          {
            kind: 'EVALUATION',
            detail: 'mar 15 dic · Lucía',
            amountCentavos: 5_000,
          },
        ],
      }),
      statement({
        from: '2026-12-16',
        until: '2026-12-17',
        evaluationId: 'b',
        approvableOn: day('2026-12-16'),
        lines: [
          {
            kind: 'EVALUATION',
            detail: 'mié 16 dic · Mariana',
            amountCentavos: 5_000,
          },
        ],
      }),
    ];
    expect(monthEarnings(gabriela, day('2026-12-01'), today)).toMatchObject({
      totalCentavos: 10_000,
      paidCentavos: 5_000,
      evaluations: {
        paidCount: 1,
        paidCentavos: 5_000,
        pendingCount: 1,
        pendingCentavos: 5_000,
      },
    });
  });

  // Audit finding 2-200: «Falta 1 asistencia», as Mis pagos says.
  it('counts the classes whose Attendance holds a period', () => {
    const held = statement({
      from: '2026-12-07',
      until: '2026-12-14',
      lines: [
        {
          kind: 'ATTENDANCE_PENDING',
          detail: 'mar 8 dic · 10:00 · Centro · Reformer',
          amountCentavos: 0,
        },
      ],
    });
    expect(monthEarnings([held], day('2026-12-01'), today).periods).toEqual([
      expect.objectContaining({
        standing: 'in_review',
        classesWithoutAttendance: 1,
      }),
    ]);
  });
});
