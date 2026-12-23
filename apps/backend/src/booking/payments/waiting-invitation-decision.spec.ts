import { decideWaitingInvitations } from './waiting-invitation-decision';

const at = (iso: string) => new Date(iso);
const friend = (friendClientId: string, registeredAt: string) => ({
  friendClientId,
  registeredAt: at(registeredAt),
  accountId: `account-${friendClientId}`,
});
const plan = {
  activatedAt: at('2026-12-20T15:00:00Z'),
  startsOn: at('2027-02-01'),
  endsOn: at('2027-03-02'),
};
const waiting = (
  input: Partial<Parameters<typeof decideWaitingInvitations>[0]>,
) =>
  decideWaitingInvitations({
    plans: [plan],
    passes: [],
    friends: [],
    invitesPerMonth: 1,
    ...input,
  }).map(({ friendClientId }) => friendClientId);

describe('the invitations that wait for the host’s Plan', () => {
  it('keeps the first friend of each month, whatever their order', () => {
    expect(
      waiting({
        friends: [
          friend('sofia', '2027-01-20T15:00:00Z'),
          friend('ana', '2027-01-10T15:00:00Z'),
          friend('elena', '2026-12-28T15:00:00Z'),
        ],
      }),
    ).toEqual(['elena', 'ana']);
  });

  it('reads the month in Bolivia and leaves the one a pass holds', () => {
    // 02:00 UTC on 1 January is still 31 December in La Paz.
    expect(
      waiting({
        passes: [at('2026-12-21T15:00:00Z')],
        friends: [friend('ana', '2027-01-01T02:00:00Z')],
      }),
    ).toEqual([]);
  });

  it('follows the studio’s limit', () => {
    const friends = [
      friend('ana', '2027-01-10T15:00:00Z'),
      friend('sofia', '2027-01-20T15:00:00Z'),
    ];
    expect(waiting({ friends, invitesPerMonth: 2 })).toHaveLength(2);
    expect(waiting({ friends, invitesPerMonth: 0 })).toEqual([]);
  });

  it('leaves out who registered before the Plan was paid or once it started', () => {
    expect(
      waiting({
        friends: [
          friend('early', '2026-12-19T15:00:00Z'),
          friend('late', '2027-02-01T15:00:00Z'),
        ],
      }),
    ).toEqual([]);
  });
});
