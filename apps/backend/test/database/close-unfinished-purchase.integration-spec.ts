import { randomUUID } from 'node:crypto';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import { hour, plan } from './payment-lifecycle-test-support';
import {
  day,
  denied,
  startUnfinishedPurchaseWorld,
  type UnfinishedPurchaseWorld,
} from './unfinished-purchases-test-support';

// Reception closes the purchase a Client left open in her app (ADR-0020).
describe('Closing an unfinished purchase (PostgreSQL)', () => {
  let studio: UnfinishedPurchaseWorld;

  beforeAll(async () => {
    studio = await startUnfinishedPurchaseWorld();
  });
  beforeEach(() => studio.nextSpec());
  afterAll(async () => {
    await studio?.stop();
  });

  it('closes a purchase, frees its founder place and lets reception charge', async () => {
    const purchase = await studio.begin('Se cierra');
    const receiptId = await studio.upload(purchase);
    const { clientId } = purchase.client;

    await studio
      .purchases(studio.later(hour))
      .close(purchase.purchaseIntentId, studio.assistant);

    await expect(
      studio.prisma.purchaseIntent.findUniqueOrThrow({
        where: { id: purchase.purchaseIntentId },
      }),
    ).resolves.toMatchObject({
      state: 'EXPIRED',
      expiredAt: studio.later(hour),
    });
    await expect(
      studio.prisma.founderMembership.count({
        where: { clientId, deletedAt: null },
      }),
    ).resolves.toBe(0);
    await expect(
      studio.prisma.imageAsset.findUniqueOrThrow({ where: { id: receiptId } }),
    ).resolves.toMatchObject({ deletionDueAt: studio.later(hour) });
    await expect(studio.namesAt(studio.later(2 * hour))).resolves.toEqual([]);
    await expect(
      studio.sellForCash(clientId, studio.later(2 * hour)),
    ).resolves.toMatchObject({ discountReason: 'founder' });
  });

  it('closes once: a second time changes nothing and leaves one record', async () => {
    const purchase = await studio.begin('Dos veces');

    await studio
      .purchases(studio.later(hour))
      .close(purchase.purchaseIntentId, studio.administrator);
    await studio
      .purchases(studio.later(2 * hour))
      .close(purchase.purchaseIntentId, studio.coordinator);

    await expect(
      studio.prisma.purchaseIntent.findUniqueOrThrow({
        where: { id: purchase.purchaseIntentId },
      }),
    ).resolves.toMatchObject({ expiredAt: studio.later(hour) });
    await expect(
      studio.prisma.auditRecord.findMany({
        where: { targetId: purchase.purchaseIntentId },
        select: { actionCode: true, actorAccountId: true, metadata: true },
      }),
    ).resolves.toEqual([
      {
        actionCode: 'purchase_intent.closed',
        actorAccountId: studio.administrator.accountId,
        metadata: {
          clientId: purchase.client.clientId,
          hadReceipt: false,
          founderPlaceReleased: true,
        },
      },
    ]);
  });

  it('never closes a purchase whose receipt is in review', async () => {
    const purchase = await studio.begin('En revisión');
    await studio.upload(purchase);
    await studio.send(purchase);

    await expect(
      studio
        .purchases(studio.later(hour))
        .close(purchase.purchaseIntentId, studio.administrator),
    ).rejects.toMatchObject({ code: 'purchase_intent_not_open' });
    await expect(
      studio.prisma.founderMembership.count({
        where: { clientId: purchase.client.clientId, deletedAt: null },
      }),
    ).resolves.toBe(1);
  });

  it('lets either the receipt or the closing win, never both', async () => {
    const purchase = await studio.begin('Al mismo tiempo');
    await studio.upload(purchase);

    const [sent, closed] = await Promise.allSettled([
      studio.send(purchase),
      studio.purchases().close(purchase.purchaseIntentId, studio.assistant),
    ]);

    expect([sent.status, closed.status].sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    const { state } = await studio.prisma.purchaseIntent.findUniqueOrThrow({
      where: { id: purchase.purchaseIntentId },
    });
    expect(state).toBe(sent.status === 'fulfilled' ? 'SUBMITTED' : 'EXPIRED');
    await expect(
      studio.prisma.payment.count({
        where: { purchaseIntentId: purchase.purchaseIntentId },
      }),
    ).resolves.toBe(sent.status === 'fulfilled' ? 1 : 0);
  });

  it('closes once when two people and the expiry job meet', async () => {
    const purchase = await studio.begin('Todos a la vez');
    const at = studio.later(day);

    await Promise.all([
      studio.purchases(at).close(purchase.purchaseIntentId, studio.assistant),
      studio
        .purchases(at)
        .close(purchase.purchaseIntentId, studio.administrator),
      studio.world.commands(at).expirePurchaseIntents(),
    ]);

    await expect(
      studio.prisma.auditRecord.count({
        where: { targetId: purchase.purchaseIntentId },
      }),
    ).resolves.toBeLessThanOrEqual(1);
    await expect(
      studio.prisma.purchaseIntent.findUniqueOrThrow({
        where: { id: purchase.purchaseIntentId },
      }),
    ).resolves.toMatchObject({ state: 'EXPIRED', expiredAt: at });
  });

  it('is no closing by hand once the deadline is over', async () => {
    const purchase = await studio.begin('Pasó la hora');
    const at = studio.later(day + 60_000);

    await studio
      .purchases(at)
      .close(purchase.purchaseIntentId, studio.administrator);

    await expect(
      studio.prisma.purchaseIntent.findUniqueOrThrow({
        where: { id: purchase.purchaseIntentId },
      }),
    ).resolves.toMatchObject({ state: 'EXPIRED', expiredAt: at });
    await expect(
      studio.prisma.auditRecord.count({
        where: { targetId: purchase.purchaseIntentId },
      }),
    ).resolves.toBe(0);
    await expect(studio.namesAt(at)).resolves.toEqual(['Pasó la hora']);
  });

  it('does not free a founder place a later sale took over', async () => {
    const purchase = await studio.begin('Venció y volvió');
    const { clientId } = purchase.client;
    await studio.world.commands(studio.later(day)).expirePurchaseIntents();
    const second = await studio.world
      .commands(studio.later(day + hour))
      .createPurchaseIntent({ planId: plan.id }, purchase.client, randomUUID());

    await studio
      .purchases(studio.later(day + 2 * hour))
      .close(purchase.purchaseIntentId, studio.administrator);

    await expect(
      studio.prisma.founderMembership.findFirstOrThrow({
        where: { clientId, deletedAt: null },
      }),
    ).resolves.toMatchObject({ purchaseIntentId: second.id });
  });

  it('refuses to close for a Client, a Trainer, or an unknown purchase', async () => {
    const purchase = await studio.begin('Ajena');
    const trainer = {
      ...studio.administrator,
      identity: { ...studio.administrator.identity, role: 'trainer' },
    } as AuthenticatedPrincipal;

    await denied(studio.purchases().close(purchase.purchaseIntentId, trainer));
    await denied(
      studio.purchases().close(purchase.purchaseIntentId, purchase.client),
    );
    await expect(
      studio.purchases().close(randomUUID(), studio.administrator),
    ).rejects.toMatchObject({ code: 'purchase_intent_not_found' });
  });
});
