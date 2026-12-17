import { randomUUID } from 'node:crypto';
import { BackOfficeError } from '../../src/back-office/back-office-errors';
import { createPrismaSalaryPayments } from '../../src/back-office/payroll/prisma-salary-payments';
import type { NotificationRecorder } from '../../src/notifications/prisma-notification-store';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import { readySalaryReceiptId } from './salary-receipt-test-support';

const codeOf = async (work: Promise<unknown>): Promise<string> => {
  try {
    await work;
    return 'resolved';
  } catch (error) {
    if (error instanceof BackOfficeError) return error.code;
    return String(error);
  }
};

const civil = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('Prisma Back Office salary payments', () => {
  let world: EvaluationTestWorld;
  const recorded: Parameters<NotificationRecorder>[1][] = [];
  const record: NotificationRecorder = (_transaction, notification) => {
    recorded.push(notification);
    return Promise.resolve();
  };
  const payroll = () =>
    createPrismaSalaryPayments(world.prisma, { now: () => fixtureNow, record });
  const administrator = () => world.principalOf('paola.mendoza@example.com');
  const assistant = () => world.principalOf('camila.rojas@example.com');
  const principalOf = (email: string) => world.principalOf(email);
  const staffIdOf = async (email: string) =>
    (
      await world.prisma.account.findFirstOrThrow({
        where: { email, deletedAt: null },
        select: { staffMemberId: true },
      })
    ).staffMemberId!;
  const auditsOf = (targetId: string) =>
    world.prisma.auditRecord.findMany({
      where: { targetId },
      orderBy: { occurredAt: 'asc' },
      select: {
        actionCode: true,
        actorAccountId: true,
        actorRole: true,
        targetType: true,
        branchId: true,
        metadata: true,
      },
    });

  // Finding 112: every Salary Payment carries the photo of its transfer.
  const photoOf = (admin: { accountId: string }) =>
    readySalaryReceiptId(world.prisma, admin.accountId);

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('records a Salary Payment once per Idempotency-Key with an audit record', async () => {
    const emma = await staffIdOf('emma.vargas@example.com');
    const admin = await administrator();
    const key = randomUUID();
    const input = {
      staffMemberId: emma,
      amountCentavos: 350_000,
      paidOn: civil('2026-09-20'),
      receiptImageAssetId: await photoOf(admin),
    };
    const payment = await payroll().recordSalaryPayment(input, admin, key);
    expect(payment).toMatchObject({
      staffMemberId: emma,
      staffMemberName: 'Emma Vargas',
      amountCentavos: 350_000,
      paidOn: civil('2026-09-20'),
    });
    await expect(
      payroll().recordSalaryPayment(input, admin, key),
    ).resolves.toEqual(payment);
    await expect(
      codeOf(
        payroll().recordSalaryPayment(
          { ...input, amountCentavos: 1 },
          admin,
          key,
        ),
      ),
    ).resolves.toBe('idempotency_key_reused');
    // Owner, 2026-11-28: she hears she was paid, once; a hand payment has no
    // month.
    expect(recorded).toEqual([
      expect.objectContaining({
        accountId: (
          await world.prisma.account.findFirstOrThrow({
            where: { staffMemberId: emma },
          })
        ).id,
        type: 'salary_paid',
        businessEventKey: `salary-paid:${payment.id}`,
        // 339b: one short line; a payment with no statement names no period.
        title: 'Te pagamos Bs 3.500.',
        message: '',
        destination: { type: 'own_pay', id: payment.id },
      }),
    ]);
    await expect(auditsOf(payment.id)).resolves.toEqual([
      {
        actionCode: 'salary_payment.recorded',
        actorAccountId: admin.accountId,
        actorRole: 'ADMINISTRATOR',
        targetType: 'salary_payment',
        branchId: null,
        metadata: {
          amountCentavos: 350_000,
          paidOn: '2026-09-20',
          receiptImageAssetId: input.receiptImageAssetId,
        },
      },
    ]);
  });

  it('refuses invalid amounts, future dates, unknown Staff Members, and other Roles', async () => {
    const emma = await staffIdOf('emma.vargas@example.com');
    const record = async (
      input: Partial<{
        staffMemberId: string;
        amountCentavos: number;
        paidOn: Date;
      }>,
      principal = administrator(),
    ) =>
      codeOf(
        payroll().recordSalaryPayment(
          {
            staffMemberId: emma,
            amountCentavos: 100_000,
            paidOn: civil('2026-09-21'),
            receiptImageAssetId: await photoOf(await administrator()),
            ...input,
          },
          await principal,
          randomUUID(),
        ),
      );
    await expect(record({ amountCentavos: 0 })).resolves.toBe(
      'invalid_back_office_value',
    );
    await expect(record({ paidOn: civil('2026-09-22') })).resolves.toBe(
      'date_in_future',
    );
    await expect(record({ staffMemberId: randomUUID() })).resolves.toBe(
      'staff_member_not_found',
    );
    await expect(record({}, assistant())).resolves.toBe(
      'back_office_access_denied',
    );
    // Today in Bolivia, and any Role, including an Administrator.
    await expect(
      record({ staffMemberId: await staffIdOf('paola.mendoza@example.com') }),
    ).resolves.toBe('resolved');
  });

  it('corrects a Salary Payment and audits the previous values', async () => {
    const emma = await staffIdOf('emma.vargas@example.com');
    const daniela = await staffIdOf('daniela.ortiz@example.com');
    const admin = await administrator();
    const payment = await payroll().recordSalaryPayment(
      {
        staffMemberId: emma,
        amountCentavos: 200_000,
        paidOn: civil('2026-09-01'),
        receiptImageAssetId: await photoOf(admin),
      },
      admin,
      randomUUID(),
    );
    const corrected = await payroll().updateSalaryPayment(
      {
        salaryPaymentId: payment.id,
        staffMemberId: daniela,
        amountCentavos: 210_000,
        paidOn: civil('2026-09-01'),
      },
      admin,
    );
    expect(corrected).toMatchObject({
      id: payment.id,
      staffMemberId: daniela,
      amountCentavos: 210_000,
    });
    const audits = await auditsOf(payment.id);
    expect(audits.map((audit) => audit.actionCode)).toEqual([
      'salary_payment.recorded',
      'salary_payment.updated',
    ]);
    expect(audits[1].metadata).toEqual({
      previousStaffMemberId: emma,
      staffMemberId: daniela,
      previousAmountCentavos: 200_000,
      amountCentavos: 210_000,
    });
    await expect(
      codeOf(
        payroll().updateSalaryPayment(
          {
            salaryPaymentId: randomUUID(),
            staffMemberId: emma,
            amountCentavos: 1,
            paidOn: civil('2026-09-01'),
          },
          admin,
        ),
      ),
    ).resolves.toBe('salary_payment_not_found');
  });

  it('lists Salary Payments newest first with Staff Member and inclusive date filters', async () => {
    const andrea = await staffIdOf('andrea.suarez@example.com');
    const admin = await administrator();
    for (const [paidOn, amountCentavos] of [
      ['2026-08-31', 90_000],
      ['2026-09-05', 91_000],
      ['2026-09-15', 92_000],
    ] as const) {
      await payroll().recordSalaryPayment(
        {
          staffMemberId: andrea,
          amountCentavos,
          paidOn: civil(paidOn),
          receiptImageAssetId: await photoOf(admin),
        },
        admin,
        randomUUID(),
      );
    }
    const page = await payroll().listSalaryPayments(
      {
        staffMemberId: andrea,
        from: civil('2026-09-01'),
        to: civil('2026-09-15'),
        page: 1,
        pageSize: 1,
      },
      admin,
    );
    expect(page).toMatchObject({
      page: 1,
      pageSize: 1,
      totalItems: 2,
      items: [
        {
          staffMemberId: andrea,
          staffMemberName: 'Andrea Suárez',
          amountCentavos: 92_000,
          paidOn: civil('2026-09-15'),
        },
      ],
    });
    const everyone = await payroll().listSalaryPayments(
      { page: 1, pageSize: 100 },
      admin,
    );
    expect(everyone.totalItems).toBeGreaterThanOrEqual(3);
    await expect(
      codeOf(
        payroll().listSalaryPayments(
          { page: 1, pageSize: 20 },
          await assistant(),
        ),
      ),
    ).resolves.toBe('back_office_access_denied');
  });
  // ADR-0111: the Assistant, the Nutritionist, and the Coordinator read the
  // payments logged for them, and only those.
  it('lists the own Salary Payments of every paid Role and nobody else’s', async () => {
    const admin = await administrator();
    const paid = [
      ['camila.rojas@example.com', 41_000],
      ['gabriela.flores@example.com', 52_000],
      ['carolina.rivas@example.com', 378_000],
    ] as const;
    for (const [email, amountCentavos] of paid) {
      await payroll().recordSalaryPayment(
        {
          staffMemberId: await staffIdOf(email),
          amountCentavos,
          paidOn: civil('2026-08-02'),
          receiptImageAssetId: await photoOf(admin),
        },
        admin,
        randomUUID(),
      );
    }

    for (const [email, amountCentavos] of paid) {
      const own = await payroll().listOwnSalaryPayments(
        await principalOf(email),
      );
      const theirs = paid
        .filter(([other]) => other !== email)
        .map(([, amount]) => amount);
      expect(own.map((row) => row.amountCentavos)).toContain(amountCentavos);
      for (const amount of theirs) {
        expect(own.map((row) => row.amountCentavos)).not.toContain(amount);
      }
    }
  });

  it('lists only the signed-in Trainer’s own Salary Payments, newest first', async () => {
    const daniela = await staffIdOf('daniela.ortiz@example.com');
    const emma = await staffIdOf('emma.vargas@example.com');
    const admin = await administrator();
    for (const [staffMemberId, paidOn, amountCentavos] of [
      [daniela, '2026-08-01', 70_000],
      [daniela, '2026-09-01', 71_000],
      [emma, '2026-09-02', 99_000],
    ] as const) {
      await payroll().recordSalaryPayment(
        {
          staffMemberId,
          amountCentavos,
          paidOn: civil(paidOn),
          receiptImageAssetId: await photoOf(admin),
        },
        admin,
        randomUUID(),
      );
    }

    const own = await payroll().listOwnSalaryPayments(
      await principalOf('daniela.ortiz@example.com'),
    );
    const danielas = await world.prisma.salaryPayment.findMany({
      where: { staffMemberId: daniela },
      select: {
        id: true,
        amountCentavos: true,
        paidOn: true,
        receiptImageAssetId: true,
      },
    });
    expect(own).toHaveLength(danielas.length);
    expect(own).toEqual(expect.arrayContaining(danielas));
    expect(own.map((row) => row.paidOn.getTime())).toEqual(
      own.map((row) => row.paidOn.getTime()).sort((a, b) => b - a),
    );
    expect(own.map((row) => row.amountCentavos)).toEqual(
      expect.arrayContaining([71_000, 70_000]),
    );
    expect(own.map((row) => row.amountCentavos)).not.toContain(99_000);
    for (const email of ['lucia@example.com', 'paola.mendoza@example.com']) {
      await expect(
        codeOf(payroll().listOwnSalaryPayments(await principalOf(email))),
      ).resolves.toBe('back_office_access_denied');
    }
  });
});
