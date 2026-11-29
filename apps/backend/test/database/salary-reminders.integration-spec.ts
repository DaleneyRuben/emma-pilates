import { coordinatorMonthFacts } from '../../src/back-office/payroll/coordinator-pay-facts';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { salariedMonthFacts } from '../../src/back-office/payroll/salaried-pay-facts';
import { createSalaryReminders } from '../../src/back-office/payroll/salary-reminders';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const november = new Date('2026-11-01T00:00:00.000Z');
const laPaz = (iso: string, hour: number) =>
  new Date(`${iso}T${String(hour + 4).padStart(2, '0')}:00:00.000Z`);

// Owner, 2026-11-28 (staff payments): the 1st at 09:00 the Administrator hears
// how many are owed for the month before; a statement that waited (the
// Coordinator's, until the 8th) says when it can be paid.
describe('salary reminders (PostgreSQL)', () => {
  let world: EvaluationTestWorld;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const noticesOf = async () => {
    const paola = await world.prisma.account.findFirstOrThrow({
      where: { email: 'paola.mendoza@example.com' },
    });
    return world.prisma.notification.findMany({
      where: {
        accountId: paola.id,
        type: { in: ['salaries_due', 'salary_ready'] },
      },
      orderBy: { createdAt: 'asc' },
      select: {
        type: true,
        title: true,
        message: true,
        destinationType: true,
        destinationId: true,
        createdAt: true,
      },
    });
  };

  it('tells the Administrator on the 1st, and again when the Coordinator’s opens', async () => {
    const prisma = world.prisma;
    await createPrismaPayStatements(prisma, {
      now: () => laPaz('2026-11-30', 19),
      factsOfMonth: () =>
        Promise.resolve({
          rates: {
            classCentavos: 6_500,
            includedStudents: 4,
            extraStudentCentavos: 800,
            minimumNotMetCentavos: 2_500,
            commissionPercent: 10,
          },
          trainers: [],
        }),
      coordinatorFactsOfMonth: (from, until) =>
        coordinatorMonthFacts(prisma, from, until),
      salariedFactsOfMonth: (from, until) =>
        salariedMonthFacts(prisma, from, until, laPaz('2026-11-30', 19)),
    }).draftMonth(november);
    const reminders = (at: Date) =>
      createSalaryReminders(prisma, {
        now: () => at,
        record: recordNotification,
      });

    await reminders(laPaz('2026-12-01', 8)).execute();
    await expect(noticesOf()).resolves.toEqual([]);

    await reminders(laPaz('2026-12-01', 9)).execute();
    await reminders(laPaz('2026-12-01', 10)).execute();
    await reminders(laPaz('2026-12-02', 9)).execute();
    await expect(noticesOf()).resolves.toEqual([
      {
        type: 'salaries_due',
        title: 'Sueldos de noviembre por pagar',
        message:
          'Hay 1 persona por pagar. Toca para ver cuánto le toca a cada una.',
        destinationType: 'staff_pay',
        destinationId: null,
        createdAt: laPaz('2026-12-01', 9),
      },
    ]);

    await reminders(laPaz('2026-12-08', 9)).execute();
    await reminders(laPaz('2026-12-08', 15)).execute();
    const carolinaStatement = await prisma.payStatement.findFirstOrThrow({
      where: {
        staffMemberId: deterministicId('staff-member:carolina'),
        periodStart: november,
        deletedAt: null,
      },
    });
    const notices = await noticesOf();
    expect(notices).toHaveLength(2);
    expect(notices[1]).toEqual({
      type: 'salary_ready',
      title: 'Ya puedes pagarle a Carolina',
      message: 'Su sueldo de noviembre está listo: Bs 3.500.',
      destinationType: 'staff_pay_statement',
      destinationId: carolinaStatement.id,
      createdAt: laPaz('2026-12-08', 9),
    });
  });
});
