import { randomUUID } from 'node:crypto';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { readResolvedNotices } from '../../src/notifications/resolved-notices';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);

// Audit finding 2-175, board E-F07: what is done leaves «Por revisar».
describe('notices that ask for something already done', () => {
  let world: EvaluationTestWorld;
  let accountId: string;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    accountId = (await world.principalOf('paola.mendoza@example.com'))
      .accountId;
  });
  afterAll(async () => {
    await world?.stop();
  });

  const notice = async (type: string, businessEventKey: string) => {
    const row = await world.prisma.notification.create({
      data: {
        accountId,
        category: 'REMINDER',
        type,
        businessEventKey,
        title: 'Aviso',
        message: 'Aviso',
      },
      select: { id: true, type: true },
    });
    return {
      isResolved: async () =>
        (await readResolvedNotices(world.prisma, [row])).has(row.id),
    };
  };

  it('knows when an attendance review was answered', async () => {
    const session = await world.prisma.session.findFirstOrThrow();
    const review = await world.prisma.attendanceReview.create({
      data: { sessionId: session.id, openedAt: fixtureNow },
    });
    const told = await notice(
      'attendance_review',
      `attendance-review-session:${session.id}`,
    );
    await expect(told.isResolved()).resolves.toBe(false);
    await world.prisma.attendanceReview.update({
      where: { id: review.id },
      data: {
        answer: 'nobody_attended',
        decidedAt: fixtureNow,
        decidedByAccountId: accountId,
      },
    });
    await expect(told.isResolved()).resolves.toBe(true);
  });

  it('knows when days off were decided', async () => {
    const dayOff = await world.prisma.nutritionistDayOff.create({
      data: {
        nutritionistStaffMemberId: deterministicId('staff-member:gabriela'),
        startsOn: day('2027-03-01'),
        endsOn: day('2027-03-02'),
        reason: 'Viaje',
        state: 'pending',
        requestedByAccountId: accountId,
      },
    });
    const told = await notice(
      'day_off_requested',
      `day-off-requested:${dayOff.id}`,
    );
    await expect(told.isResolved()).resolves.toBe(false);
    await world.prisma.nutritionistDayOff.update({
      where: { id: dayOff.id },
      data: {
        state: 'approved',
        decidedAt: fixtureNow,
        decidedByAccountId: accountId,
      },
    });
    await expect(told.isResolved()).resolves.toBe(true);
  });

  it('knows when a held salary is free and when the salaries were paid', async () => {
    const statement = await world.prisma.payStatement.create({
      data: {
        staffMemberId: deterministicId('staff-member:emma'),
        month: day('2020-01-01'),
        periodStart: day('2020-01-01'),
        periodEnd: day('2020-01-16'),
        totalCentavos: 0,
        lines: {
          create: {
            kind: 'ATTENDANCE_PENDING',
            detail: 'mar 7 ene · 10:00 · Centro · Reformer',
            amountCentavos: 0,
            position: 0,
          },
        },
      },
    });
    const held = await notice('salary_held', `salary-held:${statement.id}`);
    const due = await notice('salaries_due', 'salaries-due:2020-01-16');
    // A held salary was never among the ones to pay.
    await expect(held.isResolved()).resolves.toBe(false);
    await expect(due.isResolved()).resolves.toBe(true);

    await world.prisma.payStatementLine.updateMany({
      where: { payStatementId: statement.id },
      data: { deletedAt: fixtureNow },
    });
    await expect(held.isResolved()).resolves.toBe(true);
    await expect(due.isResolved()).resolves.toBe(false);

    await world.prisma.payStatement.update({
      where: { id: statement.id },
      data: { deletedAt: fixtureNow },
    });
    await expect(due.isResolved()).resolves.toBe(true);
  });

  it('says nothing of a notice that asks for nothing', async () => {
    const told = await notice('class_reminder_day', randomUUID());
    await expect(told.isResolved()).resolves.toBe(false);
  });
});
