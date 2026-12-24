import { BackOfficeError } from '../../src/back-office/back-office-errors';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { salariedMonthFacts } from '../../src/back-office/payroll/salaried-pay-facts';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import type { NotificationRecorder } from '../../src/notifications/prisma-notification-store';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import { readySalaryReceiptId } from './salary-receipt-test-support';

const november = new Date('2026-11-01T00:00:00.000Z');
// Wed 2 Dec 2026, 09:00 in La Paz.
const afterNovember = new Date('2026-12-02T13:00:00.000Z');
const camila = deterministicId('staff-member:camila');

const codeOf = async (work: Promise<unknown>): Promise<string> => {
  try {
    await work;
    return 'resolved';
  } catch (error) {
    return error instanceof BackOfficeError ? error.code : String(error);
  }
};

// Owner, 2026-11-28 (staff payments, E-D32/E-D33, RW-sueldos-personal-
// nutricionista): «Monto» and «Fecha del pago» can be changed before paying;
// the receipt stays required, and the person hears she was paid.
describe('paying a Pay Statement (PostgreSQL)', () => {
  let world: EvaluationTestWorld;
  const recorded: Parameters<NotificationRecorder>[1][] = [];
  const record: NotificationRecorder = (_transaction, notification) => {
    recorded.push(notification);
    return Promise.resolve();
  };

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const statements = (told = record) =>
    createPrismaPayStatements(world.prisma, {
      now: () => afterNovember,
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
      salariedFactsOfMonth: (from, until) =>
        salariedMonthFacts(world.prisma, from, until, afterNovember),
      record: told,
    });

  it('pays the amount and day she chose, with the receipt, and tells the person', async () => {
    const prisma = world.prisma;
    const admin = await world.principalOf('paola.mendoza@example.com');
    await statements().draftMonth(november);
    const statement = await prisma.payStatement.findFirstOrThrow({
      where: { staffMemberId: camila, periodStart: november, deletedAt: null },
    });
    const receipt = () => readySalaryReceiptId(prisma, admin.accountId);

    await expect(
      codeOf(
        statements().approveStatement(
          {
            statementId: statement.id,
            receiptImageAssetId: '00000000-0000-4000-8000-000000000000',
            paidOn: '2026-12-03',
          },
          admin,
        ),
      ),
    ).resolves.toBe('date_in_future');
    for (const amountCentavos of [0, -100, 2.5]) {
      await expect(
        codeOf(
          statements().approveStatement(
            {
              statementId: statement.id,
              receiptImageAssetId: await receipt(),
              amountCentavos,
            },
            admin,
          ),
        ),
      ).resolves.toBe('invalid_back_office_value');
    }

    const told = await prisma.notification.create({
      data: {
        accountId: admin.accountId,
        category: 'REMINDER',
        type: 'salary_held',
        businessEventKey: `salary-held:${statement.id}`,
        title: 'Camila Rojas',
        message: 'Sueldo sin revisar',
        createdAt: new Date('2026-12-01T12:00:00.000Z'),
      },
      select: { id: true },
    });

    const approved = await statements().approveStatement(
      {
        statementId: statement.id,
        receiptImageAssetId: await receipt(),
        amountCentavos: 285_050,
        paidOn: '2026-12-01',
      },
      admin,
    );

    // Audit finding 2-175: a paid salary asks for nothing.
    const { readAt } = await prisma.notification.findUniqueOrThrow({
      where: { id: told.id },
      select: { readAt: true },
    });
    expect(readAt).not.toBeNull();
    expect(approved).toMatchObject({
      state: 'approved',
      totalCentavos: 280_000,
    });
    // Review: a second Administrator paying the same statement with her own
    // receipt hears it was already paid; the same receipt again is a retry.
    await expect(
      codeOf(
        statements().approveStatement(
          { statementId: statement.id, receiptImageAssetId: await receipt() },
          admin,
        ),
      ),
    ).resolves.toBe('pay_statement_already_paid');
    const paid = await prisma.salaryPayment.findUniqueOrThrow({
      where: { id: approved.salaryPaymentId! },
    });
    await expect(
      statements().approveStatement(
        {
          statementId: statement.id,
          receiptImageAssetId: paid.receiptImageAssetId!,
        },
        admin,
      ),
    ).resolves.toMatchObject({ salaryPaymentId: approved.salaryPaymentId });
    await expect(
      prisma.salaryPayment.findUniqueOrThrow({
        where: { id: approved.salaryPaymentId! },
        select: { amountCentavos: true, paidOn: true, staffMemberId: true },
      }),
    ).resolves.toEqual({
      amountCentavos: 285_050,
      paidOn: new Date('2026-12-01T00:00:00.000Z'),
      staffMemberId: camila,
    });
    // Review: her Mis pagos says what she was paid, not the statement total.
    const own = await statements().listOwnStatements(
      await world.principalOf('camila.rojas@example.com'),
    );
    expect(own.find((row) => row.id === statement.id)).toMatchObject({
      totalCentavos: 280_000,
      paidAmountCentavos: 285_050,
    });
    const account = await prisma.account.findFirstOrThrow({
      where: { staffMemberId: camila },
      select: { id: true },
    });
    expect(recorded).toEqual([
      expect.objectContaining({
        accountId: account.id,
        category: 'subscription_payment',
        type: 'salary_paid',
        businessEventKey: `salary-paid:${approved.salaryPaymentId}`,
        // 339b: one short line that names the period.
        title: 'Te pagamos Bs 2.850,50 por noviembre.',
        message: '',
        destination: { type: 'own_pay', id: approved.salaryPaymentId },
      }),
    ]);
  });

  // Two Administrators pay the last two salaries of the day at once: neither
  // sees the other's, and the notice that asked for both must not stay.
  it('settles the notice when the last two are paid at the same moment', async () => {
    const { prisma } = world;
    const admin = await world.principalOf('paola.mendoza@example.com');
    const day = new Date('2020-02-01T00:00:00.000Z');
    const drafts = [];
    for (const name of ['Una', 'Otra']) {
      const { id: staffMemberId } = await prisma.staffMember.create({
        data: {
          name,
          role: 'ASSISTANT',
          account: {
            create: {
              email: `${name.toLowerCase()}@example.com`,
              activatedAt: day,
            },
          },
        },
      });
      drafts.push(
        await prisma.payStatement.create({
          data: {
            staffMemberId,
            month: day,
            periodStart: day,
            periodEnd: new Date('2020-02-16T00:00:00.000Z'),
            totalCentavos: 280_000,
          },
        }),
      );
    }
    const { id } = await prisma.notification.create({
      data: {
        accountId: admin.accountId,
        category: 'REMINDER',
        type: 'salaries_due',
        businessEventKey: 'salaries-due:2020-02-16',
        title: 'Sueldos por pagar',
        message: 'Sueldos por pagar',
        createdAt: new Date('2026-12-01T12:00:00.000Z'),
      },
    });

    // Each one waits here, unsaved, for the other to have looked too.
    let arrived = 0;
    const together: NotificationRecorder = async () => {
      arrived += 1;
      for (let wait = 0; arrived < 2 && wait < 30; wait += 1) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    };
    const receipts = [
      await readySalaryReceiptId(prisma, admin.accountId),
      await readySalaryReceiptId(prisma, admin.accountId),
    ];
    await Promise.all(
      drafts.map((draft, index) =>
        statements(together).approveStatement(
          { statementId: draft.id, receiptImageAssetId: receipts[index] },
          admin,
        ),
      ),
    );

    const { readAt } = await prisma.notification.findUniqueOrThrow({
      where: { id },
    });
    expect(readAt).not.toBeNull();
  });
});
