import { randomUUID } from 'node:crypto';
import {
  changeStaffRole,
  deactivateStaffMember,
  StaffManagementError,
  type StaffManagementDependencies,
} from '../../src/booking/staff/staff-management';
import { PrismaStaffManagementUnitOfWork } from '../../src/booking/staff/prisma-staff-management';
import { findTrainerPendingAttendance } from '../../src/booking/trainer-schedule-sessions';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  branchIdOf,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

// V03-05 (owner, 2026-12-31): only the Trainer of a class saves its
// Attendance, and an unsaved one holds her pay. She keeps her Account and her
// Role until every class of hers that started with someone booked has it.
describe('a Trainer with Attendance still to save', () => {
  let world: EvaluationTestWorld;
  const now = new Date('2026-11-27T14:00:00.000Z');
  const minutes = (count: number) => new Date(now.getTime() + count * 60_000);
  const lastFriday = new Date('2026-11-20T22:00:00.000Z');
  const twoMonthsAgo = new Date('2026-09-20T22:00:00.000Z');

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const trainer = async (): Promise<string> => {
    const member = await world.prisma.staffMember.create({
      data: {
        name: `Daniela ${randomUUID().slice(0, 5)}`,
        role: 'TRAINER',
        branchAssignments: { create: { branchId: branchIdOf('centro') } },
        account: {
          create: {
            email: `${randomUUID()}@trainer.example.com`,
            activatedAt: twoMonthsAgo,
            emailVerifiedAt: twoMonthsAgo,
          },
        },
      },
    });
    return member.id;
  };

  const classOf = async (
    trainerStaffMemberId: string,
    startsAt: Date,
    options: {
      booking?: 'BOOKED' | 'CANCELLED' | null;
      saved?: boolean;
      state?: 'SCHEDULED' | 'CANCELLED';
    } = {},
  ): Promise<void> => {
    const { booking = 'BOOKED', saved = false, state = 'SCHEDULED' } = options;
    const session = await world.prisma.session.create({
      data: {
        branchId: branchIdOf('centro'),
        classTypeId: deterministicId('class-type:reformer'),
        trainerStaffMemberId,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 50 * 60_000),
        capacity: 8,
        state,
        ...(state === 'CANCELLED'
          ? {
              cancelledAt: startsAt,
              cancellationCause: 'ZERO_BOOKINGS',
            }
          : {}),
      },
    });
    if (booking === null) return;
    const client = await world.prisma.client.create({
      data: {
        name: 'Lucía Fernández',
        referralCode: `REF-${randomUUID().slice(0, 8)}`,
        subscriptions: {
          create: {
            planId: deterministicId('plan:paquete-8'),
            planNameSnapshot: 'Paquete de 8 clases',
            durationDaysSnapshot: 90,
            originalClassAllowance: 8,
            remainingClassAllowance: 7,
            startsOn: new Date('2026-09-01T00:00:00.000Z'),
            endsOn: new Date('2026-11-30T00:00:00.000Z'),
            activatedAt: twoMonthsAgo,
          },
        },
      },
      select: { id: true, subscriptions: { select: { id: true } } },
    });
    const { accountId } = await world.principalOf('paola.mendoza@example.com');
    await world.prisma.booking.create({
      data: {
        clientId: client.id,
        sessionId: session.id,
        subscriptionId: client.subscriptions[0].id,
        state: booking,
        createdByAccountId: accountId,
        createdAt: new Date(startsAt.getTime() - 60_000),
        ...(booking === 'CANCELLED'
          ? {
              cancelledAt: startsAt,
              cancelledByAccountId: accountId,
              cancellationCause: 'CLIENT_REQUEST',
            }
          : {}),
        ...(saved
          ? {
              attendanceRecord: {
                create: {
                  outcome: 'NO_SHOW',
                  recordedByAccountId: accountId,
                  recordedAt: startsAt,
                },
              },
            }
          : {}),
      },
    });
  };

  const dependencies = {
    unitOfWork: {
      execute: (work) =>
        new PrismaStaffManagementUnitOfWork({
          prisma: world.prisma,
          now: () => now,
        } as ConstructorParameters<
          typeof PrismaStaffManagementUnitOfWork
        >[0]).execute(work),
    },
    now: () => now,
    newId: randomUUID,
  } as StaffManagementDependencies;

  const answer = (work: Promise<unknown>) =>
    work.then(
      () => 'done',
      (error: unknown) =>
        error instanceof StaffManagementError
          ? { code: error.code, ...error.pendingAttendance }
          : String(error),
    );
  const deactivate = async (staffMemberId: string) =>
    answer(
      deactivateStaffMember(
        { staffMemberId },
        await world.principalOf('paola.mendoza@example.com'),
        dependencies,
      ),
    );
  const makeAssistant = async (staffMemberId: string) =>
    answer(
      changeStaffRole(
        { staffMemberId, role: 'assistant' },
        await world.principalOf('paola.mendoza@example.com'),
        dependencies,
      ),
    );

  it('stays active and a Trainer, and the refusal says the oldest class and how many more', async () => {
    const id = await trainer();
    await classOf(id, lastFriday);
    await classOf(id, twoMonthsAgo);
    await classOf(id, minutes(-120));
    const refused = {
      code: 'trainer_attendance_pending',
      classTypeName: 'Reformer Pilates',
      startsAt: twoMonthsAgo,
      moreClasses: 2,
    };

    await expect(deactivate(id)).resolves.toMatchObject(refused);
    await expect(makeAssistant(id)).resolves.toMatchObject(refused);

    await expect(
      world.prisma.staffMember.findUniqueOrThrow({
        where: { id },
        select: { role: true, account: { select: { disabledAt: true } } },
      }),
    ).resolves.toEqual({ role: 'TRAINER', account: { disabledAt: null } });
    // Her agenda, which the Administrator opens as her, has the oldest too.
    const reachable = await findTrainerPendingAttendance(
      world.prisma,
      () => now,
    )({ trainerStaffMemberId: id });
    expect(reachable[0]?.startsAt).toEqual(twoMonthsAgo);
  });

  it('counts a class from its start, not its end', async () => {
    const id = await trainer();
    await classOf(id, minutes(-10));
    await expect(deactivate(id)).resolves.toMatchObject({
      code: 'trainer_attendance_pending',
      moreClasses: 0,
    });
  });

  it('leaves when nothing is missing: saved, nobody booked, or cancelled', async () => {
    const leaving = await trainer();
    const changing = await trainer();
    for (const [index, id] of [leaving, changing].entries()) {
      const daysAgo = (count: number) => minutes(-(count + index) * 24 * 60);
      await classOf(id, daysAgo(10), { saved: true });
      await classOf(id, daysAgo(20), { booking: null });
      await classOf(id, daysAgo(30), { booking: 'CANCELLED' });
      await classOf(id, daysAgo(40), { state: 'CANCELLED' });
    }
    await expect(deactivate(leaving)).resolves.toBe('done');
    await expect(makeAssistant(changing)).resolves.toBe('done');
  });
});
