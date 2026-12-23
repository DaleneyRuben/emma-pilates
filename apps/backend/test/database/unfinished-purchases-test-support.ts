import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaUnfinishedPurchases } from '../../src/booking/payments/unfinished-purchases/prisma-unfinished-purchases';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  fixtures,
  hour,
  now as firstDay,
  plan,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

export const day = 24 * hour;

export const centro = fixtures.branches.find((branch) =>
  branch.name.includes('Centro'),
)!.id;

export const denied = async (work: Promise<unknown>) => {
  await expect(work).rejects.toMatchObject({
    code: 'administration_access_denied',
  });
};

// Every spec gets ten days of its own, so it starts from an empty list.
export const startUnfinishedPurchaseWorld = async () => {
  const world = await startPaymentWorld();
  const prisma: PrismaClient = world.prisma;
  const administrator = await world.staffPrincipal('paola.mendoza@example.com');
  const assistant = await world.staffPrincipal('camila.rojas@example.com');
  const coordinator = {
    ...administrator,
    identity: { ...administrator.identity, role: 'coordinator' },
  } as AuthenticatedPrincipal;
  let now = firstDay;

  const later = (milliseconds: number) =>
    new Date(now.getTime() + milliseconds);

  const purchases = (at: Date = now) =>
    createPrismaUnfinishedPurchases(prisma, { now: () => at });

  const begin = async (name: string, at: Date = now) => {
    const client = await world.newClient(name);
    const intent = await world
      .commands(at)
      .createPurchaseIntent({ planId: plan.id }, client, randomUUID());
    return { client, purchaseIntentId: intent.id };
  };
  type Purchase = Awaited<ReturnType<typeof begin>>;

  const upload = async (purchase: Purchase, at: Date = now) => {
    const receipt = await world.readyReceipt(purchase.client.accountId);
    await world.commands(at).attachReceipt(
      {
        purchaseIntentId: purchase.purchaseIntentId,
        imageAssetId: receipt.id,
      },
      purchase.client,
      randomUUID(),
    );
    return receipt.id;
  };

  const send = (purchase: Purchase, at: Date = now) =>
    world
      .commands(at)
      .submitTransfer(
        { purchaseIntentId: purchase.purchaseIntentId },
        purchase.client,
        randomUUID(),
      );

  const sellForCash = (clientId: string, at: Date) =>
    world
      .commands(at)
      .recordCashPayment(
        { clientId, planId: plan.id, branchId: centro },
        assistant,
        randomUUID(),
      );

  return {
    administrator,
    assistant,
    coordinator,
    world,
    prisma,
    later,
    purchases,
    begin,
    upload,
    send,
    sellForCash,
    namesAt: async (at: Date) =>
      (await purchases(at).list(administrator)).items.map((item) => item.name),
    nextSpec: async () => {
      now = later(10 * day);
      await prisma.founderMembership.updateMany({
        where: { deletedAt: null },
        data: { deletedAt: now },
      });
    },
    stop: () => world.stop(),
  };
};

export type UnfinishedPurchaseWorld = Awaited<
  ReturnType<typeof startUnfinishedPurchaseWorld>
>;
