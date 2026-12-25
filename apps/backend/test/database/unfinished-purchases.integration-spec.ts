import { randomUUID } from 'node:crypto';
import { createPrismaCourtesyAccess } from '../../src/booking/payments/prisma-courtesy-access';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { boliviaDate } from '../../src/time/bolivia-time';
import { hour, plan } from './payment-lifecycle-test-support';
import {
  day,
  denied,
  startUnfinishedPurchaseWorld,
  type UnfinishedPurchaseWorld,
} from './unfinished-purchases-test-support';

// «Compras sin terminar»: who chose a Plan in the app and did not send her
// receipt.
describe('Unfinished purchases (PostgreSQL)', () => {
  let studio: UnfinishedPurchaseWorld;

  beforeAll(async () => {
    studio = await startUnfinishedPurchaseWorld();
  });
  beforeEach(() => studio.nextSpec());
  afterAll(async () => {
    await studio?.stop();
  });

  it('lists who uploaded the photo first, then who did not', async () => {
    const without = await studio.begin('Gilian Torres');
    const withPhoto = await studio.begin('Brenda Aliaga', studio.later(hour));
    await studio.upload(withPhoto, studio.later(hour));

    const list = await studio
      .purchases(studio.later(2 * hour))
      .list(studio.administrator);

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
        expiresAt: studio.later(25 * hour),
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
    await studio.begin('Paola Rivero');

    const [item] = (
      await studio.purchases(studio.later(day)).list(studio.administrator)
    ).items;

    expect(item).toMatchObject({ open: false, contactable: true });
  });

  it('keeps an expired purchase three days, whether or not the job ran', async () => {
    await studio.begin('Jimena Soria');

    await expect(studio.namesAt(studio.later(day + hour))).resolves.toEqual([
      'Jimena Soria',
    ]);
    await studio.world
      .commands(studio.later(day + hour))
      .expirePurchaseIntents();
    await expect(studio.namesAt(studio.later(4 * day - hour))).resolves.toEqual(
      ['Jimena Soria'],
    );
    await expect(studio.namesAt(studio.later(4 * day))).resolves.toEqual([]);
  });

  it('drops her once she sends the receipt', async () => {
    const purchase = await studio.begin('Ya envió');
    await studio.upload(purchase);
    await studio.send(purchase);

    await expect(studio.namesAt(studio.later(hour))).resolves.toEqual([]);
  });

  it('shows only her newest purchase', async () => {
    const first = await studio.begin('Volvió a empezar');
    await studio.world.commands(studio.later(day)).expirePurchaseIntents();
    const second = await studio.world
      .commands(studio.later(day + hour))
      .createPurchaseIntent({ planId: plan.id }, first.client, randomUUID());

    const list = await studio
      .purchases(studio.later(day + 2 * hour))
      .list(studio.administrator);

    expect(list.items.map((item) => item.purchaseIntentId)).toEqual([
      second.id,
    ]);
  });

  it('drops her once reception charged her for a Plan', async () => {
    const purchase = await studio.begin('Pagó en el estudio');
    await studio.world.commands(studio.later(day)).expirePurchaseIntents();
    await studio.sellForCash(
      purchase.client.clientId,
      studio.later(day + hour),
    );

    await expect(studio.namesAt(studio.later(day + 2 * hour))).resolves.toEqual(
      [],
    );
  });

  // Audit finding 4-32: Courtesy Access charges her nothing.
  it('keeps her after Courtesy Access', async () => {
    const purchase = await studio.begin('Con cortesía');
    await studio.world.commands(studio.later(day)).expirePurchaseIntents();
    await createPrismaCourtesyAccess(studio.world.prisma, {
      now: () => studio.later(day + hour),
    }).grant(
      {
        clientId: purchase.client.clientId,
        endsOn: boliviaDate(studio.later(9 * day)),
      },
      studio.administrator,
      randomUUID(),
    );

    await expect(studio.namesAt(studio.later(day + 2 * hour))).resolves.toEqual(
      ['Con cortesía'],
    );
  });

  it('lists her again once that sale is voided', async () => {
    const purchase = await studio.begin('Cobro anulado');
    await studio.world.commands(studio.later(day)).expirePurchaseIntents();
    const sale = await studio.sellForCash(
      purchase.client.clientId,
      studio.later(day + hour),
    );
    await createPrismaVoidPayment(studio.prisma).voidPayment({
      paymentId: sale.id,
      reason: 'Error',
      actor: {
        accountId: studio.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now: studio.later(day + 2 * hour),
    });

    await expect(studio.namesAt(studio.later(day + 3 * hour))).resolves.toEqual(
      ['Cobro anulado'],
    );
  });

  it('leaves out who is paused for her health', async () => {
    const client = await studio.world.newClient('En pausa');
    await studio.sellForCash(client.clientId, studio.later(0));
    const { id: subscriptionId } =
      await studio.prisma.subscription.findFirstOrThrow({
        where: { clientId: client.clientId },
      });
    await studio.world
      .commands(studio.later(hour))
      .createPurchaseIntent({ planId: plan.id }, client, randomUUID());
    await studio.prisma.healthPause.create({
      data: {
        clientId: client.clientId,
        subscriptionId,
        startsOn: boliviaDate(studio.later(0)),
        endsOn: boliviaDate(studio.later(2 * day)),
        requestKey: randomUUID(),
        grantedByAccountId: studio.administrator.accountId,
        createdAt: studio.later(0),
      },
    });

    await expect(studio.namesAt(studio.later(2 * hour))).resolves.toEqual([]);
    await expect(studio.namesAt(studio.later(3 * day + hour))).resolves.toEqual(
      ['En pausa'],
    );
  });

  it('leaves out who closed her account', async () => {
    const { client } = await studio.begin('Cerró su cuenta');
    await studio.prisma.client.update({
      where: { id: client.clientId },
      data: { deletedAt: studio.later(hour) },
    });

    await expect(studio.namesAt(studio.later(2 * hour))).resolves.toEqual([]);
  });

  // Owner, 2026-12-23: the price of a Plan is public, so she sees it too.
  it('sends the Coordinator what the Administrator reads', async () => {
    await studio.begin('Con monto');

    const list = await studio.purchases().list(studio.coordinator);

    expect(list).toEqual(await studio.purchases().list(studio.administrator));
    expect(list.items[0]?.amountDueCentavos).toBeGreaterThan(0);
  });

  it('is only for the Administrator and the Coordinator', async () => {
    const purchase = await studio.begin('Privada');

    await denied(studio.purchases().list(studio.assistant));
    await denied(studio.purchases().list(purchase.client));
  });

  it('tells reception about the open purchase that stops a sale', async () => {
    const purchase = await studio.begin('En el mostrador');
    const { clientId } = purchase.client;

    await expect(
      studio.purchases().findOpenOf(clientId, studio.assistant),
    ).resolves.toMatchObject({
      purchaseIntentId: purchase.purchaseIntentId,
      hasReceipt: false,
      holdsFounderPlace: true,
    });
    await expect(
      studio
        .purchases(studio.later(day))
        .findOpenOf(clientId, studio.assistant),
    ).resolves.toBeNull();
    await denied(studio.purchases().findOpenOf(clientId, purchase.client));
  });

  it('drops her once someone marks her as contacted, and records who', async () => {
    const purchase = await studio.begin('Contactada');
    await studio.upload(purchase);
    const id = purchase.purchaseIntentId;

    await studio
      .purchases(studio.later(hour))
      .markContacted(id, studio.coordinator);
    await studio
      .purchases(studio.later(2 * hour))
      .markContacted(id, studio.administrator);

    await expect(studio.namesAt(studio.later(3 * hour))).resolves.toEqual([]);
    await expect(
      studio.prisma.purchaseIntent.findUniqueOrThrow({ where: { id } }),
    ).resolves.toMatchObject({
      state: 'OPEN',
      contactedAt: studio.later(hour),
      contactedByAccountId: studio.coordinator.accountId,
    });
    await expect(
      studio.prisma.auditRecord.findMany({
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
      studio
        .purchases(studio.later(3 * hour))
        .findOpenOf(purchase.client.clientId, studio.assistant),
    ).resolves.toMatchObject({ purchaseIntentId: id });
  });

  it('lists her again when the mark is undone, and records who', async () => {
    const purchase = await studio.begin('Sin querer');
    const { purchaseIntentId } = purchase;
    const desk = studio.purchases(studio.later(hour));
    await desk.markContacted(purchaseIntentId, studio.administrator);
    await desk.undoContacted(purchaseIntentId, studio.coordinator);
    // Nothing is left to undo.
    await desk.undoContacted(purchaseIntentId, studio.coordinator);

    await expect(studio.namesAt(studio.later(2 * hour))).resolves.toEqual([
      'Sin querer',
    ]);
    await expect(
      studio.prisma.purchaseIntent.findUniqueOrThrow({
        where: { id: purchaseIntentId },
      }),
    ).resolves.toMatchObject({
      contactedAt: null,
      contactedByAccountId: null,
    });
    await expect(
      studio.prisma.auditRecord.findMany({
        where: { targetId: purchaseIntentId },
        orderBy: { actionCode: 'asc' },
        select: { actionCode: true },
      }),
    ).resolves.toEqual([
      { actionCode: 'purchase_intent.contact_undone' },
      { actionCode: 'purchase_intent.contacted' },
    ]);
    await denied(desk.undoContacted(purchaseIntentId, studio.assistant));
    await expect(
      desk.undoContacted(randomUUID(), studio.administrator),
    ).rejects.toMatchObject({ code: 'purchase_intent_not_found' });
  });

  it('marks an expired purchase, but not one already sent', async () => {
    const expired = await studio.begin('Venció');
    await studio.world.commands(studio.later(day)).expirePurchaseIntents();
    await studio
      .purchases(studio.later(day + hour))
      .markContacted(expired.purchaseIntentId, studio.administrator);
    await expect(studio.namesAt(studio.later(day + hour))).resolves.toEqual([]);

    const sent = await studio.begin('Ya la envió');
    await studio.upload(sent);
    await studio.send(sent);
    await expect(
      studio
        .purchases()
        .markContacted(sent.purchaseIntentId, studio.administrator),
    ).rejects.toMatchObject({ code: 'purchase_intent_not_open' });
  });

  it('lets only the Administrator and the Coordinator mark her', async () => {
    const purchase = await studio.begin('Sin permiso');
    const id = purchase.purchaseIntentId;

    await denied(studio.purchases().markContacted(id, studio.assistant));
    await denied(studio.purchases().markContacted(id, purchase.client));
    await expect(
      studio.purchases().markContacted(randomUUID(), studio.administrator),
    ).rejects.toMatchObject({ code: 'purchase_intent_not_found' });
  });
});
