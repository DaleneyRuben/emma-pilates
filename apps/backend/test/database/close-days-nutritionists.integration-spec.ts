import { randomUUID } from 'node:crypto';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  startCloseDaysWorld,
  type CloseDaysWorld,
} from './close-days-test-support';
import { day, today } from './health-pause-test-support';

describe('what closing some days tells the Nutritionists', () => {
  let world: CloseDaysWorld;

  beforeAll(async () => {
    world = await startCloseDaysWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const newNutritionist = async (name: string) => {
    const { id, account } = await world.prisma.staffMember.create({
      data: {
        name,
        role: 'NUTRITIONIST',
        account: { create: { email: `${randomUUID()}@example.com` } },
      },
      select: { id: true, account: { select: { id: true } } },
    });
    return { id, accountId: account!.id };
  };

  /** Opens an hour of 2026-10-06 and books its first `evaluations` slots. */
  const bookEvaluations = async (staffId: string, evaluations: number) => {
    const { prisma } = world;
    const block = await prisma.availabilityBlock.create({
      data: {
        nutritionistStaffMemberId: staffId,
        branchId: world.branchId,
        weekday: 2,
        startsAtLocal: new Date('1970-01-01T03:00:00.000Z'),
        endsAtLocal: new Date('1970-01-01T05:00:00.000Z'),
        effectiveFrom: day('2026-09-22'),
        createdByAccountId: world.administrator.accountId,
      },
    });
    await createPrismaEvaluationCommands(prisma, {
      now: () => today,
      recordNotification,
    }).materializeAvailability();
    const slots = await prisma.evaluationSlot.findMany({
      where: {
        availabilityBlockId: block.id,
        startsAt: { gte: day('2026-10-06'), lt: day('2026-10-07') },
      },
      orderBy: { startsAt: 'asc' },
      take: evaluations,
    });
    expect(slots).toHaveLength(evaluations);
    for (const { id } of slots) {
      const client = await world.newClient('Con evaluación');
      const plan = await world.sell(
        client.clientId,
        '2026-09-10',
        '2026-10-20',
      );
      await prisma.evaluation.create({
        data: {
          clientId: client.clientId,
          evaluationSlotId: id,
          subscriptionId: plan.id,
          eligibilityMonth: day('2026-10-01'),
          createdAt: day('2026-09-20'),
          createdByAccountId: client.accountId,
        },
      });
    }
  };

  it('sends each one a single notice with the count, and none to one with no evaluations', async () => {
    const several = await newNutritionist('Con dos');
    const one = await newNutritionist('Con una');
    const none = await newNutritionist('Con ninguna');
    await bookEvaluations(several.id, 2);
    await bookEvaluations(one.id, 1);
    await world.close('2026-10-05', '2026-10-07');

    const days = 'Cerramos del lun 5 oct al mié 7 oct por bloqueos.';
    await expect(world.textsOf(several.accountId)).resolves.toEqual([
      `studio_closed: Tus 2 evaluaciones se cancelaron. ${days}`,
    ]);
    await expect(world.textsOf(one.accountId)).resolves.toEqual([
      `studio_closed: Tu evaluación se canceló. ${days}`,
    ]);
    await expect(world.textsOf(none.accountId)).resolves.toEqual([]);
  });
});
