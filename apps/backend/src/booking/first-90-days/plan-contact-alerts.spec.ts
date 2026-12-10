import { planAlertChanges } from './plan-contact-alerts';

const civil = (text: string) => new Date(`${text}T00:00:00.000Z`);
const today = civil('2026-12-10');

const state = (
  latestEndsOn: string,
  opened: Partial<
    Record<'plan_ends_within_5_days' | 'plan_expired_not_renewed', string>
  > = {},
  open: ('plan_ends_within_5_days' | 'plan_expired_not_renewed')[] = [],
) => ({
  latestEndsOn: civil(latestEndsOn),
  lastOpenedOn: {
    plan_ends_within_5_days:
      opened.plan_ends_within_5_days === undefined
        ? null
        : civil(opened.plan_ends_within_5_days),
    plan_expired_not_renewed:
      opened.plan_expired_not_renewed === undefined
        ? null
        : civil(opened.plan_expired_not_renewed),
  },
  open,
});

// Staff usability 4.1 (owner, 2026-12-05): «Para contactar» also lists a
// Client whose Plan ends within 5 days, and one whose Plan ended unrenewed.
describe('plan contact alerts', () => {
  it('opens «vence pronto» once per Plan, 5 days ahead', () => {
    expect(planAlertChanges(state('2026-12-15'), today).open).toEqual([
      'plan_ends_within_5_days',
    ]);
    expect(planAlertChanges(state('2026-12-16'), today).open).toEqual([]);
    expect(
      planAlertChanges(
        state('2026-12-15', { plan_ends_within_5_days: '2026-12-10' }),
        today,
      ).open,
    ).toEqual([]);
  });

  it('opens «vencido sin renovar» after the end, for 30 days', () => {
    expect(planAlertChanges(state('2026-12-09'), today).open).toEqual([
      'plan_expired_not_renewed',
    ]);
    expect(planAlertChanges(state('2026-11-09'), today).open).toEqual([]);
    expect(
      planAlertChanges(
        state('2026-12-01', { plan_expired_not_renewed: '2026-12-02' }),
        today,
      ).open,
    ).toEqual([]);
  });

  it('withdraws the open plan alerts once she renews', () => {
    expect(
      planAlertChanges(
        state('2027-01-20', {}, ['plan_ends_within_5_days']),
        today,
      ),
    ).toEqual({ open: [], withdraw: ['plan_ends_within_5_days'] });
    expect(
      planAlertChanges(
        state('2026-12-09', {}, ['plan_ends_within_5_days']),
        today,
      ),
    ).toEqual({
      open: ['plan_expired_not_renewed'],
      withdraw: ['plan_ends_within_5_days'],
    });
  });
});
