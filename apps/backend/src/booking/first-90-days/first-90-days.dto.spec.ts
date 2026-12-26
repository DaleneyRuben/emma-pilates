import { toContactAlertItemDto } from './first-90-days.dto';

const item = {
  clientId: 'client-1',
  name: 'Ana',
  photo: null,
  phone: null,
  startedOn: new Date('2026-09-01T00:00:00.000Z'),
  isNew: true,
  planEndsOn: new Date('2026-12-12T00:00:00.000Z'),
  classesLeft: 3,
  promotionsRefused: false,
};

// Staff usability 4.1: the plan reasons travel apart, so the 1.5.0 Staff app
// keeps reading `reasons` with the values it knows.
describe('a contact alert on the wire', () => {
  it('keeps the plan reasons out of reasons', () => {
    expect(
      toContactAlertItemDto({
        ...item,
        reasons: ['no_booking_7_days', 'plan_ends_within_5_days'],
      }),
    ).toEqual({
      ...item,
      startedOn: '2026-09-01',
      planEndsOn: '2026-12-12',
      reasons: ['no_booking_7_days'],
      planReasons: ['plan_ends_within_5_days'],
    });
  });

  it('sends no plan end without a plan', () => {
    expect(
      toContactAlertItemDto({
        ...item,
        planEndsOn: null,
        reasons: ['plan_expired_not_renewed'],
      }),
    ).toMatchObject({
      planEndsOn: null,
      classesLeft: 3,
      promotionsRefused: false,
      reasons: [],
      planReasons: ['plan_expired_not_renewed'],
    });
  });
});
