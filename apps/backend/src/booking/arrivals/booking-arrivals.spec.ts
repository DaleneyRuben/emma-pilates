import { AdministrationError } from '../administration/administration-errors';
import { arrivalChange, type ArrivalTarget } from './booking-arrivals';

const staff = (role: string, branchIds = ['branch-id']) => ({
  accountId: `${role}-account`,
  authenticationSessionId: 'authentication-session',
  identity: {
    kind: 'staff' as const,
    staffMemberId: role,
    role: role as 'assistant',
    branchIds,
  },
});

// 18:00 to 18:50 in La Paz on Thursday 26 November.
const target: ArrivalTarget = {
  bookingState: 'booked',
  sessionState: 'scheduled',
  branchId: 'branch-id',
  startsAt: new Date('2026-11-26T22:00:00.000Z'),
  liveArrival: false,
};
const sameDay = new Date('2026-11-26T21:40:00.000Z');

const codeOf = (work: () => unknown): string => {
  try {
    work();
    return 'resolved';
  } catch (error) {
    return error instanceof AdministrationError ? error.code : String(error);
  }
};

// Staff usability 3.1 (owner, 2026-12-05): only the Assistant marks «Llegó»,
// at the front desk of her Branch, on the class's day.
describe('arrivalChange', () => {
  it('records an arrival the Assistant marks on the day of the class', () => {
    expect(arrivalChange(staff('assistant'), target, sameDay, 'record')).toBe(
      'record',
    );
  });

  it('changes nothing when she marks it twice or undoes one never marked', () => {
    expect(
      arrivalChange(
        staff('assistant'),
        { ...target, liveArrival: true },
        sameDay,
        'record',
      ),
    ).toBe('nothing');
    expect(arrivalChange(staff('assistant'), target, sameDay, 'undo')).toBe(
      'nothing',
    );
    expect(
      arrivalChange(
        staff('assistant'),
        { ...target, liveArrival: true },
        sameDay,
        'undo',
      ),
    ).toBe('undo');
  });

  it.each(['administrator', 'coordinator', 'trainer'])(
    'leaves «Llegó» to the Assistant, not the %s',
    (role) => {
      expect(
        codeOf(() => arrivalChange(staff(role), target, sameDay, 'record')),
      ).toBe('administration_access_denied');
    },
  );

  it('denies a class at a Branch she is not assigned to', () => {
    expect(
      codeOf(() =>
        arrivalChange(staff('assistant', ['other']), target, sameDay, 'record'),
      ),
    ).toBe('administration_access_denied');
  });

  it('refuses a cancelled Booking, a cancelled class, or another day', () => {
    const refused = (changed: Partial<ArrivalTarget>, at = sameDay) =>
      codeOf(() =>
        arrivalChange(
          staff('assistant'),
          { ...target, ...changed },
          at,
          'record',
        ),
      );
    expect(refused({ bookingState: 'cancelled' })).toBe('arrival_not_open');
    expect(refused({ sessionState: 'cancelled' })).toBe('arrival_not_open');
    expect(refused({}, new Date('2026-11-27T12:00:00.000Z'))).toBe(
      'arrival_not_open',
    );
    // 23:30 in La Paz is still Thursday.
    expect(refused({}, new Date('2026-11-27T03:30:00.000Z'))).toBe('resolved');
  });
});
