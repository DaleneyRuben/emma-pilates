import { coordinatorMonthFacts } from '../../src/back-office/payroll/coordinator-pay-facts';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { salariedMonthFacts } from '../../src/back-office/payroll/salaried-pay-facts';
import { createSalaryReminders } from '../../src/back-office/payroll/salary-reminders';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  evaluationWithGabriela,
  gabrielaId,
} from './nutritionist-evaluation-support';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const november = new Date('2026-11-01T00:00:00.000Z');
const laPaz = (iso: string, hour: number) =>
  new Date(`${iso}T${String(hour + 4).padStart(2, '0')}:00:00.000Z`);

// Owner, 2026-11-28 (staff payments), AFT-027 (follow-ups 339 and 339b): at
// 09:00 the Administrator hears what became payable that day, «Sueldos por
// pagar · Bs …»; a statement that waited (the Coordinator's, until the 8th)
// says when it can be paid; a Trainer hears her period is held by a missing
// Attendance.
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

  it('tells the Administrator the day a statement opens, and again when the Coordinator’s opens', async () => {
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
        title: 'Sueldos por pagar · Bs 2.800',
        message: 'Camila ya se puede pagar',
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

  it('tells the Trainer her period waits on a missing Attendance, and the Administrator only what is payable', async () => {
    const prisma = world.prisma;
    const statement = (input: {
      staffMemberId: string;
      from: string;
      until: string;
      evaluationId?: string;
      lines: {
        kind: 'CLASS' | 'ATTENDANCE_PENDING' | 'EVALUATION';
        detail: string;
        amountCentavos: number;
      }[];
    }) =>
      prisma.payStatement.create({
        data: {
          staffMemberId: input.staffMemberId,
          month: new Date(`${input.from.slice(0, 7)}-01T00:00:00.000Z`),
          periodStart: new Date(`${input.from}T00:00:00.000Z`),
          periodEnd: new Date(`${input.until}T00:00:00.000Z`),
          totalCentavos: input.lines.reduce(
            (sum, line) => sum + line.amountCentavos,
            0,
          ),
          lines: {
            create: input.lines.map((line, position) => ({
              ...line,
              position,
            })),
          },
        },
      });
    // Andrea's quincena 1-15 January opens on the 16th, held by one class.
    await statement({
      staffMemberId: deterministicId('staff-member:andrea'),
      from: '2027-01-01',
      until: '2027-01-16',
      lines: [
        {
          kind: 'CLASS',
          detail: 'lun 4 ene · 10:00 · Centro · Reformer · 3 alumnas',
          amountCentavos: 6_500,
        },
        {
          kind: 'ATTENDANCE_PENDING',
          detail:
            'vie 15 ene · 19:00 · Centro · Reformer · Falta tomar asistencia',
          amountCentavos: 0,
        },
      ],
    });
    // Daniela's week 11-17 January opens on Monday the 18th.
    await statement({
      staffMemberId: deterministicId('staff-member:daniela'),
      from: '2027-01-11',
      until: '2027-01-18',
      lines: [
        {
          kind: 'CLASS',
          detail: 'mar 12 ene · 10:00 · Centro · Reformer · 3 alumnas',
          amountCentavos: 65_000,
        },
      ],
    });
    // Emma's day, Friday 15 January, opens on the 16th.
    await statement({
      staffMemberId: deterministicId('staff-member:emma'),
      from: '2027-01-15',
      until: '2027-01-16',
      lines: [
        {
          kind: 'CLASS',
          detail: 'vie 15 ene · 10:00 · Centro · Reformer · 3 alumnas',
          amountCentavos: 13_000,
        },
      ],
    });
    const reminders = (at: Date) =>
      createSalaryReminders(prisma, {
        now: () => at,
        record: recordNotification,
      });

    await reminders(laPaz('2027-01-16', 9)).execute();
    await reminders(laPaz('2027-01-18', 9)).execute();

    const notices = await noticesOf();
    expect(
      notices.slice(-2).map((notice) => [notice.title, notice.message]),
    ).toEqual([
      ['Sueldos por pagar · Bs 130', 'Emma ya se puede pagar'],
      ['Sueldos por pagar · Bs 650', 'Daniela ya se puede pagar'],
    ]);
    // 339b (E-F07p): the Administrator hears of the held quincena too.
    const paola = await prisma.account.findFirstOrThrow({
      where: { email: 'paola.mendoza@example.com' },
    });
    await expect(
      prisma.notification.findMany({
        where: { accountId: paola.id, type: 'salary_held' },
        select: {
          title: true,
          message: true,
          destinationType: true,
          createdAt: true,
        },
      }),
    ).resolves.toEqual([
      {
        title: 'Andrea Suárez · 1–15 ene',
        message: 'Sueldo sin revisar · falta 1 asistencia',
        destinationType: 'staff_pay',
        createdAt: laPaz('2027-01-16', 9),
      },
    ]);
    const andrea = await prisma.account.findFirstOrThrow({
      where: { staffMember: { id: deterministicId('staff-member:andrea') } },
    });
    await expect(
      prisma.notification.findMany({
        where: { accountId: andrea.id, type: 'salary_attendance_missing' },
        select: {
          title: true,
          message: true,
          destinationType: true,
          createdAt: true,
        },
      }),
    ).resolves.toEqual([
      {
        title: 'Falta la asistencia de Reformer (vie 15 ene)',
        message: 'Guárdala para revisar tu quincena.',
        destinationType: 'own_pay',
        createdAt: laPaz('2027-01-16', 9),
      },
    ]);
  });

  // Independent review (AFT-027): an Evaluation held after 09:00 is named
  // the next morning; a day the worker missed is told the next one; a class
  // in review holds a statement as a missing Attendance does.
  it('names what became payable since the last notice, and holds a class in review', async () => {
    const prisma = world.prisma;
    const statement = async (input: {
      staffMemberId: string;
      from: string;
      until: string;
      evaluationId?: string;
      lines: {
        kind: 'CLASS' | 'ATTENDANCE_IN_REVIEW' | 'EVALUATION';
        detail: string;
        amountCentavos: number;
      }[];
    }) =>
      prisma.payStatement.create({
        data: {
          staffMemberId: input.staffMemberId,
          evaluationId: input.evaluationId ?? null,
          month: new Date(`${input.from.slice(0, 7)}-01T00:00:00.000Z`),
          periodStart: new Date(`${input.from}T00:00:00.000Z`),
          periodEnd: new Date(`${input.until}T00:00:00.000Z`),
          totalCentavos: input.lines.reduce(
            (sum, line) => sum + line.amountCentavos,
            0,
          ),
          lines: {
            create: input.lines.map((line, position) => ({
              ...line,
              position,
            })),
          },
        },
      });
    const reminders = (at: Date) =>
      createSalaryReminders(prisma, {
        now: () => at,
        record: recordNotification,
      });

    // Mon 1 Mar 2027: Emma's day of Sun 28 Feb opens.
    await statement({
      staffMemberId: deterministicId('staff-member:emma'),
      from: '2027-02-28',
      until: '2027-03-01',
      lines: [
        {
          kind: 'CLASS',
          detail: 'dom 28 feb · 10:00 · Centro · Reformer · 3 alumnas',
          amountCentavos: 6_500,
        },
      ],
    });
    await reminders(laPaz('2027-03-01', 9)).execute();
    // Gabriela holds an Evaluation at 11:00 that day; it is drafted at once.
    const evaluation = await evaluationWithGabriela(
      world,
      laPaz('2027-03-01', 11),
      'Mariana Peña',
    );
    await statement({
      staffMemberId: gabrielaId,
      evaluationId: evaluation.id,
      from: '2027-03-01',
      until: '2027-03-02',
      lines: [
        {
          kind: 'EVALUATION',
          detail: 'lun 1 mar · Mariana Peña · sin marcar',
          amountCentavos: 5_000,
        },
      ],
    });
    // Daniela's week 22–28 Feb has a class in review.
    await statement({
      staffMemberId: deterministicId('staff-member:daniela'),
      from: '2027-02-22',
      until: '2027-03-01',
      lines: [
        {
          kind: 'CLASS',
          detail: 'mar 23 feb · 10:00 · Centro · Reformer · 3 alumnas',
          amountCentavos: 6_500,
        },
        {
          kind: 'ATTENDANCE_IN_REVIEW',
          detail: 'jue 25 feb · 10:00 · Centro · Reformer · En revisión',
          amountCentavos: 0,
        },
      ],
    });
    // Andrea's day of Tue 2 Mar opens on the 3rd, when the worker is down.
    await statement({
      staffMemberId: deterministicId('staff-member:andrea'),
      from: '2027-03-02',
      until: '2027-03-03',
      lines: [
        {
          kind: 'CLASS',
          detail: 'mar 2 mar · 10:00 · Centro · Reformer · 3 alumnas',
          amountCentavos: 6_500,
        },
      ],
    });
    await reminders(laPaz('2027-03-02', 9)).execute();
    await reminders(laPaz('2027-03-04', 9)).execute();

    const paola = await prisma.account.findFirstOrThrow({
      where: { email: 'paola.mendoza@example.com' },
    });
    const due = await prisma.notification.findMany({
      where: {
        accountId: paola.id,
        type: 'salaries_due',
        createdAt: { gte: laPaz('2027-03-01', 0) },
      },
      orderBy: { createdAt: 'asc' },
      select: { title: true, message: true },
    });
    expect(due).toEqual([
      { title: 'Sueldos por pagar · Bs 65', message: 'Emma ya se puede pagar' },
      {
        title: 'Sueldos por pagar · Bs 50',
        message: 'Gabriela ya se puede pagar',
      },
      {
        title: 'Sueldos por pagar · Bs 65',
        message: 'Andrea ya se puede pagar',
      },
    ]);
    await expect(
      prisma.notification.findMany({
        where: {
          accountId: paola.id,
          type: 'salary_held',
          createdAt: { gte: laPaz('2027-03-01', 0) },
        },
        select: { title: true, message: true },
      }),
    ).resolves.toEqual([
      {
        title: 'Daniela Ortiz · Semana 22–28 feb',
        message: 'Sueldo sin revisar · 1 clase en revisión',
      },
    ]);
  });
});
