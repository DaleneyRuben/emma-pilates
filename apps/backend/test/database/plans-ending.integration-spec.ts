import { createPrismaPlansEnding } from '../../src/booking/plans-ending/prisma-plans-ending';
import { readFounderRules } from '../../src/booking/payments/prisma-founder-membership';
import {
  day,
  startFirstClassWorld,
  type FirstClassWorld,
} from './first-class-test-support';
import { denied } from './unfinished-purchases-test-support';

// «Por vencer»: who will need a Plan and has not paid it.
describe('Plans about to end (PostgreSQL)', () => {
  let studio: FirstClassWorld;
  const list = (at: Date) =>
    createPrismaPlansEnding(studio.prisma, () => at).list(studio.coordinator);
  const sell = async (name: string) => {
    const { clientId } = await studio.withSingleClass(name);
    await studio.sellForCash(clientId, studio.later(0));
    const { endsOn } = await studio.prisma.subscription.findFirstOrThrow({
      where: { clientId },
      orderBy: { endsOn: 'desc' },
      select: { endsOn: true },
    });
    return {
      clientId,
      endsOn,
      before: (days: number) =>
        new Date(endsOn.getTime() - days * day + 14 * 60 * 60 * 1_000),
    };
  };

  beforeAll(async () => {
    studio = await startFirstClassWorld();
  });
  beforeEach(async () => {
    for (let times = 0; times < 6; times += 1) await studio.nextSpec();
  });
  afterAll(async () => {
    await studio?.stop();
  });

  it('lists a plan with its classes left, and until when a founder keeps the discount', async () => {
    const plan = await sell('Gabriela Rojas');
    const { founderGapDays } = await readFounderRules(studio.prisma);
    const at = plan.before(4);

    await expect(list(at)).resolves.toEqual([
      expect.objectContaining({
        name: 'Gabriela Rojas',
        planEndsOn: plan.endsOn,
        group: 'within_7_days',
        discountUntil: new Date(
          plan.endsOn.getTime() + (founderGapDays + 1) * day,
        ),
      }),
    ]);

    await studio.prisma.founderMembership.updateMany({
      where: { clientId: plan.clientId },
      data: { deletedAt: at },
    });
    await expect(list(at)).resolves.toMatchObject([{ discountUntil: null }]);
  });

  it('drops who paid the next plan', async () => {
    const plan = await sell('Mariana Quiroga');
    await expect(list(plan.before(4))).resolves.toHaveLength(1);

    await studio.sellForCash(plan.clientId, plan.before(5));

    await expect(list(plan.before(4))).resolves.toEqual([]);
  });

  it('leaves out who is on a pause today, and lists her once it ends', async () => {
    const plan = await sell('Lucía Vargas');
    const { id: subscriptionId } =
      await studio.prisma.subscription.findFirstOrThrow({
        where: { clientId: plan.clientId, endsOn: plan.endsOn },
        select: { id: true },
      });
    const until = (days: number) =>
      new Date(plan.endsOn.getTime() - days * day);
    await studio.prisma.freeze.create({
      data: {
        subscriptionId,
        clientId: plan.clientId,
        startsOn: until(6),
        endsOn: until(4),
        reason: 'Viaje',
        state: 'APPROVED',
        decidedByAccountId: studio.administrator.accountId,
        decidedAt: until(7),
      },
    });

    await expect(list(plan.before(4))).resolves.toEqual([]);
    await expect(list(plan.before(3))).resolves.toHaveLength(1);
  });

  it('never lists a single class', async () => {
    await studio.withSingleClass('Solo una clase');
    const names = (await list(studio.later(day))).map((item) => item.name);
    expect(names).not.toContain('Solo una clase');
  });

  it('is only for the Administrator and the Coordinator', async () => {
    await denied(createPrismaPlansEnding(studio.prisma).list(studio.assistant));
  });
});
