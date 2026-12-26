import { randomUUID } from 'node:crypto';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { recordAllowanceAdjustment } from '../../src/booking/payments/allowance-adjustments';
import type { AdjustmentReason } from '../../src/booking/payments/allowance-adjustment-copy';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { startHealthPauseWorld, today } from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

export const after = (hours: number) =>
  new Date(today.getTime() + hours * 3_600_000);

export const renewalStart = '2026-09-25';

const civil = (date: Date) => date.toISOString().slice(0, 10);

/** A spent Plan, its renewal in review, and what happens to both. */
export const startReturnedClassesWorld = async () => {
  const world = await startHealthPauseWorld();
  const { prisma, administrator } = world;
  type Client = Awaited<ReturnType<typeof world.newClient>>;

  /** Renews a Plan with no classes left, for the 25th, and waits for review. */
  const spentAndRenewed = async (
    name: string,
    options: {
      planId?: string;
      startsOn?: string;
      oldStartsOn?: string;
    } = {},
  ) => {
    const client = await world.newClient(name);
    const old = await world.sell(
      client.clientId,
      options.oldStartsOn ?? '2026-09-01',
      '2026-10-15',
      0,
    );
    const buyer = world.commands(after(1));
    const { id: purchaseIntentId } = await buyer.createPurchaseIntent(
      {
        planId: options.planId ?? eightClasses.id,
        startsOn: options.startsOn ?? renewalStart,
      },
      client,
      randomUUID(),
    );
    const receipt = await world.readyReceipt(client.accountId);
    await buyer.attachReceipt(
      { purchaseIntentId, imageAssetId: receipt.id },
      client,
      randomUUID(),
    );
    const { id: paymentId } = await buyer.submitTransfer(
      { purchaseIntentId },
      client,
      randomUUID(),
    );
    return { client, old, paymentId };
  };

  const giveExtra = (
    client: Client,
    subscriptionId: string,
    reason: AdjustmentReason,
    classes = 1,
  ) =>
    prisma.$transaction((transaction) =>
      recordAllowanceAdjustment(transaction, {
        subscriptionId,
        clientId: client.clientId,
        classes,
        reason,
        author: { accountId: administrator.accountId, role: 'ADMINISTRATOR' },
        now: after(2),
        correlationId: randomUUID(),
      }),
    );

  const giveBase = (subscriptionId: string, classes = 1) =>
    prisma.subscription.update({
      where: { id: subscriptionId },
      data: { remainingClassAllowance: { increment: classes } },
    });

  const bookings = (now: Date) =>
    new PrismaBookingCommands(prisma, () => now, recordNotification);

  /** She books it herself, with whatever class her Plan has. */
  const bookOn = async (client: Client, date: string, now = after(3)) => {
    const { id } = await bookings(now).create(
      { sessionId: (await world.session(date)).id },
      client,
    );
    // The row takes the real clock, which is past every day of these specs.
    return prisma.booking.update({
      where: { id },
      data: { createdAt: now },
      select: { id: true },
    });
  };

  const confirm = (paymentId: string, now = after(4)) =>
    world.commands(now).confirmTransfer({ paymentId }, administrator);

  const voidSale = (paymentId: string, now = after(6)) =>
    createPrismaVoidPayment(prisma).voidPayment({
      paymentId,
      reason: 'Error',
      actor: {
        accountId: administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now,
    });

  /** «start → end, base + extra», oldest first. */
  const plansOf = async (client: Client) =>
    (
      await prisma.subscription.findMany({
        where: { clientId: client.clientId },
        orderBy: { createdAt: 'asc' },
        include: { allowanceAdjustments: { where: { deletedAt: null } } },
      })
    ).map((plan) => {
      const extra = plan.allowanceAdjustments.reduce(
        (sum, { classes }) => sum + classes,
        0,
      );
      return `${civil(plan.startsOn)} → ${civil(plan.endsOn)}, ${plan.remainingClassAllowance} + ${extra}`;
    });

  /** The state of a Booking and which of her Plans pays for it. */
  const paidBy = async (bookingId: string, oldPlanId: string) => {
    const booking = await prisma.booking.findUniqueOrThrow({
      where: { id: bookingId },
    });
    return `${booking.state} ${booking.subscriptionId === oldPlanId ? 'old' : 'new'}`;
  };

  return {
    ...world,
    spentAndRenewed,
    giveExtra,
    giveBase,
    bookings,
    bookOn,
    confirm,
    voidSale,
    plansOf,
    paidBy,
  };
};

export type ReturnedClassesWorld = Awaited<
  ReturnType<typeof startReturnedClassesWorld>
>;
