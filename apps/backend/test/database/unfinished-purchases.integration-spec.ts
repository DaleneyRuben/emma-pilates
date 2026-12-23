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
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const day = 24 * hour;

// Every spec gets ten days of its own, so it starts from an empty list.
let now = firstDay;
const later = (milliseconds: number) => new Date(now.getTime() + milliseconds);

const denied = async (work: Promise<unknown>) => {
  await expect(work).rejects.toMatchObject({
    code: 'administration_access_denied',
  });
};

// «Compras sin terminar»: who chose a Plan in the app and did not send her
// receipt.
describe('Unfinished purchases (PostgreSQL)', () => {
  let world: PaymentWorld;
  let prisma: PrismaClient;
  let administrator: AuthenticatedPrincipal;
  let coordinator: AuthenticatedPrincipal;
  let assistant: AuthenticatedPrincipal;

  const purchases = (at: Date = now) =>
    createPrismaUnfinishedPurchases(prisma, { now: () => at });

  const begin = async (name: string, at: Date = now) => {
    const client = await world.newClient(name);
    const intent = await world
      .commands(at)
      .createPurchaseIntent({ planId: plan.id }, client, randomUUID());
    return { client, purchaseIntentId: intent.id };
  };

  const upload = async (
    purchase: Awaited<ReturnType<typeof begin>>,
    at: Date = now,
  ) => {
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

  const namesAt = async (at: Date) =>
    (await purchases(at).list(administrator)).items.map((item) => item.name);

  beforeAll(async () => {
    world = await startPaymentWorld();
    prisma = world.prisma;
    administrator = await world.staffPrincipal('paola.mendoza@example.com');
    assistant = await world.staffPrincipal('camila.rojas@example.com');
    coordinator = {
      ...administrator,
      identity: { ...administrator.identity, role: 'coordinator' },
    } as AuthenticatedPrincipal;
  });

  beforeEach(async () => {
    now = later(10 * day);
    await prisma.founderMembership.updateMany({
      where: { deletedAt: null },
      data: { deletedAt: now },
    });
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('lists who uploaded the photo first, then who did not', async () => {
    const without = await begin('Gilian Torres');
    const withPhoto = await begin('Brenda Aliaga', later(hour));
    await upload(withPhoto, later(hour));

    const list = await purchases(later(2 * hour)).list(administrator);

    expect(list.items).toEqual([
      {
        purchaseIntentId: withPhoto.purchaseIntentId,
        clientId: withPhoto.client.clientId,
        name: 'Brenda Aliaga',
        photo: null,
        phone: null,
        classAllowance: plan.classAllowance,
        amountDueCentavos: expect.any(Number) as number,
        hasReceipt: true,
        expiresAt: later(25 * hour),
        open: true,
        contactable: true,
        holdsFounderPlace: true,
      },
      expect.objectContaining({
        purchaseIntentId: without.purchaseIntentId,
        hasReceipt: false,
        open: true,
        contactable: false,
      }),
    ]);
    expect(list.totalItems).toBe(2);
  });

  it('may be written to without a photo only once her purchase expired', async () => {
    await begin('Paola Rivero');

    const [item] = (await purchases(later(day)).list(administrator)).items;

    expect(item).toMatchObject({ open: false, contactable: true });
  });

  it('keeps an expired purchase three days, whether or not the job ran', async () => {
    await begin('Jimena Soria');

    await expect(namesAt(later(day + hour))).resolves.toEqual(['Jimena Soria']);
    await world.commands(later(day + hour)).expirePurchaseIntents();
    await expect(namesAt(later(4 * day - hour))).resolves.toEqual([
      'Jimena Soria',
    ]);
    await expect(namesAt(later(4 * day))).resolves.toEqual([]);
  });

  it('drops her once she sends the receipt', async () => {
    const purchase = await begin('Ya envió');
    await upload(purchase);
    await world
      .commands(now)
      .submitTransfer(
        { purchaseIntentId: purchase.purchaseIntentId },
        purchase.client,
        randomUUID(),
      );

    await expect(namesAt(later(hour))).resolves.toEqual([]);
  });

  it('shows only her newest purchase', async () => {
    const first = await begin('Volvió a empezar');
    await world.commands(later(day)).expirePurchaseIntents();
    const second = await world
      .commands(later(day + hour))
      .createPurchaseIntent({ planId: plan.id }, first.client, randomUUID());

    const list = await purchases(later(day + 2 * hour)).list(administrator);

    expect(list.items.map((item) => item.purchaseIntentId)).toEqual([
      second.id,
    ]);
  });

  it('drops her once reception charged her for a Plan', async () => {
    const purchase = await begin('Pagó en el estudio');
    await world.commands(later(day)).expirePurchaseIntents();
    await world.commands(later(day + hour)).recordCashPayment(
      {
        clientId: purchase.client.clientId,
        planId: plan.id,
        branchId: fixtures.branches.find((b) => b.name.includes('Centro'))!.id,
      },
      assistant,
      randomUUID(),
    );

    await expect(namesAt(later(day + 2 * hour))).resolves.toEqual([]);
  });

  // Owner, 2026-12-23: the price of a Plan is public, so she sees it too.
  it('sends the Coordinator what the Administrator reads', async () => {
    await begin('Con monto');

    const list = await purchases().list(coordinator);

    expect(list).toEqual(await purchases().list(administrator));
    expect(list.items[0]?.amountDueCentavos).toBeGreaterThan(0);
  });

  it('is only for the Administrator and the Coordinator', async () => {
    const purchase = await begin('Privada');

    await denied(purchases().list(assistant));
    await denied(purchases().list(purchase.client));
  });

  it('tells reception about the open purchase that stops a sale', async () => {
    const purchase = await begin('En el mostrador');
    const { clientId } = purchase.client;

    await expect(
      purchases().findOpenOf(clientId, assistant),
    ).resolves.toMatchObject({
      purchaseIntentId: purchase.purchaseIntentId,
      hasReceipt: false,
      holdsFounderPlace: true,
    });
    await expect(
      purchases(later(day)).findOpenOf(clientId, assistant),
    ).resolves.toBeNull();
    await denied(purchases().findOpenOf(clientId, purchase.client));
  });

  it('drops her once someone marks her as contacted, and records who', async () => {
    const purchase = await begin('Contactada');
    await upload(purchase);
    const id = purchase.purchaseIntentId;

    await purchases(later(hour)).markContacted(id, coordinator);
    await purchases(later(2 * hour)).markContacted(id, administrator);

    await expect(namesAt(later(3 * hour))).resolves.toEqual([]);
    await expect(
      prisma.purchaseIntent.findUniqueOrThrow({ where: { id } }),
    ).resolves.toMatchObject({
      state: 'OPEN',
      contactedAt: later(hour),
      contactedByAccountId: coordinator.accountId,
    });
    await expect(
      prisma.auditRecord.findMany({
        where: { targetId: id },
        select: { actionCode: true, metadata: true },
      }),
    ).resolves.toEqual([
      {
        actionCode: 'purchase_intent.contacted',
        metadata: { clientId: purchase.client.clientId },
      },
    ]);
    // Reception still finds what stops the sale.
    await expect(
      purchases(later(3 * hour)).findOpenOf(
        purchase.client.clientId,
        assistant,
      ),
    ).resolves.toMatchObject({ purchaseIntentId: id });
  });

  it('marks an expired purchase, but not one already sent', async () => {
    const expired = await begin('Venció');
    await world.commands(later(day)).expirePurchaseIntents();
    await purchases(later(day + hour)).markContacted(
      expired.purchaseIntentId,
      administrator,
    );
    await expect(namesAt(later(day + hour))).resolves.toEqual([]);

    const sent = await begin('Ya la envió');
    await upload(sent);
    await world
      .commands(now)
      .submitTransfer(
        { purchaseIntentId: sent.purchaseIntentId },
        sent.client,
        randomUUID(),
      );
    await expect(
      purchases().markContacted(sent.purchaseIntentId, administrator),
    ).rejects.toMatchObject({ code: 'purchase_intent_not_open' });
  });

  it('lets only the Administrator and the Coordinator mark her', async () => {
    const purchase = await begin('Sin permiso');
    const id = purchase.purchaseIntentId;

    await denied(purchases().markContacted(id, assistant));
    await denied(purchases().markContacted(id, purchase.client));
    await expect(
      purchases().markContacted(randomUUID(), administrator),
    ).rejects.toMatchObject({ code: 'purchase_intent_not_found' });
  });

  it('closes a purchase, frees its founder place and lets reception charge', async () => {
    const purchase = await begin('Se cierra');
    const receiptId = await upload(purchase);
    const { clientId } = purchase.client;

    await purchases(later(hour)).close(purchase.purchaseIntentId, assistant);

    await expect(
      prisma.purchaseIntent.findUniqueOrThrow({
        where: { id: purchase.purchaseIntentId },
      }),
    ).resolves.toMatchObject({ state: 'EXPIRED', expiredAt: later(hour) });
    await expect(
      prisma.founderMembership.count({ where: { clientId, deletedAt: null } }),
    ).resolves.toBe(0);
    await expect(
      prisma.imageAsset.findUniqueOrThrow({ where: { id: receiptId } }),
    ).resolves.toMatchObject({ deletionDueAt: later(hour) });
    await expect(namesAt(later(2 * hour))).resolves.toEqual([]);
    await expect(
      world.commands(later(2 * hour)).recordCashPayment(
        {
          clientId,
          planId: plan.id,
          branchId: fixtures.branches.find((b) => b.name.includes('Centro'))!
            .id,
        },
        assistant,
        randomUUID(),
      ),
    ).resolves.toMatchObject({ discountReason: 'founder' });
  });

  it('closes once: a second time changes nothing and leaves one record', async () => {
    const purchase = await begin('Dos veces');

    await purchases(later(hour)).close(
      purchase.purchaseIntentId,
      administrator,
    );
    await purchases(later(2 * hour)).close(
      purchase.purchaseIntentId,
      coordinator,
    );

    await expect(
      prisma.purchaseIntent.findUniqueOrThrow({
        where: { id: purchase.purchaseIntentId },
      }),
    ).resolves.toMatchObject({ expiredAt: later(hour) });
    await expect(
      prisma.auditRecord.findMany({
        where: { targetId: purchase.purchaseIntentId },
        select: { actionCode: true, actorAccountId: true, metadata: true },
      }),
    ).resolves.toEqual([
      {
        actionCode: 'purchase_intent.closed',
        actorAccountId: administrator.accountId,
        metadata: {
          clientId: purchase.client.clientId,
          hadReceipt: false,
          founderPlaceReleased: true,
        },
      },
    ]);
  });

  it('never closes a purchase whose receipt is in review', async () => {
    const purchase = await begin('En revisión');
    await upload(purchase);
    await world
      .commands(now)
      .submitTransfer(
        { purchaseIntentId: purchase.purchaseIntentId },
        purchase.client,
        randomUUID(),
      );

    await expect(
      purchases(later(hour)).close(purchase.purchaseIntentId, administrator),
    ).rejects.toMatchObject({ code: 'purchase_intent_not_open' });
    await expect(
      prisma.founderMembership.count({
        where: { clientId: purchase.client.clientId, deletedAt: null },
      }),
    ).resolves.toBe(1);
  });

  it('lets either the receipt or the closing win, never both', async () => {
    const purchase = await begin('Al mismo tiempo');
    await upload(purchase);

    const [sent, closed] = await Promise.allSettled([
      world
        .commands(now)
        .submitTransfer(
          { purchaseIntentId: purchase.purchaseIntentId },
          purchase.client,
          randomUUID(),
        ),
      purchases().close(purchase.purchaseIntentId, assistant),
    ]);

    expect([sent.status, closed.status].sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    const { state } = await prisma.purchaseIntent.findUniqueOrThrow({
      where: { id: purchase.purchaseIntentId },
    });
    expect(state).toBe(sent.status === 'fulfilled' ? 'SUBMITTED' : 'EXPIRED');
    await expect(
      prisma.payment.count({
        where: { purchaseIntentId: purchase.purchaseIntentId },
      }),
    ).resolves.toBe(sent.status === 'fulfilled' ? 1 : 0);
  });

  it('closes once when two people and the expiry job meet', async () => {
    const purchase = await begin('Todos a la vez');
    const at = later(day);

    await Promise.all([
      purchases(at).close(purchase.purchaseIntentId, assistant),
      purchases(at).close(purchase.purchaseIntentId, administrator),
      world.commands(at).expirePurchaseIntents(),
    ]);

    await expect(
      prisma.auditRecord.count({
        where: { targetId: purchase.purchaseIntentId },
      }),
    ).resolves.toBeLessThanOrEqual(1);
    await expect(
      prisma.purchaseIntent.findUniqueOrThrow({
        where: { id: purchase.purchaseIntentId },
      }),
    ).resolves.toMatchObject({ state: 'EXPIRED', expiredAt: at });
  });

  it('does not free a founder place a later sale took over', async () => {
    const purchase = await begin('Venció y volvió');
    const { clientId } = purchase.client;
    await world.commands(later(day)).expirePurchaseIntents();
    const second = await world
      .commands(later(day + hour))
      .createPurchaseIntent({ planId: plan.id }, purchase.client, randomUUID());

    await purchases(later(day + 2 * hour)).close(
      purchase.purchaseIntentId,
      administrator,
    );

    await expect(
      prisma.founderMembership.findFirstOrThrow({
        where: { clientId, deletedAt: null },
      }),
    ).resolves.toMatchObject({ purchaseIntentId: second.id });
  });

  it('refuses to close for a Client, a Trainer, or an unknown purchase', async () => {
    const purchase = await begin('Ajena');
    const trainer = {
      ...administrator,
      identity: { ...administrator.identity, role: 'trainer' },
    } as AuthenticatedPrincipal;

    await denied(purchases().close(purchase.purchaseIntentId, trainer));
    await denied(purchases().close(purchase.purchaseIntentId, purchase.client));
    await expect(
      purchases().close(randomUUID(), administrator),
    ).rejects.toMatchObject({ code: 'purchase_intent_not_found' });
  });
});
