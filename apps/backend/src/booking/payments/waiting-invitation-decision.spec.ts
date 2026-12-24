import { inviteLimitsFrom } from './invite-limits';
import { decideWaitingInvitations } from './waiting-invitation-decision';

const at = (iso: string) => new Date(iso);
const friend = (friendClientId: string, registeredAt: string) => ({
  friendClientId,
  registeredAt: at(registeredAt),
  accountId: `account-${friendClientId}`,
});
const always = (invitesPerHostPerMonth: number) =>
  inviteLimitsFrom([{ createdAt: at('2026-10-23'), invitesPerHostPerMonth }]);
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
    limits: always(1),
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
    expect(waiting({ friends, limits: always(2) })).toHaveLength(2);
    expect(waiting({ friends, limits: always(0) })).toEqual([]);
  });

  describe('when the limit changes in the middle of the month', () => {
    const changed = (from: number, to: number) =>
      inviteLimitsFrom([
        { createdAt: at('2026-10-23'), invitesPerHostPerMonth: from },
        { createdAt: at('2027-01-15'), invitesPerHostPerMonth: to },
      ]);
    const ana = friend('ana', '2027-01-10T15:00:00Z');
    const sofia = friend('sofia', '2027-01-12T15:00:00Z');
    const elena = friend('elena', '2027-01-20T15:00:00Z');

    it('takes nothing back when it goes down, and lets nobody else in', () => {
      const limits = changed(2, 1);
      const friends = [ana, sofia, elena];
      expect(waiting({ friends, limits })).toEqual(['ana', 'sofia']);
      // Once the first pass is open, the second still waits.
      expect(
        waiting({
          passes: [ana.registeredAt],
          friends: [sofia, elena],
          limits,
        }),
      ).toEqual(['sofia']);
    });

    it('reads the day she registered also for a friend who buys later', () => {
      // The host had no Plan when Ana registered, and has one when she buys.
      const buyer = { ...ana, boughtAt: [at('2027-02-03T15:00:00Z')] };
      const passes = [at('2027-01-12T15:00:00Z')];
      const input = {
        plans: [{ ...plan, activatedAt: at('2027-01-31T15:00:00Z') }],
        passes,
        friends: [buyer],
      };
      expect(waiting({ ...input, limits: changed(1, 2) })).toEqual([]);
      expect(waiting({ ...input, limits: changed(2, 1) })).toEqual(['ana']);
    });

    it('gives nothing to who registered before it went up', () => {
      const limits = changed(1, 2);
      expect(waiting({ friends: [ana, sofia, elena], limits })).toEqual([
        'ana',
        'elena',
      ]);
      // A pass opened later under the new number takes no place of hers.
      expect(
        waiting({
          passes: [elena.registeredAt],
          friends: [ana, sofia],
          limits,
        }),
      ).toEqual(['ana']);
    });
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

  describe('a friend who bought before she registered', () => {
    const inForce = {
      activatedAt: at('2026-12-01T15:00:00Z'),
      startsOn: at('2026-12-01'),
      endsOn: at('2026-12-30'),
    };
    const bought = (id: string, boughtAt: string, registeredAt: string) => ({
      ...friend(id, registeredAt),
      boughtAt: [at(boughtAt)],
    });
    const ana = bought('ana', '2026-12-20T15:00:00Z', '2027-01-05T15:00:00Z');

    it('counts by the plan the host had on either day, over or not', () => {
      const over = { ...inForce, over: true };
      expect(waiting({ plans: [over], friends: [ana] })).toEqual(['ana']);
      const later = {
        ...inForce,
        activatedAt: at('2026-12-28T15:00:00Z'),
        endsOn: at('2027-01-20'),
      };
      expect(waiting({ plans: [later], friends: [ana] })).toEqual(['ana']);
    });

    it('does not count without one, or when she registered first', () => {
      const paidAfter = { ...inForce, activatedAt: at('2027-01-06T15:00:00Z') };
      expect(waiting({ plans: [paidAfter], friends: [ana] })).toEqual([]);
      const registeredFirst = bought(
        'sofia',
        '2026-12-21T15:00:00Z',
        '2026-12-20T15:00:00Z',
      );
      expect(waiting({ plans: [inForce], friends: [registeredFirst] })).toEqual(
        [],
      );
    });

    it('holds a place of the month and has no free class to open', () => {
      expect(
        decideWaitingInvitations({
          plans: [inForce, plan],
          passes: [],
          friends: [
            { ...friend('late', '2026-12-22T16:00:00Z') },
            bought('first', '2026-12-20T15:00:00Z', '2026-12-22T15:00:00Z'),
          ],
          limits: always(1),
        }).map(({ friendClientId }) => friendClientId),
      ).toEqual(['first']);
      expect(
        decideWaitingInvitations({
          plans: [inForce],
          passes: [],
          friends: [
            bought('first', '2026-12-20T15:00:00Z', '2026-12-22T15:00:00Z'),
          ],
          limits: always(1),
        }),
      ).toMatchObject([{ freeClass: null }]);
    });
  });

  it('counts a friend who buys once the host has a plan in force', () => {
    const buyer = (boughtAt: string) => ({
      ...friend('ana', '2026-12-10T15:00:00Z'),
      boughtAt: [at(boughtAt)],
    });
    expect(waiting({ friends: [buyer('2027-02-03T15:00:00Z')] })).toEqual([
      'ana',
    ]);
    expect(waiting({ friends: [buyer('2026-12-15T15:00:00Z')] })).toEqual([]);
    // Paid, but not in force yet.
    expect(waiting({ friends: [buyer('2027-01-15T15:00:00Z')] })).toEqual([]);
    expect(waiting({ friends: [buyer('2027-03-05T15:00:00Z')] })).toEqual([]);
  });

  it('counts her from the day she buys, after who counted already', () => {
    const ana = {
      ...friend('ana', '2026-12-10T15:00:00Z'),
      boughtAt: [at('2027-02-03T15:00:00Z')],
    };
    expect(
      waiting({ friends: [ana, friend('sofia', '2026-12-28T15:00:00Z')] }),
    ).toEqual(['sofia']);
  });

  it('looks at every purchase of hers, and at the day of each', () => {
    const buyer = (...boughtAt: string[]) => ({
      ...friend('ana', '2026-12-10T15:00:00Z'),
      boughtAt: boughtAt.map(at),
    });
    // The first one was voided before the host had a plan.
    expect(
      waiting({
        friends: [buyer('2026-12-15T15:00:00Z', '2027-02-03T15:00:00Z')],
      }),
    ).toEqual(['ana']);
    // The host pays an hour after her, that same day.
    expect(
      waiting({
        plans: [
          {
            activatedAt: at('2027-02-03T16:00:00Z'),
            startsOn: at('2027-02-03'),
            endsOn: at('2027-03-04'),
          },
        ],
        friends: [buyer('2027-02-03T15:00:00Z')],
      }),
    ).toEqual(['ana']);
  });

  it('counts by the day also when she bought and registered before the host paid', () => {
    const plans = [
      {
        activatedAt: at('2027-01-15T16:00:00Z'),
        startsOn: at('2027-01-15'),
        endsOn: at('2027-02-14'),
      },
    ];
    const buyer = {
      ...friend('ana', '2027-01-15T15:30:00Z'),
      boughtAt: [at('2027-01-15T15:00:00Z')],
    };
    expect(waiting({ plans, friends: [buyer] })).toEqual(['ana']);
  });
});
