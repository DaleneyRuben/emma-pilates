import { trainerMonthFacts } from '../../src/back-office/payroll/trainer-pay-facts';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const emmaId = deterministicId('staff-member:emma');

// Staff usability scenarios 2-6: from 2026-12-09 a Trainer's pay reads the
// attendance she saved, the front desk's «Llegó», and the Administrator's
// answer, each Session under the rule in force on its own day.
describe('trainer pay facts with attendance', () => {
  let world: EvaluationTestWorld;
  let clients: {
    clientId: string;
    subscriptionId: string;
    accountId: string;
  }[];

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    clients = [];
    for (const email of ['lucia@example.com', 'valeria@example.com']) {
      const account = await world.prisma.account.findFirstOrThrow({
        where: { email },
        select: { id: true, clientId: true },
      });
      const subscription = await world.prisma.subscription.findFirstOrThrow({
        where: { clientId: account.clientId! },
      });
      clients.push({
        accountId: account.id,
        clientId: account.clientId!,
        subscriptionId: subscription.id,
      });
    }
  });

  afterAll(async () => {
    await world?.stop();
  });

  const taughtSession = async (startsAt: string) => {
    const session = await world.prisma.session.create({
      data: {
        branchId: deterministicId('branch:centro'),
        classTypeId: deterministicId('class-type:reformer'),
        trainerStaffMemberId: emmaId,
        startsAt: new Date(startsAt),
        endsAt: new Date(new Date(startsAt).getTime() + 50 * 60_000),
        capacity: 8,
        minimumBookingsCheckCompletedAt: new Date(startsAt),
        bookingsAtWindowClose: 2,
      },
    });
    const bookings = [];
    for (const client of clients) {
      bookings.push(
        await world.prisma.booking.create({
          data: {
            sessionId: session.id,
            clientId: client.clientId,
            subscriptionId: client.subscriptionId,
            createdByAccountId: client.accountId,
          },
        }),
      );
    }
    return { session, bookings };
  };

  it('gives each Session its own rule and what was marked for it', async () => {
    const before = await taughtSession('2026-12-07T22:00:00.000Z');
    const pending = await taughtSession('2026-12-10T22:00:00.000Z');
    const reviewed = await taughtSession('2026-12-09T22:00:00.000Z');
    const recordedBy = clients[0].accountId;
    for (const [index, booking] of reviewed.bookings.entries()) {
      await world.prisma.attendanceRecord.create({
        data: {
          bookingId: booking.id,
          outcome: index === 0 ? 'ATTENDED' : 'NO_SHOW',
          recordedByAccountId: recordedBy,
          recordedAt: reviewed.session.endsAt,
        },
      });
    }
    await world.prisma.bookingArrival.create({
      data: {
        bookingId: reviewed.bookings[1].id,
        recordedByAccountId: recordedBy,
        recordedAt: reviewed.session.startsAt,
        deletedAt: reviewed.session.startsAt,
        deletedByAccountId: recordedBy,
      },
    });
    await world.prisma.attendanceReview.create({
      data: {
        sessionId: reviewed.session.id,
        openedAt: reviewed.session.endsAt,
        answer: 'nobody_attended',
        decidedByAccountId: recordedBy,
        decidedAt: reviewed.session.endsAt,
      },
    });

    const facts = await trainerMonthFacts(
      world.prisma,
      new Date('2026-12-01T00:00:00.000Z'),
      new Date('2027-01-01T00:00:00.000Z'),
    );
    const sessions = facts.trainers.find(
      (row) => row.staffMemberId === emmaId,
    )!.sessions;
    const byStart = (session: { startsAt: Date }) =>
      sessions.find(
        (row) => row.startsAt.getTime() === session.startsAt.getTime(),
      )!;

    expect(byStart(before.session).rates).toMatchObject({
      minimumNotMetCentavos: 2_500,
      nobodyAttendedPercent: null,
    });
    expect(byStart(pending.session)).toMatchObject({
      rates: { minimumNotMetCentavos: 0, nobodyAttendedPercent: 50 },
      attendance: { saved: false, attended: 0, arrived: 0, review: null },
    });
    expect(byStart(reviewed.session).attendance).toEqual({
      saved: true,
      attended: 1,
      arrived: 0,
      review: 'nobody_attended',
    });
  });
});
