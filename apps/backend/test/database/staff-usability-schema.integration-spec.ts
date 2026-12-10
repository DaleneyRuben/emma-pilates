import {
  now,
  PaymentWorld,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

// Staff usability batch (migrations approved by the owner on 2026-12-09):
// the database keeps one live mistake report per sale, complete contact and
// day-off records, and the dated pay rule, whatever the code above it does.
describe('staff usability schema (PostgreSQL)', () => {
  let world: PaymentWorld;
  let adminAccountId: string;
  let nutritionistAccountId: string;
  let nutritionistStaffMemberId: string;

  beforeAll(async () => {
    world = await startPaymentWorld();
    adminAccountId = (await world.staffPrincipal('paola.mendoza@example.com'))
      .accountId;
    const nutritionist = await world.prisma.account.findFirstOrThrow({
      where: { email: 'gabriela.flores@example.com' },
      select: { id: true, staffMemberId: true },
    });
    nutritionistAccountId = nutritionist.id;
    nutritionistStaffMemberId = nutritionist.staffMemberId!;
  });

  afterAll(async () => {
    await world?.stop();
  });

  describe('payment mistake reports', () => {
    const report = (paymentId: string, reason = 'Era el plan de 12') =>
      world.prisma.paymentMistakeReport.create({
        data: {
          paymentId,
          reportedByAccountId: adminAccountId,
          reportedAt: now,
          reason,
        },
        select: { id: true },
      });

    it('keeps one live report per sale, and a removed one beside it', async () => {
      const { paymentId } = await world.confirmedTransfer('Equivocada');
      const first = await report(paymentId);

      await expect(report(paymentId)).rejects.toThrow();

      await world.prisma.paymentMistakeReport.update({
        where: { id: first.id },
        data: { deletedAt: now },
      });
      await expect(report(paymentId)).resolves.toHaveProperty('id');
    });

    it('asks for a trimmed reason of 1 to 500 characters', async () => {
      const { paymentId } = await world.confirmedTransfer('Motivo');
      await expect(report(paymentId, '')).rejects.toThrow();
      await expect(report(paymentId, ' espacios ')).rejects.toThrow();
      await expect(report(paymentId, 'x'.repeat(501))).rejects.toThrow();
      await expect(report(paymentId, 'x'.repeat(500))).resolves.toHaveProperty(
        'id',
      );
    });
  });

  describe('client contacts', () => {
    const contact = async (data: { outcome: string; note?: string | null }) => {
      const client = await world.newClient('Contactada');
      return world.prisma.clientContact.create({
        data: {
          clientId: client.clientId,
          outcome: data.outcome,
          note: data.note ?? null,
          contactedByAccountId: adminAccountId,
          contactedAt: now,
        },
        select: { id: true },
      });
    };

    it('takes only the five outcomes', async () => {
      for (const outcome of [
        'responded',
        'no_answer',
        'will_renew',
        'not_interested',
        'will_book',
      ]) {
        await expect(contact({ outcome })).resolves.toHaveProperty('id');
      }
      await expect(contact({ outcome: 'called' })).rejects.toThrow();
    });

    it('takes an optional trimmed note of up to 500 characters', async () => {
      await expect(
        contact({ outcome: 'responded', note: 'x'.repeat(500) }),
      ).resolves.toHaveProperty('id');
      await expect(
        contact({ outcome: 'responded', note: 'x'.repeat(501) }),
      ).rejects.toThrow();
      await expect(
        contact({ outcome: 'responded', note: ' nota ' }),
      ).rejects.toThrow();
      await expect(
        contact({ outcome: 'responded', note: '' }),
      ).rejects.toThrow();
    });
  });

  describe('nutritionist days off', () => {
    const dayOff = (data: Record<string, unknown>) =>
      world.prisma.nutritionistDayOff.create({
        data: {
          nutritionistStaffMemberId,
          startsOn: new Date('2026-12-14'),
          endsOn: new Date('2026-12-16'),
          reason: 'Viaje',
          state: 'pending',
          requestedByAccountId: nutritionistAccountId,
          ...data,
        },
        select: { id: true },
      });

    it('keeps the range in order', async () => {
      await expect(
        dayOff({ startsOn: new Date('2026-12-17') }),
      ).rejects.toThrow();
    });

    it('records a decision completely for its state', async () => {
      await expect(dayOff({})).resolves.toHaveProperty('id');
      await expect(
        dayOff({ state: 'approved', decidedAt: now }),
      ).resolves.toHaveProperty('id');
      await expect(dayOff({ state: 'approved' })).rejects.toThrow();
      await expect(
        dayOff({ state: 'rejected', decidedAt: now }),
      ).rejects.toThrow();
      await expect(
        dayOff({
          state: 'rejected',
          decidedAt: now,
          decidedByAccountId: adminAccountId,
          rejectionReason: 'Hay mucha demanda',
        }),
      ).resolves.toHaveProperty('id');
      await expect(dayOff({ state: 'blocked' })).rejects.toThrow();
    });
  });

  it('pays a Session cancelled for the minimum Bs 0 from 2026-12-09 only', async () => {
    const rules = await world.prisma.payRateRule.findMany({
      orderBy: { effectiveFrom: 'asc' },
      select: {
        effectiveFrom: true,
        minimumNotMetCentavos: true,
        nobodyAttendedPercent: true,
        classCentavos: true,
      },
    });

    expect(rules.at(-2)).toMatchObject({
      minimumNotMetCentavos: 2500,
      nobodyAttendedPercent: null,
    });
    expect(rules.at(-1)).toEqual({
      effectiveFrom: new Date('2026-12-09'),
      minimumNotMetCentavos: 0,
      nobodyAttendedPercent: 50,
      classCentavos: rules.at(-2)!.classCentavos,
    });
  });
});
