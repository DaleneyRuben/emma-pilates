import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../src/generated/prisma/client';
import { priceFounderPlanList } from '../../src/booking/payments/founder-plan-quote';
import { createQrHolds } from '../../src/booking/payments/qr-hold/qr-hold';
import { createPrismaUnfinishedPurchases } from '../../src/booking/payments/unfinished-purchases/prisma-unfinished-purchases';
import { readCurrentStudioSettings } from '../../src/booking/studio-settings/prisma-studio-settings';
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

let now = firstDay;
const later = (milliseconds: number) => new Date(now.getTime() + milliseconds);

// Owner, 2026-12-23: with «Elegir otro plan» she closes her own purchase and
// keeps her discounted place until the deadline of the first one; the new
// purchase has its own 24 hours.
describe('A Client who changes her open purchase (PostgreSQL)', () => {
  let world: PaymentWorld;
  let prisma: PrismaClient;
  let assistant: AuthenticatedPrincipal;
  let otherPlanId: string;

  const buy = (client: AuthenticatedPrincipal, at: Date, planId = plan.id) =>
    world.commands(at).createPurchaseIntent({ planId }, client, randomUUID());
  const closeOwn = (
    purchaseIntentId: string,
    principal: AuthenticatedPrincipal,
    at: Date,
  ) =>
    createPrismaUnfinishedPurchases(prisma, { now: () => at }).closeOwn(
      purchaseIntentId,
      principal,
    );
  const placesOf = (clientId: string) =>
    prisma.founderMembership.findMany({
      where: { clientId, deletedAt: null },
      select: { status: true, purchaseIntentId: true },
    });
  /** Leaves this many discounted places for everybody. */
  const onlyPlaces = async (places: number) => {
    const current = await readCurrentStudioSettings(prisma);
    await prisma.studioSettingsVersion.create({
      data: {
        ...current,
        version: current.version + 1,
        founderPlaces: places,
        openingDate: new Date('2020-01-01'),
        createdByAccountId: assistant.accountId,
      },
    });
  };

  beforeAll(async () => {
    world = await startPaymentWorld();
    prisma = world.prisma;
    assistant = await world.staffPrincipal('camila.rojas@example.com');
    const other = await prisma.plan.findFirstOrThrow({
      where: {
        id: { not: plan.id },
        hiddenAt: null,
        classAllowance: { gt: 1 },
        priceCentavos: { gt: 0 },
      },
    });
    otherPlanId = other.id;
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

  it('takes her place along, and gives the new purchase its own 24 hours', async () => {
    const client = await world.newClient('Cambia de plan');
    const first = await buy(client, now);
    await closeOwn(first.id, client, later(10 * hour));

    await expect(placesOf(client.clientId)).resolves.toEqual([
      { status: 'RESERVED', purchaseIntentId: first.id },
    ]);
    const second = await buy(client, later(16 * hour), otherPlanId);
    expect(second).toMatchObject({ discountReason: 'founder' });
    expect(new Date(second.expiresAt)).toEqual(later(40 * hour));

    // Again before the first deadline: the same place, and 24 hours more.
    await closeOwn(second.id, client, later(20 * hour));
    const third = await buy(client, later(23 * hour));
    expect(third).toMatchObject({ discountReason: 'founder' });
    expect(new Date(third.expiresAt)).toEqual(later(47 * hour));
    await expect(placesOf(client.clientId)).resolves.toEqual([
      { status: 'RESERVED', purchaseIntentId: third.id },
    ]);
  });

  it('ends the place kept after a second change at the first deadline', async () => {
    await onlyPlaces(1);
    const [client, other] = [
      await world.newClient('Cambia dos veces'),
      await world.newClient('Quiere el lugar'),
    ];
    const first = await buy(client, now);
    await closeOwn(first.id, client, later(10 * hour));
    const second = await buy(client, later(16 * hour), otherPlanId);
    await closeOwn(second.id, client, later(20 * hour));

    await expect(buy(other, later(23 * hour))).resolves.toMatchObject({
      discountReason: null,
    });
    await expect(buy(client, later(day))).resolves.toMatchObject({
      discountReason: 'founder',
      expiresAt: later(2 * day),
    });
    await onlyPlaces(40);
  });

  it('frees her place when she changes again after the first deadline', async () => {
    await onlyPlaces(1);
    const [client, other] = [
      await world.newClient('Cambia tarde'),
      await world.newClient('Llega a tiempo'),
    ];
    const first = await buy(client, now);
    await closeOwn(first.id, client, later(10 * hour));
    const second = await buy(client, later(16 * hour), otherPlanId);
    // Until she closes it, the second purchase holds the place.
    await expect(placesOf(client.clientId)).resolves.toHaveLength(1);
    await closeOwn(second.id, client, later(30 * hour));

    await expect(placesOf(client.clientId)).resolves.toEqual([]);
    await expect(buy(other, later(31 * hour))).resolves.toMatchObject({
      discountReason: 'founder',
    });
    await expect(buy(client, later(32 * hour))).resolves.toMatchObject({
      discountReason: null,
    });
    await onlyPlaces(40);
  });

  it('counts from her purchase when the desk QR had taken the place', async () => {
    const client = await world.newClient('QR y luego la app');
    await createQrHolds(prisma, { now: () => now }).show(
      { clientId: client.clientId, planId: plan.id },
      assistant,
    );
    const first = await buy(client, later(10 * 60_000));
    await closeOwn(first.id, client, later(day + 5 * 60_000));

    await expect(placesOf(client.clientId)).resolves.toEqual([
      { status: 'RESERVED', purchaseIntentId: first.id },
    ]);
  });

  it('counts the kept place as taken, and frees it at the first deadline', async () => {
    await onlyPlaces(1);
    const [first, second] = [
      await world.newClient('Se guarda'),
      await world.newClient('Espera'),
    ];
    const intent = await buy(first, now);
    await closeOwn(intent.id, first, later(hour));

    const priceFor = async (clientId: string, at: Date) => {
      const [priced] = await prisma.$transaction((transaction) =>
        priceFounderPlanList(
          transaction,
          clientId,
          [{ classAllowance: 8, priceCentavos: 56_000 }],
          at,
        ),
      );
      return priced?.priceCentavos;
    };
    await expect(priceFor(first.clientId, later(2 * hour))).resolves.toBe(
      47_600,
    );
    await expect(priceFor(second.clientId, later(2 * hour))).resolves.toBe(
      56_000,
    );
    const outside = await buy(second, later(2 * hour));
    expect(outside).toMatchObject({ discountReason: null });
    await closeOwn(outside.id, second, later(3 * hour));

    await expect(priceFor(second.clientId, later(day))).resolves.toBe(47_600);
    const free = await buy(second, later(day));
    expect(free).toMatchObject({ discountReason: 'founder' });
    expect(new Date(free.expiresAt)).toEqual(later(2 * day));
    await expect(placesOf(first.clientId)).resolves.toEqual([]);
    await onlyPlaces(40);
  });

  it('gives 24 new hours to who holds no discounted place', async () => {
    await onlyPlaces(0);
    const client = await world.newClient('Precio completo');
    const first = await buy(client, now);
    await closeOwn(first.id, client, later(hour));
    const second = await buy(client, later(2 * hour));

    expect(new Date(second.expiresAt)).toEqual(later(day + 2 * hour));
    await onlyPlaces(40);
  });

  it('lets reception charge her with the place she kept', async () => {
    const client = await world.newClient('Paga en el estudio');
    const first = await buy(client, now);
    await closeOwn(first.id, client, later(hour));

    await expect(
      world.commands(later(2 * hour)).recordCashPayment(
        {
          clientId: client.clientId,
          planId: plan.id,
          branchId: fixtures.branches.find((b) => b.name.includes('Centro'))!
            .id,
        },
        assistant,
        randomUUID(),
      ),
    ).resolves.toMatchObject({ discountReason: 'founder' });
    await expect(placesOf(client.clientId)).resolves.toEqual([
      { status: 'ACTIVE', purchaseIntentId: null },
    ]);
  });

  it('does not make her a founder for a single class bought meanwhile', async () => {
    const client = await world.newClient('Clase suelta con lugar');
    const single = await prisma.plan.create({
      data: {
        name: `Clase suelta ${randomUUID()}`,
        durationDays: 30,
        classAllowance: 1,
        priceCentavos: 8_000,
        displayOrder: 0,
      },
      select: { id: true },
    });
    const first = await buy(client, now);
    await closeOwn(first.id, client, later(hour));
    const receipt = await world.readyReceipt(assistant.accountId);
    const { id: paymentId } = await world
      .commands(later(2 * hour))
      .recordFrontDeskTransfer(
        {
          clientId: client.clientId,
          planId: single.id,
          branchId: fixtures.branches.find((b) => b.name.includes('Centro'))!
            .id,
          imageAssetId: receipt.id,
        },
        assistant,
        randomUUID(),
      );
    await world
      .commands(later(3 * hour))
      .confirmTransfer(
        { paymentId },
        await world.staffPrincipal('paola.mendoza@example.com'),
      );

    // Still kept for the Plan she chooses before the first deadline.
    await expect(placesOf(client.clientId)).resolves.toEqual([
      { status: 'RESERVED', purchaseIntentId: first.id },
    ]);
    await expect(
      buy(client, later(4 * hour), otherPlanId),
    ).resolves.toMatchObject({ discountReason: 'founder' });
  });

  it('shows the QR until the end of the place she kept', async () => {
    const client = await world.newClient('QR con lugar');
    const first = await buy(client, now);
    await closeOwn(first.id, client, later(hour));

    await expect(
      createQrHolds(prisma, { now: () => later(2 * hour) }).show(
        { clientId: client.clientId, planId: plan.id },
        assistant,
      ),
    ).resolves.toMatchObject({ heldUntil: later(day) });
    await expect(placesOf(client.clientId)).resolves.toEqual([
      { status: 'RESERVED', purchaseIntentId: first.id },
    ]);
  });

  it('holds a new place for the QR when her purchase just ran out', async () => {
    const client = await world.newClient('QR vencida');
    await buy(client, now);
    const at = later(day + 60_000);

    // The expiry job has not run yet.
    await expect(
      createQrHolds(prisma, { now: () => at }).show(
        { clientId: client.clientId, planId: plan.id },
        assistant,
      ),
    ).resolves.toMatchObject({
      amountDueCentavos: 47_600,
      heldUntil: new Date(at.getTime() + 15 * 60_000),
    });
    await world.commands(at).expirePurchaseIntents();
    await expect(placesOf(client.clientId)).resolves.toEqual([
      { status: 'RESERVED', purchaseIntentId: null },
    ]);
  });

  it('closes only her own purchase, once, and never one already sent', async () => {
    const client = await world.newClient('Dueña');
    const stranger = await world.newClient('Ajena');
    const first = await buy(client, now);

    await expect(
      closeOwn(first.id, stranger, later(hour)),
    ).rejects.toMatchObject({ code: 'purchase_intent_not_found' });
    await expect(closeOwn(first.id, assistant, later(hour))).rejects.toThrow();
    await closeOwn(first.id, client, later(hour));
    await closeOwn(first.id, client, later(2 * hour));
    await expect(
      prisma.auditRecord.findMany({
        where: { targetId: first.id },
        select: { actionCode: true, metadata: true },
      }),
    ).resolves.toEqual([
      {
        actionCode: 'purchase_intent.closed',
        metadata: {
          clientId: client.clientId,
          hadReceipt: false,
          founderPlaceReleased: false,
        },
      },
    ]);

    const sent = await buy(client, later(3 * hour));
    const receipt = await world.readyReceipt(client.accountId);
    await world
      .commands(later(3 * hour))
      .attachReceipt(
        { purchaseIntentId: sent.id, imageAssetId: receipt.id },
        client,
        randomUUID(),
      );
    await world
      .commands(later(3 * hour))
      .submitTransfer({ purchaseIntentId: sent.id }, client, randomUUID());
    await expect(
      closeOwn(sent.id, client, later(4 * hour)),
    ).rejects.toMatchObject({ code: 'purchase_intent_not_open' });
    // The app opens this payment, not «Se terminó el plazo», for that purchase.
    await expect(
      world.commands(later(4 * hour)).readCurrentPayment(client),
    ).resolves.toMatchObject({ purchaseIntentId: sent.id, state: 'pending' });
  });
});
