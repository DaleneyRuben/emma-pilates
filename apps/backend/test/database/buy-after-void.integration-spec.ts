import { randomUUID } from 'node:crypto';
import { createCatalogRepository } from '../../src/booking/catalog/prisma-catalog-repository';
import { createPrismaAdministratorClients } from '../../src/booking/clients/prisma-administrator-clients';
import { createFirst90DaysJob } from '../../src/booking/first-90-days/prisma-first-90-days';
import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import { openGuestPass } from '../../src/booking/payments/open-guest-pass';
import { createPrismaCourtesyAccess } from '../../src/booking/payments/prisma-courtesy-access';
import { readRenewalStartsOn } from '../../src/booking/payments/prisma-start-date-allocation';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { createSubscriptionReminderJob } from '../../src/notifications/subscription-reminder-job';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  at,
  day,
  type HealthPauseWorld,
  startHealthPauseWorld,
  today,
} from './health-pause-test-support';
import { codeOf, plan as eightClasses } from './payment-lifecycle-test-support';

// The owner, 2026-12-22: once the sale of her next plan is voided she can buy
// again at once, as if that plan had never been sold.
describe('buying again after a voided plan', () => {
  let world: HealthPauseWorld;
  let branchId: string;
  beforeAll(async () => {
    world = await startHealthPauseWorld();
    branchId = (
      await world.prisma.branch.findFirstOrThrow({ where: { name: 'Centro' } })
    ).id;
  });
  afterAll(async () => {
    await world?.stop();
  });

  const after = (hours: number) =>
    new Date(today.getTime() + hours * 3_600_000);

  const newBuyer = async (name: string) => {
    const client = await world.newClient(name);
    const sale = (startsOn?: string) => ({
      clientId: client.clientId,
      planId: eightClasses.id,
      branchId,
      ...(startsOn === undefined ? {} : { startsOn }),
    });
    const cash = (startsOn: string | undefined, now: Date) =>
      world
        .commands(now)
        .recordCashPayment(sale(startsOn), world.administrator, randomUUID());
    const reception = async (startsOn: string | undefined, now: Date) => {
      const receipt = await world.readyReceipt(world.assistant.accountId);
      return world
        .commands(now)
        .recordFrontDeskTransfer(
          { ...sale(startsOn), imageAssetId: receipt.id },
          world.assistant,
          randomUUID(),
        );
    };
    const confirm = (paymentId: string, now: Date) =>
      world.commands(now).confirmTransfer({ paymentId }, world.administrator);
    const voidSale = (paymentId: string, now: Date) =>
      createPrismaVoidPayment(world.prisma).voidPayment({
        paymentId,
        reason: 'Error',
        actor: {
          accountId: world.administrator.accountId,
          role: 'ADMINISTRATOR',
          impersonationId: null,
        },
        now,
      });
    // «start → end, …»: a plan voided before its first day ends before it.
    const live = async () =>
      (await world.plansOf(client.clientId)).filter(
        (plan) =>
          plan.endsWith('ACTIVE') && plan.slice(0, 10) <= plan.slice(13, 23),
      );
    return { client, cash, reception, confirm, voidSale, live };
  };

  /** Her plan runs to 15 October and the next one, bought for the 20th, is voided. */
  const voidedNext = async (name: string) => {
    const buyer = await newBuyer(name);
    await world.sell(buyer.client.clientId, '2026-09-01', '2026-10-15');
    const next = await buyer.cash('2026-10-20', after(1));
    await buyer.voidSale(next.id, after(2));
    return buyer;
  };
  const current = '2026-09-01 → 2026-10-15, 5, ACTIVE';

  it('sells it at reception for cash', async () => {
    const buyer = await voidedNext('Efectivo');
    await buyer.cash('2026-10-18', after(3));
    await expect(buyer.live()).resolves.toEqual([
      current,
      '2026-10-18 → 2026-11-16, 8, ACTIVE',
    ]);
  });

  it('sells it at reception by transfer', async () => {
    const buyer = await voidedNext('Transferencia');
    const { id } = await buyer.reception('2026-10-18', after(3));
    await buyer.confirm(id, after(4));
    await expect(buyer.live()).resolves.toEqual([
      current,
      '2026-10-18 → 2026-11-16, 8, ACTIVE',
    ]);
  });

  it('sells it in the app, from the day after her plan ends', async () => {
    const buyer = await voidedNext('App');
    await expect(
      readRenewalStartsOn(world.prisma, buyer.client.clientId, after(3)),
    ).resolves.toBe('2026-10-16');
    const confirm = await world.sendTransfer(buyer.client, after(3));
    await expect(confirm(after(4))).resolves.toBe('2026-10-16');
  });

  it('keeps the usual limit of the next plan', async () => {
    const buyer = await voidedNext('Límite');
    await expect(codeOf(buyer.cash('2026-11-13', after(3)))).resolves.toBe(
      'start_date_out_of_window',
    );
  });

  it('sells it again after a second void', async () => {
    const buyer = await voidedNext('Dos veces');
    const second = await buyer.cash('2026-10-18', after(3));
    await buyer.voidSale(second.id, after(4));
    await buyer.cash('2026-10-19', after(5));
    await expect(buyer.live()).resolves.toEqual([
      current,
      '2026-10-19 → 2026-11-17, 8, ACTIVE',
    ]);
  });

  it('sells it when the voided plan was her first and had not begun', async () => {
    const buyer = await newBuyer('Primera anulada');
    const first = await buyer.cash('2026-10-01', after(1));
    await buyer.voidSale(first.id, after(2));
    await expect(codeOf(buyer.cash('2026-10-10', after(3)))).resolves.toBe(
      'start_date_out_of_window',
    );
    await buyer.cash('2026-10-02', after(3));
    await expect(buyer.live()).resolves.toEqual([
      '2026-10-02 → 2026-10-31, 8, ACTIVE',
    ]);
  });

  describe('when the voided plan was running', () => {
    const voidedRunning = async (name: string) => {
      const buyer = await newBuyer(name);
      const running = await buyer.cash('2026-09-21', after(1));
      return { ...buyer, void: () => buyer.voidSale(running.id, after(2)) };
    };

    it('sells her one that starts today', async () => {
      const buyer = await voidedRunning('En curso');
      await buyer.void();
      await buyer.cash(undefined, after(3));
      await expect(buyer.live()).resolves.toEqual([
        '2026-09-21 → 2026-10-20, 8, ACTIVE',
      ]);
    });

    it('limits the start like a first plan, not like a next one', async () => {
      const buyer = await voidedRunning('En curso, límite');
      await buyer.void();
      await expect(codeOf(buyer.cash('2026-10-10', after(3)))).resolves.toBe(
        'start_date_out_of_window',
      );
    });

    it('still refuses another while a real next plan is queued', async () => {
      const buyer = await voidedRunning('En curso con próximo');
      await buyer.cash('2026-10-25', after(1));
      await buyer.void();
      for (const startsOn of [undefined, '2026-09-30']) {
        await expect(codeOf(buyer.cash(startsOn, after(3)))).resolves.toBe(
          'future_subscription_exists',
        );
        await expect(codeOf(buyer.reception(startsOn, after(3)))).resolves.toBe(
          'future_subscription_exists',
        );
      }
      await expect(buyer.live()).resolves.toHaveLength(1);
    });

    it('confirms the next plan in review for the day she bought', async () => {
      const buyer = await voidedRunning('En curso con revisión');
      const { id } = await buyer.reception('2026-10-25', after(1));
      await buyer.void();
      await buyer.confirm(id, after(3));
      await expect(buyer.live()).resolves.toEqual([
        '2026-10-25 → 2026-11-23, 8, ACTIVE',
      ]);
    });
  });

  it('confirms the plan in review for its day when an older plan is on file', async () => {
    const buyer = await newBuyer('Con plan anterior');
    const { clientId } = buyer.client;
    await world.sell(clientId, '2026-08-01', '2026-08-30');
    const running = await world.sell(clientId, '2026-08-31', '2026-09-29');
    const { id } = await buyer.reception('2026-10-10', after(1));
    await buyer.voidSale(running.paymentId!, after(2));
    await buyer.confirm(id, after(3));
    await expect(buyer.live()).resolves.toContain(
      '2026-10-10 → 2026-11-08, 8, ACTIVE',
    );
  });

  it('lets a courtesy run until the day before a first plan, not into it', async () => {
    const buyer = await newBuyer('Cortesía antes');
    await buyer.cash('2026-10-01', after(1));
    const give = (endsOn: string, startsOn?: string) =>
      codeOf(
        createPrismaCourtesyAccess(world.prisma, { now: () => after(2) }).grant(
          {
            clientId: buyer.client.clientId,
            endsOn: day(endsOn),
            ...(startsOn === undefined ? {} : { startsOn: day(startsOn) }),
          },
          world.administrator,
          randomUUID(),
        ),
      );
    await expect(give('2026-10-01')).resolves.toBe(
      'future_subscription_exists',
    );
    await expect(give('2026-09-30', '2026-09-25')).resolves.toBe(
      'future_subscription_exists',
    );
    await expect(give('2026-09-30')).resolves.toBe('resolved');
  });

  it('lets a courtesy replace a guest pass before a first plan', async () => {
    const host = await world.newClient('Anfitriona');
    const buyer = await newBuyer('Invitada');
    await world.prisma.$transaction((transaction) =>
      openGuestPass(transaction, {
        hostClientId: host.clientId,
        friendClientId: buyer.client.clientId,
        authorAccountId: world.administrator.accountId,
        now: at('2026-09-18'),
      }),
    );
    await buyer.cash('2026-10-01', after(1));
    await createPrismaCourtesyAccess(world.prisma, {
      now: () => after(2),
    }).grant(
      { clientId: buyer.client.clientId, endsOn: day('2026-09-30') },
      world.administrator,
      randomUUID(),
    );
    await expect(buyer.live()).resolves.toEqual([
      expect.stringMatching('2026-09-18 → 2026-09-20'),
      '2026-10-01 → 2026-10-30, 8, ACTIVE',
      '2026-09-21 → 2026-09-30, 16, ACTIVE',
    ]);
  });

  it('still refuses another next plan while a real one is queued', async () => {
    const buyer = await voidedNext('Próximo real');
    await buyer.cash('2026-10-18', after(3));
    await expect(codeOf(buyer.cash('2026-10-20', after(4)))).resolves.toBe(
      'future_subscription_exists',
    );
  });

  it('refuses a second purchase while the new one is in review', async () => {
    const buyer = await voidedNext('En revisión');
    await buyer.reception('2026-10-18', after(3));
    await expect(codeOf(buyer.cash('2026-10-18', after(4)))).resolves.toBe(
      'payment_pending_exists',
    );
  });

  it('lets the studio give a courtesy after it', async () => {
    const buyer = await newBuyer('Cortesía');
    const first = await buyer.cash('2026-10-01', after(1));
    await buyer.voidSale(first.id, after(2));
    await createPrismaCourtesyAccess(world.prisma, {
      now: () => after(3),
    }).grant(
      {
        clientId: buyer.client.clientId,
        startsOn: day('2026-09-25'),
        endsOn: day('2026-10-05'),
      },
      world.administrator,
      randomUUID(),
    );
    await expect(buyer.live()).resolves.toHaveLength(1);
  });

  it('refuses a courtesy while a real next plan is queued', async () => {
    const buyer = await newBuyer('Cortesía con próximo');
    const running = await buyer.cash('2026-09-21', after(1));
    await buyer.cash('2026-10-25', after(1));
    await buyer.voidSale(running.id, after(2));
    await expect(
      codeOf(
        createPrismaCourtesyAccess(world.prisma, { now: () => after(3) }).grant(
          { clientId: buyer.client.clientId, endsOn: day('2026-10-30') },
          world.administrator,
          randomUUID(),
        ),
      ),
    ).resolves.toBe('future_subscription_exists');
  });

  describe('nobody else takes the voided plan for a live one', () => {
    it('shows no next plan in the app, the file or the client list', async () => {
      const buyer = await voidedNext('Sin próximo');
      const none = await newBuyer('Nunca empezó');
      const only = await none.cash('2026-10-01', after(1));
      await none.voidSale(only.id, after(2));
      await expect(
        createCatalogRepository(world.prisma).findFutureSubscription(
          buyer.client.clientId,
          boliviaDate(today),
        ),
      ).resolves.toBeNull();
      const [row] = (
        await createPrismaAdministratorClients(world.prisma).list({
          page: 1,
          pageSize: 5,
          query: 'Nunca empezó',
          today: boliviaDate(today),
          now: after(3),
        })
      ).items;
      expect(row).toMatchObject({ planName: null, planStartsOn: null });
    });

    it('reminds her that her plan ends', async () => {
      const buyer = await newBuyer('Recordatorio');
      await world.sell(buyer.client.clientId, '2026-09-01', '2026-09-23');
      const next = await buyer.cash('2026-09-24', after(1));
      await buyer.voidSale(next.id, after(2));
      await createSubscriptionReminderJob(
        world.prisma,
        () => after(3),
        recordNotification,
      ).execute();
      await expect(
        world.prisma.notification.count({
          where: {
            accountId: buyer.client.accountId,
            type: 'subscription_expiring',
          },
        }),
      ).resolves.toBe(1);
    });

    it('does not start her first ninety days', async () => {
      const buyer = await newBuyer('Noventa días');
      const first = await buyer.cash('2026-09-22', after(1));
      await buyer.voidSale(first.id, after(2));
      const now = at('2026-10-08');
      await createFirst90DaysJob(
        world.prisma,
        () => now,
        recordNotification,
      ).execute();
      await expect(
        world.prisma.contactAlert.count({
          where: { clientId: buyer.client.clientId },
        }),
      ).resolves.toBe(0);
      await expect(
        world.prisma.lifecycleMessage.count({
          where: { clientId: buyer.client.clientId },
        }),
      ).resolves.toBe(0);
    });

    it('does not hold a founder place for it, nor lose one', async () => {
      const buyer = await newBuyer('Fundadora');
      await world.sell(buyer.client.clientId, '2026-08-20', '2026-09-20');
      const { id } = await world.prisma.founderMembership.create({
        data: {
          clientId: buyer.client.clientId,
          number: 9_001,
          since: at('2026-09-01'),
        },
      });
      const next = await buyer.cash('2026-09-25', after(1));
      await buyer.voidSale(next.id, after(2));
      const statusOn = async (now: Date) => {
        await createFounderMembershipJob(
          world.prisma,
          () => now,
          recordNotification,
        ).execute();
        return (
          await world.prisma.founderMembership.findUniqueOrThrow({
            where: { id },
          })
        ).status;
      };
      await expect(statusOn(at('2026-09-23'))).resolves.toBe('ACTIVE');
      await expect(statusOn(at('2026-09-29'))).resolves.toBe('LOST');
    });
  });
});
