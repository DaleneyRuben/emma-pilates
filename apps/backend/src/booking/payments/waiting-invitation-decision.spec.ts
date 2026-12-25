import { inviteLimitsFrom } from './invite-limits';
import {
  decideWaitingInvitations,
  stillWaits,
} from './waiting-invitation-decision';

const at = (iso: string) => new Date(iso);
const friend = (friendClientId: string, registeredAt: string) => ({
  friendClientId,
  registeredAt: at(registeredAt),
  accountId: `account-${friendClientId}`,
});
/** Open since the day she registered. */
const passOf = (one: ReturnType<typeof friend>) => ({
  ...one,
  openedAt: one.registeredAt,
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
        passes: [passOf(friend('eva', '2026-12-21T15:00:00Z'))],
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

  describe('a code that reception adds later', () => {
    const zoe = {
      ...friend('zoe', '2027-01-05T15:00:00Z'),
      codesAddedAt: [at('2027-01-20T15:00:00Z')],
    };
    const ana = friend('ana', '2027-01-10T15:00:00Z');

    it('comes after the classes already promised', () => {
      const friends = [zoe, ana];
      expect(waiting({ friends })).toEqual(['ana']);
      expect(waiting({ friends, limits: always(2) })).toEqual(['ana', 'zoe']);
      const later = friend('elena', '2027-01-25T15:00:00Z');
      expect(waiting({ friends: [zoe, later] })).toEqual(['zoe']);
    });

    it('takes no class of theirs once hers is open', () => {
      const openedAt = at('2027-02-01T15:00:00Z');
      expect(
        waiting({
          passes: [{ ...zoe, openedAt }],
          friends: [ana],
          limits: always(2),
        }),
      ).toEqual(['ana']);
    });

    // The number was 2 when she registered and 1 when the code was added.
    it('fits in the number of both days', () => {
      const lowered = inviteLimitsFrom([
        { createdAt: at('2026-10-23'), invitesPerHostPerMonth: 2 },
        { createdAt: at('2027-01-08'), invitesPerHostPerMonth: 1 },
      ]);
      expect(waiting({ friends: [zoe, ana], limits: lowered })).toEqual([
        'ana',
      ]);
      const raised = inviteLimitsFrom([
        { createdAt: at('2026-10-23'), invitesPerHostPerMonth: 1 },
        { createdAt: at('2027-01-15'), invitesPerHostPerMonth: 2 },
      ]);
      expect(waiting({ friends: [zoe, ana], limits: raised })).toEqual(['ana']);
    });

    // The desk took the code off and put it back after the class had opened,
    // which can be long after the others registered.
    it('leaves the place of a class that was open already', () => {
      const raised = inviteLimitsFrom([
        { createdAt: at('2026-10-23'), invitesPerHostPerMonth: 1 },
        { createdAt: at('2027-02-10'), invitesPerHostPerMonth: 2 },
      ]);
      const eva = {
        ...friend('eva', '2027-01-05T15:00:00Z'),
        openedAt: at('2027-02-01T15:00:00Z'),
        codesAddedAt: [at('2027-02-08T15:00:00Z')],
      };
      const read = { friends: [ana], limits: raised };
      expect(waiting({ ...read, passes: [eva] })).toEqual([]);
      // One that came late, before it opened, still leaves Ana her class.
      const late = [at('2027-01-20T15:00:00Z'), ...eva.codesAddedAt];
      expect(
        waiting({ ...read, passes: [{ ...eva, codesAddedAt: late }] }),
      ).toEqual(['ana']);
    });

    it('is the day she registered when the code came before', () => {
      const before = { ...ana, codesAddedAt: [at('2027-01-02T15:00:00Z')] };
      const elena = friend('elena', '2027-01-11T15:00:00Z');
      expect(waiting({ friends: [elena, before] })).toEqual(['ana']);
    });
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
          passes: [passOf(ana)],
          friends: [sofia, elena],
          limits,
        }),
      ).toEqual(['sofia']);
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
          passes: [passOf(elena)],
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

  // Owner, 2026-12-24 (R22): the number is of free classes, not of friends.
  describe('a friend who buys', () => {
    const bought = (
      id: string,
      registeredAt: string,
      boughtAt: string,
      voidedAt?: string,
    ) => ({
      ...friend(id, registeredAt),
      sales: [
        {
          boughtAt: at(boughtAt),
          voidedAt: voidedAt === undefined ? null : at(voidedAt),
        },
      ],
    });
    const sofia = friend('sofia', '2027-01-12T15:00:00Z');
    const promised = (...friends: ReturnType<typeof bought>[]) =>
      waiting({ friends: [...friends, sofia] });

    it('holds no class of the month from the day she bought', () => {
      const registered = '2027-01-10T15:00:00Z';
      // Before she registered, and before the next friend did.
      expect(
        promised(bought('ana', registered, '2027-01-08T15:00:00Z')),
      ).toContain('sofia');
      expect(
        promised(bought('ana', registered, '2027-01-11T15:00:00Z')),
      ).toContain('sofia');
    });

    it('gives nothing to who registered while she still waited', () => {
      expect(
        promised(bought('ana', '2027-01-10T15:00:00Z', '2027-01-13T15:00:00Z')),
      ).toEqual(['ana']);
    });

    it('waits again once the sale is voided, and takes nothing from another', () => {
      const ana = bought(
        'ana',
        '2027-01-10T15:00:00Z',
        '2027-01-11T15:00:00Z',
        '2027-01-13T15:00:00Z',
      );
      expect(promised(ana)).toEqual(['ana', 'sofia']);
      const waitsOn = (day: string) => stillWaits(ana, at(day));
      expect(
        ['2027-01-10T16:00:00Z', '2027-01-12T15:00:00Z', '2027-01-14'].map(
          waitsOn,
        ),
      ).toEqual([true, false, true]);
    });

    it('keeps both classes once the first of them opens', () => {
      const ana = bought(
        'ana',
        '2027-01-10T15:00:00Z',
        '2027-01-11T15:00:00Z',
        '2027-01-13T15:00:00Z',
      );
      const openedAt = at('2027-02-01T15:00:00Z');
      expect(
        waiting({ passes: [{ ...ana, openedAt }], friends: [sofia] }),
      ).toEqual(['sofia']);
      expect(
        waiting({ passes: [{ ...sofia, openedAt }], friends: [ana] }),
      ).toEqual(['ana']);
    });

    // Two a month: Zoe took the place Elena left, so Ana still has hers.
    it('keeps a class when a later one took the place of who bought', () => {
      const elena = bought(
        'elena',
        '2027-01-05T15:00:00Z',
        '2027-01-14T15:00:00Z',
      );
      const ana = friend('ana', '2027-01-10T15:00:00Z');
      const zoe = {
        ...friend('zoe', '2027-01-20T15:00:00Z'),
        openedAt: at('2027-02-01T15:00:00Z'),
      };
      expect(
        waiting({ passes: [zoe], friends: [elena, ana], limits: always(2) }),
      ).toContain('ana');
    });

    it('counts the class of a friend who bought after having it', () => {
      const ana = bought('ana', '2027-01-10T15:00:00Z', '2027-01-11T15:00:00Z');
      const pass = { ...ana, openedAt: ana.registeredAt };
      expect(waiting({ passes: [pass], friends: [sofia] })).toEqual([]);
    });
  });
});
