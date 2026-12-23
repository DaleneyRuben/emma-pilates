import { createCatalogRepository } from '../../src/booking/catalog/prisma-catalog-repository';
import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import { priceFounderPlanList } from '../../src/booking/payments/founder-plan-quote';
import { readFounderRenewalDeadline } from '../../src/booking/payments/founder-gap';
import { plan as eightClasses } from './payment-lifecycle-test-support';
import { at, day, startHealthPauseWorld } from './health-pause-test-support';

// Owner, 2026-12-23 (idea 9): her plan ends on Wednesday 25 November, so the
// last start that keeps the 15 % is Thursday 3 December, 8 days later.
const endsOn = '2026-11-25';
const deadline = '2026-12-03';
const noticeDay = '2026-12-01';

describe('the last day that keeps the 15 %', () => {
  let world: Awaited<ReturnType<typeof startHealthPauseWorld>>;
  let number = 200;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const founder = async (name: string, ends = endsOn) => {
    const client = await world.newClient(name);
    const plan = await world.sell(client.clientId, '2026-08-28', ends);
    await world.prisma.founderMembership.create({
      data: {
        clientId: client.clientId,
        number: number++,
        status: 'ACTIVE',
        since: day('2026-08-01'),
      },
    });
    return { ...client, plan };
  };

  const nightly = (moment: Date) =>
    createFounderMembershipJob(world.prisma, () => moment).execute();

  const notices = (accountId: string) =>
    world.prisma.notification.findMany({
      where: { accountId, type: 'founder_discount_ending' },
      select: { title: true, message: true, createdAt: true },
    });

  const sale = {
    planId: eightClasses.id,
    planNameSnapshot: eightClasses.name,
    durationDaysSnapshot: 30,
    classAllowanceSnapshot: eightClasses.classAllowance,
    planPriceCentavos: eightClasses.priceCentavos,
    amountDueCentavos: eightClasses.priceCentavos,
    startsOn: day('2026-12-02'),
    createdAt: at('2026-11-30'),
  };

  const openPurchase = (
    buyer: { clientId: string; accountId: string },
    expiresAt: Date,
  ) =>
    world.prisma.purchaseIntent.create({
      data: {
        ...sale,
        clientId: buyer.clientId,
        createdByAccountId: buyer.accountId,
        creditReservedCentavos: 0,
        expiresAt,
      },
    });

  const sendReceipt = async (buyer: {
    clientId: string;
    accountId: string;
  }) => {
    const { id } = await openPurchase(buyer, at('2026-12-01'));
    const receipt = await world.readyReceipt(buyer.accountId);
    const submittedAt = at('2026-11-30');
    await world.prisma.$transaction([
      world.prisma.purchaseIntent.update({
        where: { id },
        data: {
          state: 'SUBMITTED',
          submittedAt,
          receiptImageAssetId: receipt.id,
        },
      }),
      world.prisma.payment.create({
        data: {
          ...sale,
          clientId: buyer.clientId,
          purchaseIntentId: id,
          creditAppliedCentavos: 0,
          method: 'TRANSFER',
          state: 'PENDING',
          submittedByAccountId: buyer.accountId,
          submittedAt,
        },
      }),
    ]);
  };

  it('tells her once, two days before, at 09:00', async () => {
    const { accountId } = await founder('Avisada');
    await nightly(at('2026-11-30'));
    await expect(notices(accountId)).resolves.toEqual([]);
    await nightly(new Date(`${noticeDay}T12:59:00.000Z`));
    await expect(notices(accountId)).resolves.toEqual([]);

    await nightly(new Date(`${noticeDay}T13:20:00.000Z`));
    await nightly(at('2026-12-02'));

    await expect(notices(accountId)).resolves.toEqual([
      {
        title: 'Guarda tu 15 % de descuento',
        message: 'Tu próximo plan debe empezar el jue 3 dic o antes.',
        createdAt: at(noticeDay),
      },
    ]);
  });

  it('counts from the end a pause moved', async () => {
    const { accountId, plan } = await founder('Pausada antes');
    await world.prisma.subscription.update({
      where: { id: plan.id },
      data: { endsOn: day('2026-11-28') },
    });
    await nightly(at(noticeDay));
    await expect(notices(accountId)).resolves.toEqual([]);

    await nightly(at('2026-12-04'));
    await expect(notices(accountId)).resolves.toMatchObject([
      { message: 'Tu próximo plan debe empezar el dom 6 dic o antes.' },
    ]);
  });

  it('says nothing to someone whose next plan is bought, in review or open', async () => {
    const bought = await founder('Ya compró el próximo');
    await world.sell(bought.clientId, '2026-12-03', '2027-01-01');
    const reviewed = await founder('Pago en revisión');
    await sendReceipt(reviewed);
    const open = await founder('Compra abierta');
    await openPurchase(open, at('2026-12-02'));

    await nightly(new Date(`${noticeDay}T14:00:00.000Z`));

    for (const { accountId } of [bought, reviewed, open]) {
      await expect(notices(accountId)).resolves.toEqual([]);
    }

    // Her purchase expired: there is still a day to keep it.
    await nightly(new Date('2026-12-02T14:00:00.000Z'));
    await expect(notices(open.accountId)).resolves.toHaveLength(1);
  });

  it('names the deadline with the price, only once the plan ended', async () => {
    const { clientId } = await founder('Mira los planes');
    const priced = async (moment: string) => {
      const plans = await priceFounderPlanList(
        world.prisma,
        clientId,
        await createCatalogRepository(world.prisma).listVisiblePlans(),
        at(moment),
      );
      return plans.find(({ id }) => id === eightClasses.id);
    };

    // Bought in advance keeps it on every day she may choose (ADR-0013).
    const running = await priced(endsOn);
    expect(running).toMatchObject({ listPriceCentavos: 56_000 });
    expect(running?.discountStartsBy).toBeUndefined();
    await expect(priced('2026-11-26')).resolves.toMatchObject({
      priceCentavos: 47_600,
      discountStartsBy: deadline,
    });
    await expect(priced(deadline)).resolves.toMatchObject({
      priceCentavos: 47_600,
      discountStartsBy: deadline,
    });
    const late = await priced('2026-12-04');
    expect(late).toMatchObject({ priceCentavos: 56_000 });
    expect(late?.discountStartsBy).toBeUndefined();

    const readOn = (moment: string) =>
      readFounderRenewalDeadline(world.prisma, clientId, day(moment));
    await expect(readOn('2026-11-20')).resolves.toBe(deadline);
    await expect(readOn(deadline)).resolves.toBe(deadline);
    await expect(readOn('2026-12-04')).resolves.toBeNull();
  });

  // Booking ADR-0024: the days the studio closed do not count. Kept last, for
  // the closure reaches every founder of this file.
  it('waits for the later day when the studio closed some of them', async () => {
    const { accountId } = await founder('Con días cerrados');
    const { accountId: closedByAccountId } = world.administrator;
    const { id: branchId } = await world.prisma.branch.findFirstOrThrow({
      select: { id: true },
    });
    await world.prisma.studioClosure.create({
      data: {
        branchId,
        startsOn: day('2026-11-30'),
        endsOn: day('2026-12-01'),
        reason: 'blockades',
        addsDays: true,
        requestKey: 'discount-deadline',
        closedByAccountId,
      },
    });

    await nightly(at('2026-12-02'));
    await expect(notices(accountId)).resolves.toEqual([]);

    await nightly(at('2026-12-03'));
    await expect(notices(accountId)).resolves.toMatchObject([
      { message: 'Tu próximo plan debe empezar el sáb 5 dic o antes.' },
    ]);
  });
});
