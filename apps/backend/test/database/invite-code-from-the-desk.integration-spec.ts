import { randomUUID } from 'node:crypto';
import { createPrismaOversight } from '../../src/booking/administration/prisma-oversight';
import { createPrismaAdministratorClients } from '../../src/booking/clients/prisma-administrator-clients';
import { createWaitingGuestPassJob } from '../../src/booking/payments/open-waiting-guest-passes';
import {
  fixtures,
  plan as eightClasses,
} from './payment-lifecycle-test-support';
import {
  at,
  startInviteRewardWorld,
  type InviteRewardWorld,
} from './invite-reward-test-support';

type Person = Awaited<ReturnType<InviteRewardWorld['newClient']>>;

const opening = '2026-10-05';

// Owner's delegate, 2026-12-24 (R22): what reception does after a friend
// registered takes no promised class, and she is listed like the others.
describe('a friend whom reception takes care of', () => {
  let world: InviteRewardWorld;

  beforeAll(async () => {
    world = await startInviteRewardWorld();
  });
  afterAll(() => world?.stop());

  /** Paid on 21 September, with a Plan that starts on the opening day. */
  const hostOfPresale = async () => {
    const host = await world.newClient('Renata Anfitriona');
    await world.commands(at('2026-09-21')).recordCashPayment(
      {
        clientId: host.clientId,
        planId: eightClasses.id,
        branchId: fixtures.branches[0].id,
        startsOn: opening,
      },
      world.administrator,
      randomUUID(),
    );
    return host;
  };
  const withoutCode = async (name: string, day: string) => {
    const client = await world.newClient(name);
    await world.activate(client, day);
    return client;
  };
  const open = () =>
    createWaitingGuestPassJob(world.prisma, () => at(opening)).execute();
  const payEvaluation = ({ clientId }: Person, day: string) =>
    world.prisma.payment.create({
      data: {
        clientId,
        planId: eightClasses.id,
        planNameSnapshot: eightClasses.name,
        durationDaysSnapshot: eightClasses.durationDays,
        classAllowanceSnapshot: eightClasses.classAllowance,
        planPriceCentavos: 7_000,
        creditAppliedCentavos: 0,
        amountDueCentavos: 7_000,
        startsOn: new Date(day),
        method: 'TRANSFER',
        kind: 'EVALUATION',
        state: 'CONFIRMED',
        submittedByAccountId: world.administrator.accountId,
        submittedAt: at(day),
        decidedByAccountId: world.administrator.accountId,
        decidedAt: at(day),
        createdAt: at(day),
      },
    });
  const listedFor = async (host: Person, day = '2026-09-28') =>
    (await world.commands(at(day)).readReferrals(host)).referrals;
  const oversightOf = async (name: string) =>
    (
      await createPrismaOversight(world.prisma, {
        now: () => at('2026-09-28'),
      }).listReferrals(
        { query: name, page: 1, pageSize: 100 },
        world.administrator,
      )
    ).items;

  describe('with a code added later', () => {
    it('takes no class from a friend it was promised to', async () => {
      const host = await hostOfPresale();
      const zoe = await withoutCode('Zoe Primera', '2026-09-22');
      const sofia = await world.friendOf(host, '2026-09-23', 'Sofía');
      await world.moveCode(zoe, host, '2026-09-24');

      await open();
      await expect(world.hasPass(sofia)).resolves.toBe(true);
      await expect(world.hasPass(zoe)).resolves.toBe(false);
    });

    it('keeps the place of who already had a code of that host', async () => {
      const host = await hostOfPresale();
      const ana = await world.friendOf(host, '2026-09-22', 'Ana');
      const sofia = await world.friendOf(host, '2026-09-23', 'Sofía');
      const { referralCode } = await world.prisma.client.findUniqueOrThrow({
        where: { id: host.clientId },
      });
      await world.prisma.clientAcquisition.updateMany({
        where: { clientId: ana.clientId },
        data: { referralCode },
      });
      // The host has changed her code since, and the desk writes the new one.
      await world.moveCode(ana, host, '2026-09-24');
      await world.moveCode(ana, host, '2026-09-25');

      await open();
      await expect(world.hasPass(ana)).resolves.toBe(true);
      await expect(world.hasPass(sofia)).resolves.toBe(false);
    });

    it('gives her the one that nobody had', async () => {
      const host = await hostOfPresale();
      const zoe = await withoutCode('Zoe Sola', '2026-09-22');
      await world.moveCode(zoe, host, '2026-09-24');
      const late = await world.friendOf(host, '2026-09-25', 'Llega después');

      await open();
      await expect(world.hasPass(zoe)).resolves.toBe(true);
      await expect(world.hasPass(late)).resolves.toBe(false);
    });
  });

  describe('who pays an evaluation', () => {
    it('keeps the class that waits for the host’s Plan', async () => {
      const host = await hostOfPresale();
      const ana = await world.friendOf(host, '2026-09-22');
      await payEvaluation(ana, '2026-09-24');

      await open();
      await expect(world.hasPass(ana)).resolves.toBe(true);
    });

    it('loses it when she buys a single class instead', async () => {
      const host = await hostOfPresale();
      const ana = await world.friendOf(host, '2026-09-22');
      await world.buys(ana, '2026-09-24', world.singleId);

      await open();
      await expect(world.hasPass(ana)).resolves.toBe(false);
    });

    it('gets hers when she paid it before activating her account', async () => {
      const host = await world.newClient('Renata');
      await world.buys(host, '2026-09-21');
      const ana = await world.invited(host);
      await payEvaluation(ana, '2026-09-22');
      await world.activate(ana, '2026-09-23');
      await expect(world.hasPass(ana)).resolves.toBe(true);
    });
  });

  describe('in the lists of who invited whom', () => {
    it('shows her like the others, with the class she won for the host', async () => {
      const host = await world.newClient('Renata');
      await world.buys(host, '2026-09-21');
      const name = `Zoe ${randomUUID().slice(0, 8)}`;
      const zoe = await withoutCode(name, '2026-09-22');
      await expect(listedFor(host)).resolves.toEqual([]);
      await world.moveCode(zoe, host, '2026-09-24');

      const { createdAt } = await world.prisma.client.findUniqueOrThrow({
        where: { id: zoe.clientId },
      });
      await expect(listedFor(host)).resolves.toMatchObject([
        {
          referredClientId: zoe.clientId,
          state: 'pending',
          invitationStatus: 'registered',
          inviteReward: 'none',
          createdAt,
        },
      ]);
      await world.buys(zoe, '2026-09-25');
      await expect(listedFor(host)).resolves.toMatchObject([
        { invitationStatus: 'bought', inviteReward: 'granted' },
      ]);
      await expect(oversightOf(name)).resolves.toMatchObject([
        {
          referrerName: 'Renata',
          referredName: name,
          registeredAt: createdAt,
          inviteReward: 'granted',
        },
      ]);
    });

    it('follows the code when the desk corrects it', async () => {
      const mistaken = await world.newClient('Otra anfitriona');
      const host = await world.newClient('Renata');
      await world.buys(host, '2026-09-21');
      const zoe = await withoutCode('Zoe', '2026-09-22');
      await world.moveCode(zoe, mistaken, '2026-09-23');
      await expect(listedFor(mistaken)).resolves.toHaveLength(1);
      await world.moveCode(zoe, host, '2026-09-24');
      await expect(listedFor(mistaken)).resolves.toEqual([]);

      await world.buys(zoe, '2026-09-25');
      await expect(listedFor(host)).resolves.toMatchObject([
        { invitationStatus: 'bought', inviteReward: 'granted' },
      ]);
    });

    it('shows one who registered with the code of another host', async () => {
      const name = `Ana ${randomUUID().slice(0, 8)}`;
      const first = await world.newClient('Primera');
      const host = await world.newClient('Renata');
      const ana = await world.friendOf(first, '2026-09-22', name);
      await world.moveCode(ana, host, '2026-09-23');
      await world.buys(host, '2026-09-23');
      await world.buys(ana, '2026-09-24');

      await expect(listedFor(host)).resolves.toMatchObject([
        { invitationStatus: 'bought', inviteReward: 'granted' },
      ]);
      await expect(listedFor(first)).resolves.toMatchObject([
        { inviteReward: 'none' },
      ]);
      const rows = await oversightOf(name);
      expect(
        rows.map(({ referrerName, inviteReward }) => [
          referrerName,
          inviteReward,
        ]),
      ).toEqual(
        expect.arrayContaining([
          ['Renata', 'granted'],
          ['Primera', 'none'],
        ]),
      );
    });

    it('stays with the host of her free class when that came from the desk too', async () => {
      const host = await world.newClient('Renata');
      const other = await world.newClient('Otra anfitriona');
      await world.buys(host, '2026-09-21');
      const zoe = await world.newClient('Zoe');
      await world.moveCode(zoe, host, '2026-09-22');
      await world.activate(zoe, '2026-09-22');
      await expect(world.hasPass(zoe)).resolves.toBe(true);
      await world.moveCode(zoe, other, '2026-09-23');

      await expect(listedFor(host)).resolves.toHaveLength(1);
      await expect(listedFor(other)).resolves.toEqual([]);
    });

    it('stays with the host who won the class with her purchase', async () => {
      const name = `Zoe ${randomUUID().slice(0, 8)}`;
      const host = await world.newClient('Renata');
      const other = await world.newClient('Otra anfitriona');
      await world.buys(host, '2026-09-21');
      const zoe = await withoutCode(name, '2026-09-22');
      await world.moveCode(zoe, host, '2026-09-23');
      await world.buys(zoe, '2026-09-24');
      const won = [{ invitationStatus: 'bought', inviteReward: 'granted' }];
      await expect(listedFor(host)).resolves.toMatchObject(won);

      await world.moveCode(zoe, other, '2026-09-25');
      await expect(listedFor(host)).resolves.toMatchObject(won);
      await expect(listedFor(other)).resolves.toMatchObject([
        { inviteReward: 'none' },
      ]);
      const rows = await oversightOf(name);
      expect(new Set(rows.map(({ referralId }) => referralId)).size).toBe(2);

      await world.moveCode(zoe, null, '2026-09-26');
      await expect(listedFor(host)).resolves.toMatchObject(won);
      await expect(listedFor(other)).resolves.toEqual([]);
      await expect(oversightOf(name)).resolves.toMatchObject([
        { referrerName: 'Renata', inviteReward: 'granted' },
      ]);
    });

    it('leaves the host whose class ended with the sale of the friend', async () => {
      const host = await world.newClient('Renata');
      const other = await world.newClient('Otra anfitriona');
      const plan = await world.buys(host, '2026-09-21');
      const zoe = await withoutCode('Zoe', '2026-09-22');
      await world.moveCode(zoe, host, '2026-09-23');
      const sale = await world.buys(zoe, '2026-09-24');
      await world.moveCode(zoe, other, '2026-09-25');
      await world.voidSale(sale, '2026-09-26');
      await expect(listedFor(host)).resolves.toEqual([]);
      await world.voidSale(plan, '2026-09-27');
      await expect(listedFor(host)).resolves.toEqual([]);
    });

    it('stays while the class is owed again to the host who won it', async () => {
      const host = await world.newClient('Renata');
      const other = await world.newClient('Otra anfitriona');
      const plan = await world.buys(host, '2026-09-21');
      const zoe = await withoutCode('Zoe', '2026-09-22');
      await world.moveCode(zoe, host, '2026-09-23');
      const sale = await world.buys(zoe, '2026-09-24');
      await world.voidSale(plan, '2026-09-25');
      await world.moveCode(zoe, other, '2026-09-26');
      await expect(listedFor(host)).resolves.toMatchObject([
        { invitationStatus: 'bought', inviteReward: 'owed' },
      ]);
      await world.voidSale(sale, '2026-09-27');
      await expect(listedFor(host)).resolves.toEqual([]);
    });

    // The same rule that says whose class it is (`readReturnedTo`).
    describe('once the class of the first host is owed to her again', () => {
      const owedAgain = async () => {
        const host = await world.newClient('Renata');
        const other = await world.newClient('Otra anfitriona');
        const plan = await world.buys(host, '2026-09-21');
        const zoe = await withoutCode('Zoe', '2026-09-22');
        await world.moveCode(zoe, host, '2026-09-23');
        const sale = await world.buys(zoe, '2026-09-24');
        await world.voidSale(plan, '2026-09-25');
        await world.moveCode(zoe, other, '2026-09-26');
        return { host, other, zoe, sale };
      };

      it('is not hers when the friend buys again after a void', async () => {
        const { host, other, zoe, sale } = await owedAgain();
        await world.voidSale(sale, '2026-09-27');
        await world.buys(zoe, '2026-09-28');

        await expect(listedFor(host)).resolves.toEqual([]);
        await expect(listedFor(other)).resolves.toMatchObject([
          { invitationStatus: 'bought' },
        ]);
      });

      it('is hers while one purchase follows another', async () => {
        const { host, zoe, sale } = await owedAgain();
        const second = await world.buys(zoe, '2026-09-27');
        await world.voidSale(sale, '2026-09-28');
        // The second Plan has started by then.
        await world.buys(zoe, '2026-11-02');
        await world.voidSale(second, '2026-11-03');

        await expect(listedFor(host, '2026-11-04')).resolves.toMatchObject([
          { invitationStatus: 'bought', inviteReward: 'owed' },
        ]);
      });
    });

    it('counts her with the others, page by page and on the record', async () => {
      const name = `Renata ${randomUUID().slice(0, 8)}`;
      const host = await world.newClient(name);
      await world.friendOf(host, '2026-09-22');
      const zoe = await withoutCode('Zoe', '2026-09-22');
      await world.moveCode(zoe, host, '2026-09-23');
      await expect(
        createPrismaAdministratorClients(world.prisma).read(host.clientId),
      ).resolves.toMatchObject({ referredClientCount: 2 });
      const pages = await Promise.all(
        [1, 2].map((page) =>
          createPrismaOversight(world.prisma, {
            now: () => at('2026-09-28'),
          }).listReferrals(
            { query: name, page, pageSize: 1 },
            world.administrator,
          ),
        ),
      );
      expect(pages.map(({ totalItems }) => totalItems)).toEqual([2, 2]);
      const rows = pages.flatMap(({ items }) => items);
      expect(rows.map((row) => row.referrerReferralCount)).toEqual([2, 2]);
      expect(new Set(rows.map(({ referralId }) => referralId)).size).toBe(2);
    });

    it('leaves out an invitation removed before she activated it', async () => {
      const host = await world.newClient('Renata');
      const zoe = await world.newClient('Correo equivocado');
      await world.moveCode(zoe, host, '2026-09-22');
      await world.prisma.account.update({
        where: { id: zoe.accountId },
        data: { activatedAt: null, deletedAt: at('2026-09-23') },
      });
      await world.prisma.client.update({
        where: { id: zoe.clientId },
        data: { deletedAt: at('2026-09-23') },
      });
      await expect(listedFor(host)).resolves.toEqual([]);
    });

    it('stays with the host who gave her the free class', async () => {
      const host = await world.newClient('Renata');
      const other = await world.newClient('Otra anfitriona');
      await world.buys(host, '2026-09-21');
      const ana = await world.friendOf(host, '2026-09-22');
      await expect(world.hasPass(ana)).resolves.toBe(true);
      await world.moveCode(ana, other, '2026-09-23');

      await expect(listedFor(host)).resolves.toHaveLength(1);
      await expect(listedFor(other)).resolves.toEqual([]);
    });
  });
});
