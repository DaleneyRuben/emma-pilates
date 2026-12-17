import { BackOfficeError } from '../../src/back-office/back-office-errors';
import { createPrismaOwnEarnings } from '../../src/back-office/payroll/prisma-own-earnings';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);

// Follow-up 339a, «Lo que ganaste por mes» (M10p): her own months only,
// read from her statements, nothing stored.
describe('own earnings', () => {
  let world: EvaluationTestWorld;
  const emmaId = deterministicId('staff-member:emma');
  // Thursday 17 June 2027, 09:00 in La Paz.
  const now = new Date('2027-06-17T13:00:00.000Z');
  const earnings = () =>
    createPrismaOwnEarnings(world.prisma, { now: () => now });

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    const statement = (from: string, until: string, detail: string) =>
      world.prisma.payStatement.create({
        data: {
          staffMemberId: emmaId,
          month: day(`${from.slice(0, 7)}-01`),
          periodStart: day(from),
          periodEnd: day(until),
          totalCentavos: 6_500,
          lines: {
            create: [
              {
                kind: 'CLASS',
                detail: `${detail} · 10:00 · Centro · Reformer · 3 alumnas`,
                amountCentavos: 6_500,
                position: 0,
              },
            ],
          },
        },
      });
    await statement('2027-05-01', '2027-06-01', 'lun 10 may');
    await statement('2027-06-14', '2027-06-21', 'mar 15 jun');
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('reads her month and lists the earlier ones', async () => {
    const emma = await world.principalOf('emma.vargas@example.com');
    await expect(
      earnings().readMonth(day('2027-06-01'), emma),
    ).resolves.toMatchObject({
      totalCentavos: 6_500,
      paidCentavos: 0,
      periods: [{ label: 'Semana 14–20 jun', standing: 'running' }],
    });
    await expect(earnings().listMonths(emma)).resolves.toMatchObject([
      { month: day('2027-05-01'), totalCentavos: 6_500 },
    ]);
  });

  it('is only for a paid Staff Member', async () => {
    const admin = await world.principalOf('paola.mendoza@example.com');
    await expect(earnings().listMonths(admin)).rejects.toBeInstanceOf(
      BackOfficeError,
    );
  });
});
