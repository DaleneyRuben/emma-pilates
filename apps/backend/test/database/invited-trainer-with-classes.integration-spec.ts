import { randomUUID } from 'node:crypto';
import { cleanupExpiredPendingAccounts } from '../../src/system-identity/registration/prisma-expired-pending-account-cleanup';
import { cancelStaffInvitation } from '../../src/booking/staff/staff-invitations';
import {
  StaffManagementError,
  type StaffManagementDependencies,
} from '../../src/booking/staff/staff-management';
import {
  createPrismaStaffDirectory,
  PrismaStaffManagementUnitOfWork,
} from '../../src/booking/staff/prisma-staff-management';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  branchIdOf,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

// Audit V07-14: an invited Trainer who already leads classes is not removed,
// as an active one is not deactivated.
describe('an invited Trainer with classes', () => {
  let world: EvaluationTestWorld;
  const now = new Date('2026-09-21T14:00:00.000Z');
  const expiry = new Date('2026-10-21T14:00:00.000Z');
  const after = new Date('2026-10-22T14:00:00.000Z');
  const nextWeek = new Date('2026-10-29T14:00:00.000Z');

  const invited = async (role: 'TRAINER' | 'ASSISTANT' = 'TRAINER') => {
    const member = await world.prisma.staffMember.create({
      data: {
        name: `Mariana ${randomUUID().slice(0, 5)}`,
        role,
        branchAssignments: { create: { branchId: branchIdOf('centro') } },
        account: {
          create: {
            email: `${randomUUID()}@invited.example.com`,
            pendingExpiresAt: expiry,
          },
        },
      },
    });
    return member.id;
  };
  const classAt = (trainerStaffMemberId: string, startsAt: Date) =>
    world.prisma.session.create({
      data: {
        branchId: branchIdOf('centro'),
        classTypeId: deterministicId('class-type:reformer'),
        trainerStaffMemberId,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 50 * 60_000),
        capacity: 8,
        state: 'SCHEDULED',
      },
    });
  const seriesOf = (
    trainerStaffMemberId: string,
    effectiveUntil: Date | null,
  ) =>
    world.prisma.sessionSchedule.create({
      data: {
        branchId: branchIdOf('centro'),
        classTypeId: deterministicId('class-type:reformer'),
        trainerStaffMemberId,
        weekday: 1,
        startsAtLocal: new Date('1970-01-01T05:00:00.000Z'),
        durationMinutes: 50,
        capacity: 8,
        effectiveFrom: new Date('2026-09-28T00:00:00.000Z'),
        effectiveUntil,
      },
    });
  const cancel = async (staffMemberId: string) => {
    const dependencies: StaffManagementDependencies = {
      unitOfWork: new PrismaStaffManagementUnitOfWork({
        prisma: world.prisma,
        now: () => now,
      } as ConstructorParameters<typeof PrismaStaffManagementUnitOfWork>[0]),
      now: () => now,
      newId: randomUUID,
    };
    return cancelStaffInvitation(
      { staffMemberId },
      await world.principalOf('paola.mendoza@example.com'),
      dependencies,
    ).then(
      () => 'cancelled',
      (error: unknown) =>
        error instanceof StaffManagementError ? error.code : String(error),
    );
  };
  const removed = async (id: string) =>
    (await world.prisma.staffMember.findUniqueOrThrow({ where: { id } }))
      .deletedAt !== null;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  it('keeps her invitation while she leads a class or a weekly series', async () => {
    const withClass = await invited();
    await classAt(withClass, nextWeek);
    const withSeries = await invited();
    await seriesOf(withSeries, null);
    await expect(cancel(withClass)).resolves.toBe(
      'trainer_has_upcoming_sessions',
    );
    await expect(cancel(withSeries)).resolves.toBe(
      'trainer_has_upcoming_sessions',
    );
    // The web says so before anyone tries (only while she is invited).
    const free = await invited();
    const directory = createPrismaStaffDirectory(world.prisma, () => now);
    const leads = async (id: string) =>
      (await directory.read(id))?.hasUpcomingClasses;
    await expect(
      Promise.all([withClass, withSeries, free].map(leads)),
    ).resolves.toEqual([true, true, false]);
    const { items } = await directory.list({
      page: 1,
      pageSize: 100,
      status: 'pending',
    });
    expect(items.find(({ id }) => id === withSeries)).toMatchObject({
      hasUpcomingClasses: true,
    });
    await expect(cancel(free)).resolves.toBe('cancelled');
  });

  it('does not expire her while her classes are ahead', async () => {
    const withClass = await invited();
    await classAt(withClass, new Date('2026-10-30T14:00:00.000Z'));
    const withSeries = await invited();
    await seriesOf(withSeries, null);
    const taught = await invited();
    await classAt(taught, new Date('2026-10-01T14:00:00.000Z'));
    await seriesOf(taught, new Date('2026-10-12T00:00:00.000Z'));
    const free = await invited();
    const reception = await invited('ASSISTANT');

    await cleanupExpiredPendingAccounts(world.prisma, {
      now: after,
      correlationId: randomUUID(),
    });

    await expect(
      Promise.all(
        [withClass, withSeries, taught, free, reception].map(removed),
      ),
    ).resolves.toEqual([false, false, true, true, true]);
  });
});
