import { toOwnView, toView, type StatementRow } from './pay-statement-rows';

const row = (
  role: 'TRAINER' | 'COORDINATOR' | 'NUTRITIONIST',
  lines: StatementRow['lines'] = [],
): StatementRow => ({
  id: '11111111-1111-4111-8111-111111111111',
  staffMemberId: '22222222-2222-4222-8222-222222222222',
  month: new Date('2026-11-01T00:00:00.000Z'),
  periodStart: new Date('2026-11-01T00:00:00.000Z'),
  periodEnd: new Date('2026-12-01T00:00:00.000Z'),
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
      const view = toOwnView(row('NUTRITIONIST', lines));
      expect(view.unmarkedEvaluations).toBe(2);
      expect(view.lines).toEqual([
        {
          kind: 'evaluation',
          detail: 'mar 3 nov · Ana',
          amountCentavos: 5_000,
        },
      ]);
    });

    it('changes nothing for a Trainer', () => {
      const trainer = row('TRAINER', lines);
      expect(toOwnView(trainer)).toEqual(toView(trainer));
      expect(toView(trainer)).not.toHaveProperty('unmarkedEvaluations');
    });
  });
});
