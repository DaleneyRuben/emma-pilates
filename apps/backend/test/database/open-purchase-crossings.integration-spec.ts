import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaUnfinishedPurchases } from '../../src/booking/payments/unfinished-purchases/prisma-unfinished-purchases';
import {
  createPrismaStudioSettings,
  readCurrentStudioSettings,
} from '../../src/booking/studio-settings/prisma-studio-settings';
import {
  hour,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const sold = new Date('2026-09-22T15:00:00.000Z');
const later = (hours: number) => new Date(sold.getTime() + hours * hour);
const civil = (date: Date | string) =>
  new Date(date).toISOString().slice(0, 10);

// Booking ADR-0018 with ADR-0020: the Opening Date moves when a Plan starts,
// never how long a Client has to pay for it.
describe('an open purchase when the Opening Date moves (PostgreSQL)', () => {
  let world: PaymentWorld;
  let prisma: PrismaClient;

  beforeEach(async () => {
    world = await startPaymentWorld();
    prisma = world.prisma;
    await setOpening('2026-10-12', new Date('2026-09-21T15:00:00.000Z'));
  });
  afterEach(async () => {
    await world?.stop();
  });

  const settings = (now: Date) =>
    createPrismaStudioSettings(prisma, { now: () => now });
  const administrator = () => world.staffPrincipal('paola.mendoza@example.com');
  const setOpening = async (openingDate: string, now: Date) => {
    const current = await readCurrentStudioSettings(prisma);
    await settings(now).update(
      {
        expectedVersion: current.version,
        values: {
          minimumBookings: current.minimumBookings,
          taxRatePercent: current.taxRatePercent,
          renewalTargetMonths1To6Percent:
            current.renewalTargetMonths1To6Percent,
          renewalTargetMonths7To12Percent:
            current.renewalTargetMonths7To12Percent,
          renewalTargetFromMonth13Percent:
            current.renewalTargetFromMonth13Percent,
          openingDate,
        },
      },
      await administrator(),
    );
  };
  const movesOf = (purchaseIntentId: string) =>
    prisma.auditRecord.count({
      where: {
        actionCode: 'studio_settings.sale_start_moved',
        targetId: purchaseIntentId,
      },
    });

  it('keeps her deadline and her place, and another Plan starts on the new day', async () => {
    const client = await world.newClient('Compra abierta');
    const buy = (at: Date) =>
      world
        .commands(at)
        .createPurchaseIntent({ planId: plan.id }, client, randomUUID());
    const first = await buy(sold);
    await setOpening('2026-10-19', later(2));

    await expect(
      prisma.purchaseIntent.findUniqueOrThrow({ where: { id: first.id } }),
    ).resolves.toMatchObject({ state: 'OPEN', expiresAt: later(24) });
    await expect(movesOf(first.id)).resolves.toBe(1);

    await createPrismaUnfinishedPurchases(prisma, {
      now: () => later(3),
    }).closeOwn(first.id, client);
    const second = await buy(later(4));
    expect(second).toMatchObject({ discountReason: 'founder' });
    expect(civil(second.startsOn)).toBe('2026-10-19');
  });

  it('never revives one whose time is over', async () => {
    const client = await world.newClient('Compra vencida');
    const buy = (at: Date) =>
      world
        .commands(at)
        .createPurchaseIntent({ planId: plan.id }, client, randomUUID());
    const { id } = await buy(sold);
    // Not swept yet: the job that expires it runs after the change.
    await setOpening('2026-10-19', later(25));
    await world.commands(later(26)).expirePurchaseIntents();

    await expect(
      prisma.purchaseIntent.findUniqueOrThrow({ where: { id } }),
    ).resolves.toMatchObject({ state: 'EXPIRED', expiresAt: later(24) });
    const next = await buy(later(27));
    expect(next.id).not.toBe(id);
    expect(civil(next.startsOn)).toBe('2026-10-19');
  });
});
