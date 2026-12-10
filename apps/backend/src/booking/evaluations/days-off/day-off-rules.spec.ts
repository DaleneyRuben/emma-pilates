import { AdministrationError } from '../../administration/administration-errors';
import {
  approvalStep,
  decisionAllowed,
  endAllowed,
  parseDayOffRequest,
  stateOnRequest,
} from './day-off-rules';

const civil = (text: string) => new Date(`${text}T00:00:00.000Z`);
const today = civil('2026-12-10');

const staff = (
  role: 'nutritionist' | 'administrator' | 'coordinator' | 'assistant',
  staffMemberId: string = role,
) => ({
  accountId: `${role}-account`,
  authenticationSessionId: 'session',
  identity: { kind: 'staff' as const, staffMemberId, role, branchIds: [] },
});

const codeOf = (work: () => unknown): string => {
  try {
    work();
    return 'returned';
  } catch (error) {
    return error instanceof AdministrationError ? error.code : String(error);
  }
};

// Staff usability 2.1 (owner, 2026-12-05/09): «Pedir días libres».
describe('nutritionist days off', () => {
  it('takes a range from today on with a reason of 1 to 200 characters', () => {
    expect(
      parseDayOffRequest(
        { startsOn: '2026-12-10', endsOn: '2026-12-12', reason: ' Viaje ' },
        today,
      ),
    ).toEqual({
      startsOn: civil('2026-12-10'),
      endsOn: civil('2026-12-12'),
      reason: 'Viaje',
    });
  });

  it.each([
    [
      'a past day',
      { startsOn: '2026-12-09', endsOn: '2026-12-12', reason: 'x' },
    ],
    [
      'an end before the start',
      { startsOn: '2026-12-12', endsOn: '2026-12-11', reason: 'x' },
    ],
    [
      'no reason',
      { startsOn: '2026-12-12', endsOn: '2026-12-12', reason: '  ' },
    ],
    [
      'more than 92 days',
      { startsOn: '2026-12-12', endsOn: '2027-03-15', reason: 'x' },
    ],
    [
      'a bad date',
      { startsOn: '2026-02-30', endsOn: '2026-03-01', reason: 'x' },
    ],
  ])('refuses %s', (_, input) => {
    expect(codeOf(() => parseDayOffRequest(input, today))).toBe(
      'day_off_invalid',
    );
  });

  it('approves at once without Evaluations, and waits for a decision with them', () => {
    expect(stateOnRequest(0)).toBe('approved');
    expect(stateOnRequest(2)).toBe('pending');
  });

  it('lets the Administrator and the Coordinator decide a pending request once', () => {
    expect(decisionAllowed(staff('administrator'), 'pending')).toBe(true);
    expect(decisionAllowed(staff('coordinator'), 'pending')).toBe(true);
    expect(
      codeOf(() => decisionAllowed(staff('nutritionist'), 'pending')),
    ).toBe('administration_access_denied');
    expect(
      codeOf(() => decisionAllowed(staff('administrator'), 'approved')),
    ).toBe('day_off_decided');
  });

  it('approves a pending request, and resumes an approved one', () => {
    expect(approvalStep(staff('coordinator'), 'pending')).toBe('approve');
    expect(approvalStep(staff('administrator'), 'approved')).toBe('resume');
    expect(codeOf(() => approvalStep(staff('nutritionist'), 'approved'))).toBe(
      'administration_access_denied',
    );
    expect(codeOf(() => approvalStep(staff('administrator'), 'rejected'))).toBe(
      'day_off_decided',
    );
  });

  it('lets the Nutritionist withdraw only her own pending request', () => {
    const own = { nutritionistStaffMemberId: 'nutritionist', endedAt: null };
    expect(
      endAllowed(
        staff('nutritionist'),
        { ...own, state: 'pending', endsOn: civil('2026-12-20') },
        today,
      ),
    ).toBe(true);
    expect(
      codeOf(() =>
        endAllowed(
          staff('nutritionist'),
          { ...own, state: 'approved', endsOn: civil('2026-12-20') },
          today,
        ),
      ),
    ).toBe('day_off_decided');
    expect(
      endAllowed(
        staff('nutritionist'),
        {
          ...own,
          state: 'pending',
          endsOn: civil('2026-12-20'),
          endedAt: today,
        },
        today,
      ),
    ).toBe(false);
    expect(
      codeOf(() =>
        endAllowed(
          staff('nutritionist'),
          { ...own, state: 'rejected', endsOn: civil('2026-12-20') },
          today,
        ),
      ),
    ).toBe('day_off_over');
    expect(
      codeOf(() =>
        endAllowed(
          staff('nutritionist'),
          { ...own, state: 'pending', endsOn: civil('2026-12-09') },
          today,
        ),
      ),
    ).toBe('day_off_over');
    expect(
      codeOf(() =>
        endAllowed(
          staff('nutritionist', 'other'),
          { ...own, state: 'pending', endsOn: civil('2026-12-20') },
          today,
        ),
      ),
    ).toBe('day_off_not_found');
  });
});
