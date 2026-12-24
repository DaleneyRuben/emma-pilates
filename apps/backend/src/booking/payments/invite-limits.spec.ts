import { inviteLimitsFrom } from './invite-limits';

const at = (day: string) => new Date(`${day}T15:00:00Z`);
const limits = inviteLimitsFrom([
  { createdAt: at('2026-10-23'), invitesPerHostPerMonth: 1 },
  { createdAt: at('2027-01-10'), invitesPerHostPerMonth: 3 },
  { createdAt: at('2027-01-20'), invitesPerHostPerMonth: 2 },
]);

describe('the friends a host may invite in a month', () => {
  it.each([
    ['2026-10-01', 1, 3],
    ['2027-01-09', 1, 3],
    ['2027-01-10', 3, 3],
    ['2027-01-19', 3, 3],
    ['2027-01-25', 2, 2],
  ])('on %s are %i, and %i at most since', (day, now, most) => {
    expect(limits.at(at(day))).toBe(now);
    expect(limits.highestSince(at(day))).toBe(most);
  });
});
