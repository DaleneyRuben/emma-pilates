import { randomUUID } from 'node:crypto';
import { listContactAlerts } from '../../src/booking/first-90-days/list-contact-alerts';
import { createPrismaContactAlerts } from '../../src/booking/first-90-days/prisma-contact-alerts';
import { sweepPlanContactAlerts } from '../../src/booking/first-90-days/prisma-plan-contact-alerts';
import { createPrismaContactLists } from '../../src/booking/first-class/prisma-contact-lists';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  fixtures,
  hour,
  now,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

// «Seguimiento» asks nobody to renew who already sent her receipt, as
// «Por vencer» does.
describe('follow-up while the receipt of the next Plan is in review', () => {
  let world: PaymentWorld;
  let admin: AuthenticatedPrincipal;

  beforeAll(async () => {
    world = await startPaymentWorld();
    admin = await world.staffPrincipal('paola.mendoza@example.com');
  });
  afterAll(async () => {
    await world?.stop();
  });

  const listed = async (clientId: string, at: Date) => {
    const lists = createPrismaContactLists(world.prisma, { now: () => at });
    const { items } = await listContactAlerts(admin, {
      now: () => at,
      today: boliviaDate,
      findOpen: createPrismaContactAlerts(world.prisma, () => at).findOpen,
      onAnotherList: () => lists.beforeFollowUp(admin),
    });
    return items.find((item) => item.clientId === clientId)?.reasons ?? [];
  };
  const sweptAndListed = async (clientId: string, at: Date) => {
    await sweepPlanContactAlerts(world.prisma, at);
    return listed(clientId, at);
  };

  const cases: [string, number, string][] = [
    ['ended yesterday', 1, 'plan_expired_not_renewed'],
    ['ends in three days', -3, 'plan_ends_within_5_days'],
  ];

  const sendReceipt = async (name: string, daysAfterEnd: number) => {
    const client = await world.newClient(name);
    const { id } = await world.commands(now).recordCashPayment(
      {
        clientId: client.clientId,
        planId: plan.id,
        branchId: fixtures.branches[0].id,
      },
      admin,
      randomUUID(),
    );
    const { endsOn } = await world.prisma.subscription.findFirstOrThrow({
      where: { paymentId: id },
    });
    // 08:00 in La Paz.
    const eight = endsOn.getTime() + (daysAfterEnd * 24 + 12) * hour;
    const after = (minutes: number) => new Date(eight + minutes * 60_000);
    const before = await sweptAndListed(client.clientId, after(-30));
    const commands = world.commands(after(0));
    const { id: purchaseIntentId } = await commands.createPurchaseIntent(
      { planId: plan.id },
      client,
      randomUUID(),
    );
    const receipt = await world.readyReceipt(client.accountId);
    await commands.attachReceipt(
      { purchaseIntentId, imageAssetId: receipt.id },
      client,
      randomUUID(),
    );
    const { id: paymentId } = await commands.submitTransfer(
      { purchaseIntentId },
      client,
      randomUUID(),
    );
    return { clientId: client.clientId, paymentId, after, before };
  };

  it.each(cases)(
    'leaves out who sent it when her plan %s',
    async (_, daysAfterEnd, reason) => {
      const sent = await sendReceipt(`Brenda ${daysAfterEnd}`, daysAfterEnd);

      expect(sent.before).toEqual([reason]);
      await expect(listed(sent.clientId, sent.after(1))).resolves.toEqual([]);
      await expect(
        sweptAndListed(sent.clientId, sent.after(60)),
      ).resolves.toEqual([]);
    },
  );

  it.each(cases)(
    'lists her again at once when it is rejected and her plan %s',
    async (_, daysAfterEnd, reason) => {
      const sent = await sendReceipt(`Carla ${daysAfterEnd}`, daysAfterEnd);
      await world
        .commands(sent.after(90))
        .rejectTransfer(
          { paymentId: sent.paymentId, reason: 'No se lee el monto' },
          admin,
        );

      await expect(listed(sent.clientId, sent.after(91))).resolves.toEqual([
        reason,
      ]);
    },
  );
});
