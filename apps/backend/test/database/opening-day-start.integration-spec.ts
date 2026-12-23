import { randomUUID } from 'node:crypto';
import { createPrismaCourtesyAccess } from '../../src/booking/payments/prisma-courtesy-access';
import { readCurrentStudioSettings } from '../../src/booking/studio-settings/prisma-studio-settings';
import {
  codeOf,
  fixtures,
  now,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const today = '2026-09-21';
const opening = '2026-10-12';
const centro = fixtures.branches.find((branch) => branch.name === 'Centro')!;
const civil = (date: Date) => date.toISOString().slice(0, 10);

// Owner, 2026-12-23 (booking ADR-0018): a Plan sold in the presale starts the
// day the studio opens, or a day of her choice in the 14 after it.
describe('the start of a Plan sold before the studio opens', () => {
  let world: PaymentWorld;

  beforeAll(async () => {
    world = await startPaymentWorld();
    const author = await world.staffPrincipal('paola.mendoza@example.com');
    const current = await readCurrentStudioSettings(world.prisma);
    await world.prisma.studioSettingsVersion.create({
      data: {
        ...current,
        version: current.version + 1,
        openingDate: new Date(`${opening}T00:00:00.000Z`),
        createdByAccountId: author.accountId,
      },
    });
  });

  afterAll(async () => {
    await world?.stop();
  });

  const noticeOf = (accountId: string) =>
    world.prisma.notification
      .findFirstOrThrow({ where: { accountId, type: 'payment_confirmed' } })
      .then(({ message }) => message);

  const cash = async (clientId: string, startsOn?: string) =>
    world.commands().recordCashPayment(
      {
        clientId,
        planId: plan.id,
        branchId: centro.id,
        ...(startsOn === undefined ? {} : { startsOn }),
      },
      await world.staffPrincipal('camila.rojas@example.com'),
      randomUUID(),
    );

  it('is the Opening Date for an older app that sends today, in her app and at the desk', async () => {
    const buyer = await world.newClient('Compra en preventa');
    const inCash = await world.newClient('Efectivo en preventa');
    const byQr = await world.newClient('QR en preventa');
    const assistant = await world.staffPrincipal('camila.rojas@example.com');
    const receipt = await world.readyReceipt(assistant.accountId);

    await expect(
      world
        .commands()
        .createPurchaseIntent(
          { planId: plan.id, startsOn: today },
          buyer,
          randomUUID(),
        ),
    ).resolves.toMatchObject({ startsOn: opening });
    await expect(cash(inCash.clientId, today)).resolves.toMatchObject({
      startsOn: opening,
    });
    await expect(
      world.commands().recordFrontDeskTransfer(
        {
          clientId: byQr.clientId,
          planId: plan.id,
          branchId: centro.id,
          imageAssetId: receipt.id,
        },
        assistant,
        randomUUID(),
      ),
    ).resolves.toMatchObject({ startsOn: opening });
    const subscription = await world.prisma.subscription.findFirstOrThrow({
      where: { clientId: inCash.clientId },
    });
    expect([civil(subscription.startsOn), civil(subscription.endsOn)]).toEqual([
      opening,
      '2026-11-10',
    ]);
    // Owner, 2026-12-23: the notice says the day, since she cannot use it yet.
    await expect(noticeOf(inCash.accountId)).resolves.toBe(
      'Tu plan empieza el lun 12 oct.',
    );
  });

  it('may be up to 14 days after the opening, and no later', async () => {
    const chosen = await world.newClient('Elige otro día');

    await expect(codeOf(cash(chosen.clientId, '2026-10-27'))).resolves.toBe(
      'start_date_out_of_window',
    );
    await expect(cash(chosen.clientId, '2026-10-26')).resolves.toMatchObject({
      startsOn: '2026-10-26',
    });
  });

  // Free access is not a sale: testers use it before the studio opens.
  it('does not move the free access an Administrator gives, and ends it on the eve of her Plan', async () => {
    const guest = await world.newClient('Acceso de cortesía');
    await createPrismaCourtesyAccess(world.prisma, { now: () => now }).grant(
      { clientId: guest.clientId, endsOn: new Date('2026-10-30') },
      await world.staffPrincipal('paola.mendoza@example.com'),
      randomUUID(),
    );
    const free = await world.prisma.subscription.findFirstOrThrow({
      where: { clientId: guest.clientId },
    });
    expect(civil(free.startsOn)).toBe(today);

    await expect(cash(guest.clientId, today)).resolves.toMatchObject({
      startsOn: opening,
    });
    await expect(
      world.prisma.subscription.findUniqueOrThrow({ where: { id: free.id } }),
    ).resolves.toMatchObject({ endsOn: new Date('2026-10-11') });
    // Nobody books before the opening (booking ADR-0022), her access included.
    await expect(
      world.prisma.notification.findMany({
        where: { accountId: guest.accountId, type: 'payment_confirmed' },
        select: { message: true },
      }),
    ).resolves.toEqual([
      { message: 'Te avisaremos cuando puedas reservar.' },
      { message: 'Te avisaremos cuando puedas reservar.' },
    ]);
  });
});
