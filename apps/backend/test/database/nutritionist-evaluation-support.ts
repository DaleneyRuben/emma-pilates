import { randomUUID } from 'node:crypto';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  branchIdOf,
  type EvaluationTestWorld,
} from './evaluation-test-support';

export const gabrielaId = deterministicId('staff-member:gabriela');

// One booked Evaluation of a new Client with Gabriela at Centro, 45 minutes
// from `startsAt`.
export const evaluationWithGabriela = async (
  world: EvaluationTestWorld,
  startsAt: Date,
  clientName = 'Julia Rocha',
): Promise<{ id: string }> => {
  const prisma = world.prisma;
  const month = new Date(
    Date.UTC(startsAt.getUTCFullYear(), startsAt.getUTCMonth(), 1),
  );
  const admin = await world.principalOf('paola.mendoza@example.com');
  const block = await prisma.availabilityBlock.findFirstOrThrow({
    where: {
      nutritionistStaffMemberId: gabrielaId,
      branchId: branchIdOf('centro'),
    },
  });
  const slot = await prisma.evaluationSlot.create({
    data: {
      availabilityBlockId: block.id,
      nutritionistStaffMemberId: gabrielaId,
      branchId: block.branchId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 45 * 60_000),
      localMonth: month,
    },
  });
  const plan = await prisma.plan.findFirstOrThrow({
    orderBy: { displayOrder: 'asc' },
  });
  const client = await prisma.client.create({
    data: {
      name: clientName,
      referralCode: `REF-${randomUUID().slice(0, 8)}`,
      subscriptions: {
        create: {
          planId: plan.id,
          planNameSnapshot: plan.name,
          durationDaysSnapshot: 30,
          originalClassAllowance: 8,
          remainingClassAllowance: 8,
          startsOn: month,
          endsOn: new Date(month.getTime() + 29 * 86_400_000),
          activatedAt: month,
        },
      },
    },
    select: { id: true, subscriptions: { select: { id: true } } },
  });
  return prisma.evaluation.create({
    data: {
      clientId: client.id,
      subscriptionId: client.subscriptions[0].id,
      createdAt: new Date(startsAt.getTime() - 3 * 86_400_000),
      evaluationSlotId: slot.id,
      eligibilityMonth: month,
      nutritionistCostCentavos: 5_000,
      state: 'BOOKED',
      createdByAccountId: admin.accountId,
    },
    select: { id: true },
  });
};
