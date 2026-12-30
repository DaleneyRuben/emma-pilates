import { toOwnView, toView, type StatementRow } from './pay-statement-rows';

const today = new Date('2026-12-02T00:00:00.000Z');

const row = (
  role: 'TRAINER' | 'COORDINATOR' | 'NUTRITIONIST',
  lines: StatementRow['lines'] = [],
): StatementRow => ({
  id: '11111111-1111-4111-8111-111111111111',
  staffMemberId: '22222222-2222-4222-8222-222222222222',
  month: new Date('2026-11-01T00:00:00.000Z'),
  periodStart: new Date('2026-11-01T00:00:00.000Z'),
  periodEnd: new Date('2026-12-01T00:00:00.000Z'),
  evaluationId: null,
  state: 'DRAFT',
  totalCentavos: 350_000,
  salaryPaymentId: null,
  salaryPayment: null,
  staffMember: { name: 'Paula Vargas', role },
  lines,
});

// Finding 105: the admin web must know when a statement can be approved
// instead of offering «Aprobar» and failing with pay_statement_month_open.
describe('pay statement view', () => {
  it('says a Trainer can be approved on the day after the period', () => {
    expect(toView(row('TRAINER')).approvableOn).toEqual(
      new Date('2026-12-01T00:00:00.000Z'),
    );
  });

  it('says the Coordinator waits seven more days for the renewals', () => {
    expect(toView(row('COORDINATOR')).approvableOn).toEqual(
      new Date('2026-12-08T00:00:00.000Z'),
    );
  });

  // Owner, 2026-12-10 («(b) Como la instructora»): her unmarked Evaluations
  // stay out of «Mis pagos»; the admin web sees them and the app gets a count.
  describe('a Nutritionist with unmarked Evaluations', () => {
    const lines: StatementRow['lines'] = [
      { kind: 'EVALUATION', detail: 'mar 3 nov · Ana', amountCentavos: 5_000 },
      {
        kind: 'ATTENDANCE_PENDING',
        detail: 'vie 6 nov · Rosa · Sin marcar',
        amountCentavos: 0,
      },
      {
        kind: 'ATTENDANCE_PENDING',
        detail: 'sáb 7 nov · Eva · Sin marcar',
        amountCentavos: 0,
      },
    ];

    it('counts them for the admin web and keeps the lines', () => {
      const view = toView(row('NUTRITIONIST', lines));
      expect(view.unmarkedEvaluations).toBe(2);
      expect(view.lines).toHaveLength(3);
    });

    it('leaves them out of her own statement, with the count', () => {
      const view = toOwnView(row('NUTRITIONIST', lines), today);
      expect(view.unmarkedEvaluations).toBe(2);
      expect(view.lines).toEqual([
        {
          kind: 'evaluation',
          detail: 'mar 3 nov · Ana',
          amountCentavos: 5_000,
        },
      ]);
    });

    it('never gives a Trainer the Evaluation count', () => {
      expect(toView(row('TRAINER', lines))).not.toHaveProperty(
        'unmarkedEvaluations',
      );
    });
  });

  // Owner, round 4 (2026-12-10): «Mis pagos» shows only what is paid. A
  // Trainer's classes without Attendance (waiting, or in review) stay out of
  // her own statement; the admin web keeps every line. Only the waiting ones
  // count: a class in review had its Attendance taken (tester, round 4). The
  // ones in review have a count of their own (retest OBS22).
  describe('a Trainer with classes without Attendance', () => {
    const lines: StatementRow['lines'] = [
      { kind: 'CLASS', detail: 'Clases dictadas', amountCentavos: 6_500 },
      {
        kind: 'ATTENDANCE_PENDING',
        detail: 'lun 23 nov, 08:00 · Mat Pilates · Achumani',
        amountCentavos: 0,
      },
      {
        kind: 'ATTENDANCE_PENDING',
        detail: 'mar 24 nov, 08:00 · Mat Pilates · Achumani',
        amountCentavos: 0,
      },
      {
        kind: 'ATTENDANCE_IN_REVIEW',
        detail: 'mar 24 nov, 09:00 · Reformer Pilates · Achumani · En revisión',
        amountCentavos: 0,
      },
    ];

    it('counts the waiting ones for the admin web and keeps the lines', () => {
      const view = toView(row('TRAINER', lines));
      expect(view.classesWithoutAttendance).toBe(2);
      expect(view.classesInReview).toBe(1);
      expect(view.lines).toHaveLength(4);
    });

    it('leaves them out of her own statement, counting only the waiting ones', () => {
      const view = toOwnView(row('TRAINER', lines), today);
      expect(view.classesWithoutAttendance).toBe(2);
      expect(view.classesInReview).toBe(1);
      expect(view.lines.map((line) => line.kind)).toEqual(['class']);
    });

    // AFT-027 (E-M01q): her closed period names the class to save.
    it('names her classes still without Attendance', () => {
      const view = toOwnView(
        row('TRAINER', [
          {
            kind: 'ATTENDANCE_PENDING',
            detail:
              'mar 15 dic · 19:00 · Centro · Reformer · Falta tomar asistencia',
            amountCentavos: 0,
          },
        ]),
        today,
      );
      expect(view).toHaveProperty('missingAttendance', [
        { day: 'mar 15 dic', time: '19:00', classType: 'Reformer' },
      ]);
      expect(toView(row('TRAINER', lines))).not.toHaveProperty(
        'missingAttendance',
      );
    });

    it('never gives a Nutritionist or a Coordinator the class counts', () => {
      const own: Record<'NUTRITIONIST' | 'COORDINATOR', StatementRow['lines']> =
        {
          NUTRITIONIST: lines.filter(
            ({ kind }) => kind === 'ATTENDANCE_PENDING',
          ),
          COORDINATOR: [
            { kind: 'NEW_CLIENT', detail: 'Mariana', amountCentavos: 5_000 },
          ],
        };
      for (const role of ['NUTRITIONIST', 'COORDINATOR'] as const) {
        const view = toView(row(role, own[role]));
        expect(view).not.toHaveProperty('classesWithoutAttendance');
        expect(view).not.toHaveProperty('classesInReview');
      }
    });

    // Audit V03-02: the classes she gave as a Trainer keep their counts.
    it('still counts them for who changed Role after giving them', () => {
      for (const role of ['NUTRITIONIST', 'COORDINATOR', 'ASSISTANT']) {
        expect(toView(row(role as 'COORDINATOR', lines))).toMatchObject({
          classesWithoutAttendance: 2,
          classesInReview: 1,
        });
      }
    });
  });

  // AFT-027: one label for each statement on every surface.
  describe('period label', () => {
    it('names the period, or the Evaluation by its Client', () => {
      expect(toView(row('COORDINATOR')).periodLabel).toBe('Noviembre');
      expect(
        toView({
          ...row('NUTRITIONIST', [
            {
              kind: 'EVALUATION',
              detail: 'mié 16 dic · Mariana Peña · sin marcar',
              amountCentavos: 5_000,
            },
          ]),
          evaluationId: '33333333-3333-4333-8333-333333333333',
          periodStart: new Date('2026-12-16T00:00:00.000Z'),
          periodEnd: new Date('2026-12-17T00:00:00.000Z'),
        }),
      ).toMatchObject({
        periodLabel: 'Evaluación · Mariana Peña',
        evaluationId: '33333333-3333-4333-8333-333333333333',
      });
    });
  });
});
